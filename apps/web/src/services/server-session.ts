import { redirectForAccess } from '@scorns/domain/roles';
import { type Me, meSchema, STAFF_ROLES, type UserRole } from '@scorns/shared/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:4000';

/** The signed-in person, asked from the API with the visitor's own cookies. Null without a session. */
export async function getServerUser(): Promise<Me | null> {
  const cookie = (await cookies()).toString();
  if (!cookie) return null;
  try {
    const response = await fetch(`${apiOrigin}/me`, { headers: { cookie }, cache: 'no-store' });
    return response.ok ? meSchema.parse(await response.json()) : null;
  } catch {
    // The API is unreachable: treat the visitor as signed out rather than show a private page.
    return null;
  }
}

/**
 * Call at the top of a private page or layout. Whoever may not be here is redirected before any of the
 * page is drawn. The API still guards the data behind it.
 */
export async function requireRole(allowed: readonly UserRole[]): Promise<Me> {
  const user = await getServerUser();
  const target = redirectForAccess(user?.role ?? null, allowed);
  if (target || !user) redirect(target ?? '/login');
  return user;
}

export const requireStaff = () => requireRole(STAFF_ROLES);
export const requireOwner = () => requireRole(['OWNER']);
