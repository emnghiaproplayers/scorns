// The HTTP contract of the API. It lives in a shared package (ADR-0008) so that web and mobile get
// typed requests from the same route definitions without importing the API application.
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi';
import { type Me, meSchema, type ProfileUpdate, profileUpdateSchema } from './auth';
import {
  type BakeBatch,
  type BakeBatchInput,
  type BakeBatchUpdate,
  type BakeQuery,
  type BatchAction,
  bakeActionBodySchema,
  bakeBatchInputSchema,
  bakeBatchListSchema,
  bakeBatchSchema,
  bakeBatchUpdateSchema,
  bakeQuerySchema,
  type OvenBoard,
  ovenBoardSchema,
  type ProductDetail,
  productDetailSchema,
} from './bakes';
import {
  type AdminProduct,
  adminProductListSchema,
  adminProductSchema,
  type Category,
  type CategoryInput,
  type CategoryUpdate,
  categoryInputSchema,
  categoryListSchema,
  categorySchema,
  categoryUpdateSchema,
  type ProductInput,
  type ProductList,
  type ProductQuery,
  type ProductUpdate,
  productInputSchema,
  productListSchema,
  productQuerySchema,
  productUpdateSchema,
  type UploadSignature,
  uploadSignatureSchema,
} from './catalog';
import { type Costing, costingSchema } from './costing';
import { type Dashboard, dashboardSchema } from './dashboard';
import {
  type DeliveryArea,
  type DeliveryQuote,
  type DeliveryZone,
  deliveryAreaSchema,
  deliveryQuoteSchema,
  deliveryZoneSchema,
  type GeoPoint,
  geoPointSchema,
} from './delivery';
import { type OtpMessage, otpInboxSchema } from './dev';
import { type Health, healthSchema } from './health';
import {
  type Ingredient,
  type IngredientList,
  type IngredientQuery,
  type IngredientRename,
  ingredientListSchema,
  ingredientQuerySchema,
  ingredientRenameSchema,
  ingredientSchema,
  type NewIngredient,
  newIngredientSchema,
  type PriceHistory,
  type PriceInput,
  priceHistorySchema,
  priceInputSchema,
} from './ingredients';
import {
  type Order,
  type OrderInput,
  type OrderQuery,
  type OrderVoucher,
  orderInputSchema,
  orderListSchema,
  orderQuerySchema,
  orderSchema,
  type StaffOrderAction,
  type StaffOrderDetail,
  type StaffOrderList,
  staffOrderActionBodySchema,
  staffOrderDetailSchema,
  staffOrderListSchema,
  voucherListSchema,
} from './orders';
import { type PageQuery, pageQuerySchema } from './pages';
import {
  type Recipe,
  type RecipeInput,
  type RecipeList,
  type RecipeQuery,
  recipeInputSchema,
  recipeListSchema,
  recipeQuerySchema,
  recipeSchema,
} from './recipes';
import {
  assignShipperSchema,
  type DeliveryBoard,
  type DeliveryJob,
  deliveryBoardSchema,
  deliveryJobSchema,
  type MyDeliveries,
  myDeliveriesSchema,
  type NewShipper,
  newShipperSchema,
  type Shipper,
  type ShipperActionInput,
  shipperActionSchema,
  shipperSchema,
  type ZonesInput,
  zonesInputSchema,
} from './shipping';
import {
  type NewStaff,
  newStaffSchema,
  type StaffList,
  type StaffMember,
  type StaffUpdate,
  staffListSchema,
  staffMemberSchema,
  staffUpdateSchema,
} from './staff';
import { type StoreSettings, storeSettingsSchema } from './store';

