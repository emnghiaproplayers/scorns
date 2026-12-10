import { createRoute, OpenAPIHono } from '@hono/zod-openapi';
import { type Health, healthSchema } from '@scorns/shared/health';

const route = createRoute({
  method: 'get',
  path: '/health',
  responses: {
    200: {
      content: { 'application/json': { schema: healthSchema } },
      description: 'Service status',
    },
  },
});

export function healthRoutes(checkDatabase: () => Promise<Health['database']>) {
  return new OpenAPIHono().openapi(route, async (context) => {
    return context.json(
      {
        status: 'ok' as const,
        version: process.env.RENDER_GIT_COMMIT?.slice(0, 7) ?? 'dev',
        uptimeSeconds: Math.floor(process.uptime()),
        database: await checkDatabase(),
      },
      200,
    );
  });
}
