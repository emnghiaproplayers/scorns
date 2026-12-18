/** Where a person lands after signing in, by role. Pure: the API still guards every area. */
export function homePathForRole(role: string): string {
  switch (role) {
    case 'ADMIN':
    case 'COUNTER_STAFF':
    case 'BAKER':
      return '/admin';
    // The shipper app arrives later; until then shippers use the back office shell.
    case 'SHIPPER':
      return '/admin';
    default:
      return '/';
  }
}

/** Customers have no back office; everyone else does. */
export function canEnterBackOffice(role: string): boolean {
  return homePathForRole(role) === '/admin';
}

/**
 * Where to send someone who asks for a page limited to `allowed` roles; null means let them in.
 * No session goes to the sign-in page, a customer to the shop, and staff with the wrong role to the
 * back office home. The API still checks every request, so this only keeps the page itself private.
 */
export function redirectForAccess(role: string | null, allowed: readonly string[]): string | null {
  if (role === null) return '/login';
  if (allowed.includes(role)) return null;
  return canEnterBackOffice(role) ? '/admin' : '/';
}