/** What the API application has to provide for the routes to work. */
export type ApiSources = {
  /** Deliveries for the counter, the shipper and the admin. */
  shipping?: {
    board: (actor: Me) => Promise<DeliveryBoard>;
    assign: (actor: Me, code: string, shipperId: string) => Promise<DeliveryJob>;
    setZones: (actor: Me, input: ZonesInput) => Promise<{ zones: DeliveryZone[] }>;
    mine: (actor: Me) => Promise<MyDeliveries>;
    get: (actor: Me, code: string) => Promise<DeliveryJob>;
    act: (actor: Me, code: string, input: ShipperActionInput) => Promise<DeliveryJob>;
  };
  /** Makes a shipper's sign-in; the admin gives them the password. */
  createShipper?: (actor: Me, input: NewShipper) => Promise<Shipper>;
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
    findProduct: (slug: string) => Promise<ProductDetail | null>;
  };
  /** Today's batches for everyone to watch. Missing only in tests that do not need it. */
  oven?: { board: () => Promise<OvenBoard> };
  /** Price of delivering to a point on the map. */
  delivery?: {
    area: () => Promise<DeliveryArea>;
    quote: (point: GeoPoint) => Promise<DeliveryQuote>;
  };
  /** A signed-in customer's own orders. `actor` is the person behind the session. */
  orders: {
    create: (actor: Me, input: OrderInput) => Promise<Order>;
    get: (actor: Me, id: string) => Promise<Order | null>;
    list: (actor: Me, query: OrderQuery) => Promise<{ items: Order[]; total: number }>;
    /** The actor's vouchers that can still be used. */
    vouchers: (actor: Me) => Promise<OrderVoucher[]>;
  };
  /** Bakers and the admin plan and run the day's batches. `actor` is the signed-in staff member. */
  adminBakes: {
    list: (actor: Me, query: BakeQuery) => Promise<BakeBatch[]>;
    create: (actor: Me, input: BakeBatchInput) => Promise<BakeBatch>;
    update: (actor: Me, id: string, input: BakeBatchUpdate) => Promise<BakeBatch>;
    act: (actor: Me, id: string, action: BatchAction) => Promise<BakeBatch>;
  };
  /** The counter's view of today's orders. `actor` is the signed-in staff member. */
  adminOrders: {
    list: (actor: Me) => Promise<StaffOrderList>;
    get: (actor: Me, code: string) => Promise<StaffOrderDetail | null>;
    act: (actor: Me, code: string, action: StaffOrderAction) => Promise<StaffOrderDetail>;
  };
  /** Admin-only catalogue management. `actorId` is who to blame in the audit log. */
  adminCatalog: {
    listProducts: (query: PageQuery) => Promise<{ items: AdminProduct[]; total: number }>;
    createProduct: (actorId: string, input: ProductInput) => Promise<AdminProduct>;
    updateProduct: (actorId: string, id: string, input: ProductUpdate) => Promise<AdminProduct>;
    createCategory: (input: CategoryInput) => Promise<Category>;
    updateCategory: (id: string, input: CategoryUpdate) => Promise<Category>;
    signImageUpload: () => UploadSignature;
  };
  /** Opening hours and the two waiting times. Visitors read them; only the admin writes them. */
  store?: {
    read: () => Promise<StoreSettings>;
    save: (actor: Me, input: StoreSettings) => Promise<StoreSettings>;
  };
  /** Staff accounts, admin only. */
  staff?: {
    list: (actor: Me, query: PageQuery) => Promise<StaffList>;
    create: (actor: Me, input: NewStaff) => Promise<StaffMember>;
    update: (actor: Me, id: string, input: StaffUpdate) => Promise<StaffMember>;
  };
  /** Ingredients and their price history, admin only. `actorId` is who to blame in the audit log. */
  ingredients?: {
    list: (query: IngredientQuery) => Promise<IngredientList>;
    create: (actorId: string, input: NewIngredient) => Promise<Ingredient>;
    rename: (id: string, input: IngredientRename) => Promise<Ingredient>;
    addPrice: (actorId: string, id: string, input: PriceInput) => Promise<Ingredient>;
    history: (id: string, query: PageQuery) => Promise<PriceHistory>;
  };
  /** Recipes. `withCosts` is false for bakers, who see amounts but no money. */
  recipes?: {
    list: (query: RecipeQuery) => Promise<RecipeList>;
    get: (productId: string, withCosts: boolean) => Promise<Recipe>;
    save: (actorId: string, productId: string, input: RecipeInput) => Promise<Recipe>;
  };
  /** The admin's numbers for today. */
  dashboard?: (actor: Me) => Promise<Dashboard>;
  /** The margin report. */
  costing?: () => Promise<Costing>;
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
    200: json(productDetailSchema, "One product with today's batches"),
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
    403: json(errorSchema, 'Only the admin may read the codes here'),
    404: json(errorSchema, 'Not a demo deployment'),
  },
});

