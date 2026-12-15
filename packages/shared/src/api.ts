// The HTTP contract of the API. It lives in a shared package (ADR-0008) so that web and mobile get
// typed requests from the same route definitions without importing the API application.
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi';
import { type Me, meSchema, type ProfileUpdate, profileUpdateSchema } from './auth';
import {
  type Category,
  categoryListSchema,
  type Product,
  type ProductList,
  type ProductQuery,
  productListSchema,
  productQuerySchema,
  productSchema,
} from './catalog';
import { type OtpMessage, otpInboxSchema } from './dev';
import { type Health, healthSchema } from './health';

/** What the API application has to provide for the routes to work. */
export type ApiSources = {
  checkDatabase: () => Promise<Health['database']>;
  appVersion: () => string;
  uptimeSeconds: () => number;
  /** The person behind the request's session cookie, or null. */
  currentUser: (headers: Headers) => Promise<Me | null>;
  /** Saves the name and language the person chose; the caller has already checked who they are. */
  updateProfile: (userId: string, input: ProfileUpdate) => Promise<void>;
  /** Missing outside demo deployments, where the inbox does not exist. */
  otpInbox?: () => OtpMessage[];
  catalog: {
    listCategories: () => Promise<Category[]>;
    listProducts: (query: ProductQuery) => Promise<ProductList>;
    findProduct: (slug: string) => Promise<Product | null>;
  };
};

const errorSchema = z.object({ error: z.object({ code: z.string(), message: z.string() }) });
const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { 'application/json': { schema } },
  description,
});

const healthRoute = createRoute({
  method: 'get',
  path: '/health',
  tags: ['System'],
  responses: { 200: json(healthSchema, 'Service status') },
});

const categoriesRoute = createRoute({
  method: 'get',
  path: '/categories',
  tags: ['Catalog'],
  responses: { 200: json(categoryListSchema, 'Categories in menu order') },
});

const productsRoute = createRoute({
  method: 'get',
  path: '/products',
  tags: ['Catalog'],
  request: { query: productQuerySchema },
  responses: {
    200: json(productListSchema, 'Products on sale, ordered by slug'),
    400: json(errorSchema, 'Invalid query'),
  },
});

const productRoute = createRoute({
  method: 'get',
  path: '/products/{slug}',
  tags: ['Catalog'],
  request: { params: z.object({ slug: z.string().min(1).max(64) }) },
  responses: {
    200: json(productSchema, 'One product'),
    404: json(errorSchema, 'No product with this slug is on sale'),
  },
});

const meRoute = createRoute({
  method: 'get',
  path: '/me',
  tags: ['Account'],
  responses: {
    200: json(meSchema, 'The signed-in person'),
    401: json(errorSchema, 'Not signed in'),
  },
});

const updateMeRoute = createRoute({
  method: 'patch',
  path: '/me',
  tags: ['Account'],
  request: {
    body: { content: { 'application/json': { schema: profileUpdateSchema } }, required: true },
  },
  responses: {
    200: json(meSchema, 'The signed-in person, as saved'),
    400: json(errorSchema, 'Nothing valid to save'),
    401: json(errorSchema, 'Not signed in'),
  },
});

// Everything under /admin is for staff; the API application guards the whole prefix.
const adminMeRoute = createRoute({
  method: 'get',
  path: '/admin/me',
  tags: ['Admin'],
  responses: {
    200: json(meSchema, 'The signed-in staff member'),
    401: json(errorSchema, 'Not signed in'),
    403: json(errorSchema, 'Signed in, but not as staff'),
  },
});

// Demo only: the application guards /dev and decides who may read this.
const otpInboxRoute = createRoute({
  method: 'get',
  path: '/dev/otp-inbox',
  tags: ['Development'],
  responses: {
    200: json(otpInboxSchema, 'Codes that would have been sent by SMS'),
    401: json(errorSchema, 'Not signed in'),
    403: json(errorSchema, 'Only the owner may read the codes here'),
    404: json(errorSchema, 'Not a demo deployment'),
  },
});

const notSignedIn = { error: { code: 'UNAUTHENTICATED', message: 'Sign in first' } };

export function createRoutes({
  checkDatabase,
  appVersion,
  uptimeSeconds,
  currentUser,
  updateProfile,
  otpInbox,
  catalog,
}: ApiSources) {
  const app = new OpenAPIHono({
    // Invalid input never reaches a handler.
    defaultHook: (result, context) => {
      if (!result.success) {
        return context.json(
          { error: { code: 'INVALID_INPUT', message: 'The request is not valid' } },
          400,
        );
      }
    },
  });

  return app
    .openapi(healthRoute, async (context) =>
      context.json(
        {
          status: 'ok' as const,
          version: appVersion(),
          uptimeSeconds: uptimeSeconds(),
          database: await checkDatabase(),
        },
        200,
      ),
    )
    .openapi(meRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      context.header('Cache-Control', 'no-store');
      return user ? context.json(user, 200) : context.json(notSignedIn, 401);
    })
    .openapi(updateMeRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      context.header('Cache-Control', 'no-store');
      if (!user) return context.json(notSignedIn, 401);
      const input = context.req.valid('json');
      await updateProfile(user.id, input);
      return context.json({ ...user, ...input }, 200);
    })
    .openapi(adminMeRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      context.header('Cache-Control', 'no-store');
      return user ? context.json(user, 200) : context.json(notSignedIn, 401);
    })
    .openapi(otpInboxRoute, async (context) => {
      context.header('Cache-Control', 'no-store');
      return otpInbox
        ? context.json({ items: otpInbox() }, 200)
        : context.json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }, 404);
    })
    .openapi(categoriesRoute, async (context) =>
      context.json({ items: await catalog.listCategories() }, 200),
    )
    .openapi(productsRoute, async (context) =>
      context.json(await catalog.listProducts(context.req.valid('query')), 200),
    )
    .openapi(productRoute, async (context) => {
      const product = await catalog.findProduct(context.req.valid('param').slug);
      if (!product) {
        return context.json({ error: { code: 'NOT_FOUND', message: 'Product not found' } }, 404);
      }
      return context.json(product, 200);
    });
}

export type ApiRoutes = ReturnType<typeof createRoutes>;
