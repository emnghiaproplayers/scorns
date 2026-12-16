import { type Me, meSchema } from '@scorns/shared/auth';
import type { Auth } from '../services/auth-service';

/** Reads the session cookie and returns only the fields the API is willing to show. */
export function createCurrentUser(auth: Auth) {
  return async (headers: Headers): Promise<Me | null> => {
    const session = await auth.api.getSession({ headers });
    if (!session) return null;
    const { user } = session;
    return meSchema.parse({
      ...user,
      image: user.image ?? null,
      phoneNumber: user.phoneNumber ?? null,
      branchId: user.branchId ?? null,
      createdAt: user.createdAt.toISOString(),
    });
  };
}