const ovenRoute = createRoute({
  method: 'get',
  path: '/oven',
  tags: ['Catalog'],
  responses: {
    200: json(ovenBoardSchema, "Today's batches with the portions still free"),
    503: json(errorSchema, 'No database is configured'),
  },
});

const deliveryAreaRoute = createRoute({
  method: 'get',
  path: '/delivery/area',
  tags: ['Delivery'],
  responses: {
    200: json(deliveryAreaSchema, 'Where the shop is and its delivery rings'),
    503: json(errorSchema, 'Delivery is not set up'),
  },
});

const deliveryQuoteRoute = createRoute({
  method: 'post',
  path: '/delivery/quote',
  tags: ['Delivery'],
  request: {
    body: { content: { 'application/json': { schema: geoPointSchema } }, required: true },
  },
  responses: {
    200: json(deliveryQuoteSchema, 'Distance, zone and fee for this point'),
    400: json(errorSchema, 'Invalid input'),
    503: json(errorSchema, 'Delivery is not set up'),
  },
});

const idParam = z.object({ id: z.string().min(1).max(64) });
const body = <T extends z.ZodType>(schema: T) => ({
  content: { 'application/json': { schema } },
  required: true as const,
});
const adminErrors = {
  400: json(errorSchema, 'Invalid input'),
  401: json(errorSchema, 'Not signed in'),
  403: json(errorSchema, 'Only the admin may do this'),
};

const adminProductsRoute = createRoute({
  method: 'get',
  path: '/admin/products',
  tags: ['Admin catalog'],
  request: { query: pageQuerySchema },
  responses: { 200: json(adminProductListSchema, 'All products, hidden ones too'), ...adminErrors },
});

const createProductRoute = createRoute({
  method: 'post',
  path: '/admin/products',
  tags: ['Admin catalog'],
  request: { body: body(productInputSchema) },
  responses: {
    201: json(adminProductSchema, 'The new product'),
    ...adminErrors,
    404: json(errorSchema, 'Unknown category'),
    409: json(errorSchema, 'Slug already used'),
  },
});

const updateProductRoute = createRoute({
  method: 'patch',
  path: '/admin/products/{id}',
  tags: ['Admin catalog'],
  request: { params: idParam, body: body(productUpdateSchema) },
  responses: {
    200: json(adminProductSchema, 'The product, as saved'),
    ...adminErrors,
    404: json(errorSchema, 'Unknown product or category'),
    409: json(errorSchema, 'Slug already used'),
  },
});

const createCategoryRoute = createRoute({
  method: 'post',
  path: '/admin/categories',
  tags: ['Admin catalog'],
  request: { body: body(categoryInputSchema) },
  responses: {
    201: json(categorySchema, 'The new category'),
    ...adminErrors,
    409: json(errorSchema, 'Slug already used'),
  },
});

const updateCategoryRoute = createRoute({
  method: 'patch',
  path: '/admin/categories/{id}',
  tags: ['Admin catalog'],
  request: { params: idParam, body: body(categoryUpdateSchema) },
  responses: {
    200: json(categorySchema, 'The category, as saved'),
    ...adminErrors,
    404: json(errorSchema, 'Unknown category'),
    409: json(errorSchema, 'Slug already used'),
  },
});

const bakeErrors = {
  400: json(errorSchema, 'Invalid input'),
  401: json(errorSchema, 'Not signed in'),
  403: json(errorSchema, 'Only bakers and the admin may do this'),
};

const bakesRoute = createRoute({
  method: 'get',
  path: '/admin/bakes',
  tags: ['Admin bakes'],
  request: { query: bakeQuerySchema },
  responses: { 200: json(bakeBatchListSchema, 'Batches of one Vietnam day'), ...bakeErrors },
});

const createBakeRoute = createRoute({
  method: 'post',
  path: '/admin/bakes',
  tags: ['Admin bakes'],
  request: { body: body(bakeBatchInputSchema) },
  responses: {
    201: json(bakeBatchSchema, 'The new batch'),
    ...bakeErrors,
    404: json(errorSchema, 'Unknown product'),
  },
});

