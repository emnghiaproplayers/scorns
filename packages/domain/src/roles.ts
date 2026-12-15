/** Where a person lands after signing in, by role. Pure: the API still guards every area. */
export function homePathForRole(role: string): string {
  switch (role) {
    case 'OWNER':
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
