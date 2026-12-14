import { type BetterAuthOptions, betterAuth } from 'better-auth';
import { admin } from 'better-auth/plugins';
import { createAccessControl } from 'better-auth/plugins/access';
import { adminAc, defaultStatements } from 'better-auth/plugins/admin/access';

// Only the owner may manage other accounts. What staff may do in the shop is checked by requireRole.
const accessControl = createAccessControl(defaultStatements);
const noAccountManagement = accessControl.newRole({ user: [], session: [] });
const roles = {
  OWNER: accessControl.newRole(adminAc.statements),
  COUNTER_STAFF: noAccountManagement,
  BAKER: noAccountManagement,
  SHIPPER: noAccountManagement,
  CUSTOMER: noAccountManagement,
};

export type AuthConfig = {
  database: BetterAuthOptions['database'];
  secret: string;
  /** The website address: browsers reach these routes through its /api/auth proxy. */
  baseURL: string;
  trustedOrigins?: string[];
  google?: { clientId: string; clientSecret: string };
};

export function createAuth({ database, secret, baseURL, trustedOrigins, google }: AuthConfig) {
  return betterAuth({
    database,
    secret,
    baseURL,
    trustedOrigins,
    // Staff sign in with a password, and only the owner (or the seed script) creates them.
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 10 },
    socialProviders: google ? { google } : {},
    // A Google account never attaches itself to an existing account with the same address.
    account: { accountLinking: { disableImplicitLinking: true } },
    user: {
      additionalFields: {
        locale: { type: 'string', input: false, defaultValue: 'vi' },
        branchId: { type: 'string', input: false, required: false },
      },
    },
    plugins: [admin({ ac: accessControl, roles, defaultRole: 'CUSTOMER', adminRoles: ['OWNER'] })],
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