const updateBakeRoute = createRoute({
  method: 'patch',
  path: '/admin/bakes/{id}',
  tags: ['Admin bakes'],
  request: { params: idParam, body: body(bakeBatchUpdateSchema) },
  responses: {
    200: json(bakeBatchSchema, 'The batch, as saved'),
    ...bakeErrors,
    404: json(errorSchema, 'Unknown batch'),
    409: json(errorSchema, 'The batch is out already, or fewer portions than are held'),
  },
});

const bakeActionRoute = createRoute({
  method: 'post',
  path: '/admin/bakes/{id}/action',
  tags: ['Admin bakes'],
  request: { params: idParam, body: body(bakeActionBodySchema) },
  responses: {
    200: json(bakeBatchSchema, 'The batch after the step'),
    ...bakeErrors,
    404: json(errorSchema, 'Unknown batch'),
    409: json(errorSchema, 'That step is not allowed from the current status'),
  },
});

const codeParam = z.object({ code: z.string().min(1).max(16) });
const counterErrors = {
  401: json(errorSchema, 'Not signed in'),
  403: json(errorSchema, 'Only the counter staff and the admin may do this'),
};

const staffOrdersRoute = createRoute({
  method: 'get',
  path: '/admin/orders',
  tags: ['Admin orders'],
  responses: {
    200: json(staffOrderListSchema, "Today's orders for the counter"),
    ...counterErrors,
  },
});

const staffOrderRoute = createRoute({
  method: 'get',
  path: '/admin/orders/{code}',
  tags: ['Admin orders'],
  request: { params: codeParam },
  responses: {
    200: json(staffOrderDetailSchema, 'One order with its history'),
    ...counterErrors,
    404: json(errorSchema, 'Unknown order'),
  },
});

const staffOrderActionRoute = createRoute({
  method: 'post',
  path: '/admin/orders/{code}/action',
  tags: ['Admin orders'],
  request: { params: codeParam, body: body(staffOrderActionBodySchema) },
  responses: {
    200: json(staffOrderDetailSchema, 'The order after the step'),
    ...counterErrors,
    404: json(errorSchema, 'Unknown order'),
    409: json(errorSchema, 'That step is not allowed from the current status'),
  },
});

const deliveryBoardRoute = createRoute({
  method: 'get',
  path: '/admin/delivery',
  tags: ['Delivery'],
  responses: {
    200: json(deliveryBoardSchema, "Deliveries to hand out, today's shippers and the fee rings"),
    ...counterErrors,
  },
});
const assignRoute = createRoute({
  method: 'post',
  path: '/admin/delivery/{code}/assign',
  tags: ['Delivery'],
  request: { params: codeParam, body: body(assignShipperSchema) },
  responses: {
    200: json(deliveryJobSchema, 'The delivery with its shipper'),
    ...counterErrors,
    404: json(errorSchema, 'Unknown delivery or shipper'),
    409: json(errorSchema, 'It already left the shop or ended'),
  },
});
const zonesRoute = createRoute({
  method: 'put',
  path: '/admin/delivery/zones',
  tags: ['Delivery'],
  request: { body: body(zonesInputSchema) },
  responses: {
    200: json(z.object({ zones: z.array(deliveryZoneSchema) }), 'The new rings'),
    ...counterErrors,
    400: json(errorSchema, 'The rings do not make sense'),
  },
});
const newShipperRoute = createRoute({
  method: 'post',
  path: '/admin/shippers',
  tags: ['Delivery'],
  request: { body: body(newShipperSchema) },
  responses: {
    201: json(shipperSchema, 'The new shipper'),
    ...counterErrors,
    409: json(errorSchema, 'That email is taken'),
  },
});
const myDeliveriesRoute = createRoute({
  method: 'get',
  path: '/shipper/deliveries',
  tags: ['Shipper'],
  responses: { 200: json(myDeliveriesSchema, 'My deliveries'), ...counterErrors },
});
const myDeliveryRoute = createRoute({
  method: 'get',
  path: '/shipper/deliveries/{code}',
  tags: ['Shipper'],
  request: { params: codeParam },
  responses: {
    200: json(deliveryJobSchema, 'One of my deliveries'),
    ...counterErrors,
    404: json(errorSchema, 'Not found, or not mine'),
  },
});
const shipperActionRoute = createRoute({
  method: 'post',
  path: '/shipper/deliveries/{code}/action',
  tags: ['Shipper'],
  request: { params: codeParam, body: body(shipperActionSchema) },
  responses: {
    200: json(deliveryJobSchema, 'The delivery after the step'),
    ...counterErrors,
    404: json(errorSchema, 'Not found, or not mine'),
    409: json(errorSchema, 'That step is not allowed now'),
  },
});

