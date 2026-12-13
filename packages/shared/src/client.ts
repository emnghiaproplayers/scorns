import { hc } from 'hono/client';
import type { ApiRoutes } from './api';

/**
 * Typed client for the API. Web passes `/api` (the Next.js proxy); mobile passes the API origin.
 * Only types are imported from the route definitions, so no server code ends up in the bundle.
 */
export function createApiClient(baseUrl: string) {
  return hc<ApiRoutes>(baseUrl);
}
