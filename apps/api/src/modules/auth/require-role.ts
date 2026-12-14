import type { Me, UserRole } from '@scorns/shared/auth';
import type { MiddlewareHandler } from 'hono';
import { AppError } from '../../lib/errors';

/** Lets a request through only when its session belongs to one of the given roles. */
export function requireRole(
  currentUser: (headers: Headers) => Promise<Me | null>,
  roles: readonly UserRole[],
): MiddlewareHandler {
  return async (context, next) => {
    const user = await currentUser(context.req.raw.headers);
    if (!user) throw new AppError('UNAUTHENTICATED', 401, 'Sign in first');
    if (!roles.includes(user.role)) throw new AppError('FORBIDDEN', 403, 'Not allowed');
    await next();
  };
}