const orderErrors = {
  400: json(errorSchema, 'Invalid input'),
  401: json(errorSchema, 'Not signed in'),
};

const createOrderRoute = createRoute({
  method: 'post',
  path: '/orders',
  tags: ['Orders'],
  request: { body: body(orderInputSchema) },
  responses: {
    201: json(orderSchema, 'The order, with its portions held for payment'),
    ...orderErrors,
    404: json(errorSchema, 'A batch does not exist'),
    409: json(errorSchema, 'Sold out, not open for holds yet, or the batch is closed'),
  },
});

const ordersRoute = createRoute({
  method: 'get',
  path: '/orders',
  tags: ['Orders'],
  request: { query: orderQuerySchema },
  responses: { 200: json(orderListSchema, 'My orders, newest first'), ...orderErrors },
});

const orderRoute = createRoute({
  method: 'get',
  path: '/orders/{id}',
  tags: ['Orders'],
  request: { params: idParam },
  responses: {
    200: json(orderSchema, 'One of my orders'),
    401: orderErrors[401],
    404: json(errorSchema, 'Not found, or not mine'),
  },
});

const vouchersRoute = createRoute({
  method: 'get',
  path: '/vouchers',
  tags: ['Orders'],
  responses: {
    200: json(voucherListSchema, 'My vouchers that can still be used, soonest to end first'),
    401: orderErrors[401],
  },
});

const signUploadRoute = createRoute({
  method: 'post',
  path: '/admin/uploads/sign',
  tags: ['Admin catalog'],
  responses: {
    200: json(uploadSignatureSchema, 'Signed parameters for one Cloudinary upload'),
    401: json(errorSchema, 'Not signed in'),
    403: json(errorSchema, 'Only the admin may do this'),
    503: json(errorSchema, 'Image upload is not configured'),
  },
});

const unavailable = {
  error: { code: 'DATABASE_UNAVAILABLE', message: 'No database is configured' },
} as const;
const storeRoute = createRoute({
  method: 'get',
  path: '/store',
  tags: ['Store'],
  responses: {
    200: json(storeSettingsSchema, 'Opening hours and waiting times'),
    503: json(errorSchema, 'No database is configured'),
  },
});
const adminSettingsRoute = createRoute({
  method: 'get',
  path: '/admin/settings',
  tags: ['Store'],
  responses: {
    200: json(storeSettingsSchema, 'The shop settings'),
    ...adminErrors,
    503: json(errorSchema, 'No database is configured'),
  },
});
const saveSettingsRoute = createRoute({
  method: 'put',
  path: '/admin/settings',
  tags: ['Store'],
  request: { body: body(storeSettingsSchema) },
  responses: {
    200: json(storeSettingsSchema, 'The shop settings, as saved'),
    ...adminErrors,
    503: json(errorSchema, 'No database is configured'),
  },
});
const staffListRoute = createRoute({
  method: 'get',
  path: '/admin/staff',
  tags: ['Staff'],
  request: { query: pageQuerySchema },
  responses: {
    200: json(staffListSchema, 'Staff accounts by name'),
    ...adminErrors,
    503: json(errorSchema, 'No database is configured'),
  },
});
const newStaffRoute = createRoute({
  method: 'post',
  path: '/admin/staff',
  tags: ['Staff'],
  request: { body: body(newStaffSchema) },
  responses: {
    201: json(staffMemberSchema, 'The new account'),
    ...adminErrors,
    409: json(errorSchema, 'That email is taken'),
    503: json(errorSchema, 'Sign-in is not configured'),
  },
});
const updateStaffRoute = createRoute({
  method: 'patch',
  path: '/admin/staff/{id}',
  tags: ['Staff'],
  request: { params: idParam, body: body(staffUpdateSchema) },
  responses: {
    200: json(staffMemberSchema, 'The account, as saved'),
    ...adminErrors,
    404: json(errorSchema, 'No such staff account'),
    409: json(errorSchema, 'Yourself, the last admin, or a shipper on the road'),
    503: json(errorSchema, 'No database is configured'),
  },
});
const dashboardRoute = createRoute({
  method: 'get',
  path: '/admin/dashboard',
  tags: ['Admin'],
  responses: {
    200: json(dashboardSchema, "Today's numbers"),
    ...adminErrors,
    503: json(errorSchema, 'No database is configured'),
  },
});

const costingRoute = createRoute({
  method: 'get',
  path: '/admin/costing',
  tags: ['Costing'],
  responses: {
    200: json(costingSchema, 'Cost per piece of every product with a recipe, lowest margin first'),
    ...adminErrors,
    503: json(errorSchema, 'No database is configured'),
  },
});

const recipeResponses = {
  ...adminErrors,
  503: json(errorSchema, 'No database is configured'),
};
const oneRecipe = { ...recipeResponses, 404: json(errorSchema, 'No such product') };
const productParam = z.object({ productId: z.string().min(1) });
const recipesRoute = createRoute({
  method: 'get',
  path: '/admin/recipes',
  tags: ['Costing'],
  request: { query: recipeQuerySchema },
  responses: {
    200: json(recipeListSchema, 'Products and whether they have a recipe'),
    ...recipeResponses,
  },
});
const recipeRoute = createRoute({
  method: 'get',
  path: '/admin/recipes/{productId}',
  tags: ['Costing'],
  request: { params: productParam },
  responses: { 200: json(recipeSchema, 'The recipe; bakers get no money in it'), ...oneRecipe },
});
const saveRecipeRoute = createRoute({
  method: 'put',
  path: '/admin/recipes/{productId}',
  tags: ['Costing'],
  request: { params: productParam, body: body(recipeInputSchema) },
  responses: { 200: json(recipeSchema, 'The saved recipe'), ...oneRecipe },
});

const ingredientResponses = {
  ...adminErrors,
  503: json(errorSchema, 'No database is configured'),
};
const oneIngredient = {
  ...ingredientResponses,
  404: json(errorSchema, 'No such ingredient'),
};
const ingredientsRoute = createRoute({
  method: 'get',
  path: '/admin/ingredients',
  tags: ['Costing'],
  request: { query: ingredientQuerySchema },
  responses: {
    200: json(ingredientListSchema, 'Ingredients by name, with the current price'),
    ...ingredientResponses,
  },
});
const newIngredientRoute = createRoute({
  method: 'post',
  path: '/admin/ingredients',
  tags: ['Costing'],
  request: { body: body(newIngredientSchema) },
  responses: {
    201: json(ingredientSchema, 'The new ingredient'),
    ...ingredientResponses,
  },
});
const renameIngredientRoute = createRoute({
  method: 'patch',
  path: '/admin/ingredients/{id}',
  tags: ['Costing'],
  request: { params: idParam, body: body(ingredientRenameSchema) },
  responses: { 200: json(ingredientSchema, 'The ingredient, renamed'), ...oneIngredient },
});
const priceHistoryRoute = createRoute({
  method: 'get',
  path: '/admin/ingredients/{id}/prices',
  tags: ['Costing'],
  request: { params: idParam, query: pageQuerySchema },
  responses: { 200: json(priceHistorySchema, 'Prices, newest first'), ...oneIngredient },
});
const newPriceRoute = createRoute({
  method: 'post',
  path: '/admin/ingredients/{id}/prices',
  tags: ['Costing'],
  request: { params: idParam, body: body(priceInputSchema) },
  responses: {
    201: json(ingredientSchema, 'The ingredient at its current price'),
    ...oneIngredient,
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
  adminCatalog,
  adminBakes,
  adminOrders,
  orders,
  oven,
  delivery,
  shipping,
  createShipper,
  store,
  staff,
  dashboard,
  costing,
  ingredients,
  recipes,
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
    .openapi(adminProductsRoute, async (context) => {
      context.header('Cache-Control', 'no-store');
      return context.json(await adminCatalog.listProducts(context.req.valid('query')), 200);
    })
    .openapi(createProductRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      return context.json(
        await adminCatalog.createProduct(user.id, context.req.valid('json')),
        201,
      );
    })
    .openapi(updateProductRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      const { id } = context.req.valid('param');
      return context.json(
        await adminCatalog.updateProduct(user.id, id, context.req.valid('json')),
        200,
      );
    })
    .openapi(createCategoryRoute, async (context) =>
      context.json(await adminCatalog.createCategory(context.req.valid('json')), 201),
    )
    .openapi(updateCategoryRoute, async (context) =>
      context.json(
        await adminCatalog.updateCategory(context.req.valid('param').id, context.req.valid('json')),
        200,
      ),
    )
    .openapi(bakesRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      return context.json({ items: await adminBakes.list(user, context.req.valid('query')) }, 200);
    })
    .openapi(createBakeRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      return context.json(await adminBakes.create(user, context.req.valid('json')), 201);
    })
    .openapi(updateBakeRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      const { id } = context.req.valid('param');
      return context.json(await adminBakes.update(user, id, context.req.valid('json')), 200);
    })
    .openapi(bakeActionRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      const { id } = context.req.valid('param');
      const { action } = context.req.valid('json');
      return context.json(await adminBakes.act(user, id, action), 200);
    })
    .openapi(staffOrdersRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      return context.json(await adminOrders.list(user), 200);
    })
    .openapi(staffOrderRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      const order = await adminOrders.get(user, context.req.valid('param').code);
      if (!order) {
        return context.json({ error: { code: 'NOT_FOUND', message: 'Order not found' } }, 404);
      }
      return context.json(order, 200);
    })
    .openapi(staffOrderActionRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      const { code } = context.req.valid('param');
      const { action } = context.req.valid('json');
      return context.json(await adminOrders.act(user, code, action), 200);
    })
    .openapi(deliveryBoardRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user || !shipping) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      return context.json(await shipping.board(user), 200);
    })
    .openapi(assignRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user || !shipping) return context.json(notSignedIn, 401);
      const { code } = context.req.valid('param');
      const { shipperId } = context.req.valid('json');
      return context.json(await shipping.assign(user, code, shipperId), 200);
    })
    .openapi(zonesRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user || !shipping) return context.json(notSignedIn, 401);
      return context.json(await shipping.setZones(user, context.req.valid('json')), 200);
    })
    .openapi(newShipperRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user || !createShipper) return context.json(notSignedIn, 401);
      return context.json(await createShipper(user, context.req.valid('json')), 201);
    })
    .openapi(myDeliveriesRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user || !shipping) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      return context.json(await shipping.mine(user), 200);
    })
    .openapi(myDeliveryRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user || !shipping) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      return context.json(await shipping.get(user, context.req.valid('param').code), 200);
    })
    .openapi(shipperActionRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user || !shipping) return context.json(notSignedIn, 401);
      const { code } = context.req.valid('param');
      return context.json(await shipping.act(user, code, context.req.valid('json')), 200);
    })
    .openapi(createOrderRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      return context.json(await orders.create(user, context.req.valid('json')), 201);
    })
    .openapi(ordersRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      return context.json(await orders.list(user, context.req.valid('query')), 200);
    })
    .openapi(vouchersRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      return context.json({ items: await orders.vouchers(user) }, 200);
    })
    .openapi(orderRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      const order = await orders.get(user, context.req.valid('param').id);
      if (!order) {
        return context.json({ error: { code: 'NOT_FOUND', message: 'Order not found' } }, 404);
      }
      return context.json(order, 200);
    })
    .openapi(signUploadRoute, async (context) => {
      context.header('Cache-Control', 'no-store');
      return context.json(adminCatalog.signImageUpload(), 200);
    })
    .openapi(otpInboxRoute, async (context) => {
      context.header('Cache-Control', 'no-store');
      return otpInbox
        ? context.json({ items: otpInbox() }, 200)
        : context.json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }, 404);
    })
    .openapi(storeRoute, async (context) =>
      store ? context.json(await store.read(), 200) : context.json(unavailable, 503),
    )
    .openapi(adminSettingsRoute, async (context) => {
      context.header('Cache-Control', 'no-store');
      return store ? context.json(await store.read(), 200) : context.json(unavailable, 503);
    })
    .openapi(saveSettingsRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      if (!store) return context.json(unavailable, 503);
      return context.json(await store.save(user, context.req.valid('json')), 200);
    })
    .openapi(staffListRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      if (!staff) return context.json(unavailable, 503);
      return context.json(await staff.list(user, context.req.valid('query')), 200);
    })
    .openapi(newStaffRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      if (!staff) return context.json(unavailable, 503);
      return context.json(await staff.create(user, context.req.valid('json')), 201);
    })
    .openapi(updateStaffRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      if (!staff) return context.json(unavailable, 503);
      const { id } = context.req.valid('param');
      return context.json(await staff.update(user, id, context.req.valid('json')), 200);
    })
    .openapi(dashboardRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      context.header('Cache-Control', 'no-store');
      return dashboard ? context.json(await dashboard(user), 200) : context.json(unavailable, 503);
    })
    .openapi(ingredientsRoute, async (context) =>
      ingredients
        ? context.json(await ingredients.list(context.req.valid('query')), 200)
        : context.json(unavailable, 503),
    )
    .openapi(newIngredientRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      return ingredients
        ? context.json(await ingredients.create(user.id, context.req.valid('json')), 201)
        : context.json(unavailable, 503);
    })
    .openapi(renameIngredientRoute, async (context) => {
      const { id } = context.req.valid('param');
      return ingredients
        ? context.json(await ingredients.rename(id, context.req.valid('json')), 200)
        : context.json(unavailable, 503);
    })
    .openapi(priceHistoryRoute, async (context) => {
      const { id } = context.req.valid('param');
      return ingredients
        ? context.json(await ingredients.history(id, context.req.valid('query')), 200)
        : context.json(unavailable, 503);
    })
    .openapi(newPriceRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      const { id } = context.req.valid('param');
      return ingredients
        ? context.json(await ingredients.addPrice(user.id, id, context.req.valid('json')), 201)
        : context.json(unavailable, 503);
    })
    .openapi(costingRoute, async (context) =>
      costing ? context.json(await costing(), 200) : context.json(unavailable, 503),
    )
    .openapi(recipesRoute, async (context) =>
      recipes
        ? context.json(await recipes.list(context.req.valid('query')), 200)
        : context.json(unavailable, 503),
    )
    .openapi(recipeRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      const { productId } = context.req.valid('param');
      return recipes
        ? context.json(await recipes.get(productId, user.role === 'ADMIN'), 200)
        : context.json(unavailable, 503);
    })
    .openapi(saveRecipeRoute, async (context) => {
      const user = await currentUser(context.req.raw.headers);
      if (!user) return context.json(notSignedIn, 401);
      const { productId } = context.req.valid('param');
      return recipes
        ? context.json(await recipes.save(user.id, productId, context.req.valid('json')), 200)
        : context.json(unavailable, 503);
    })
    .openapi(ovenRoute, async (context) => {
      // Live numbers: nothing along the way may keep a copy.
      context.header('Cache-Control', 'no-store');
      return oven
        ? context.json(await oven.board(), 200)
        : context.json(
            { error: { code: 'DATABASE_UNAVAILABLE', message: 'No database is configured' } },
            503,
          );
    })
    .openapi(deliveryAreaRoute, async (context) =>
      delivery
        ? context.json(await delivery.area(), 200)
        : context.json(
            { error: { code: 'DATABASE_UNAVAILABLE', message: 'No database is configured' } },
            503,
          ),
    )
    .openapi(deliveryQuoteRoute, async (context) => {
      context.header('Cache-Control', 'no-store');
      return delivery
        ? context.json(await delivery.quote(context.req.valid('json')), 200)
        : context.json(
            { error: { code: 'DATABASE_UNAVAILABLE', message: 'No database is configured' } },
            503,
          );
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
