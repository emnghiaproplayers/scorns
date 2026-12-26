import { OTP_RULES } from '@scorns/domain/otp-limits';
import { maskPhone } from '@scorns/domain/phone';
import { type BetterAuthOptions, betterAuth } from 'better-auth';
import { admin, phoneNumber } from 'better-auth/plugins';
import { createAccessControl } from 'better-auth/plugins/access';
import { adminAc, defaultStatements } from 'better-auth/plugins/admin/access';
import type { OtpSender } from '../adapters/otp-sender';
import { otpGuard } from '../middleware/otp-guard';

// Only the admin may manage other accounts. What staff may do in the shop is checked by requireRole.
const accessControl = createAccessControl(defaultStatements);
const noAccountManagement = accessControl.newRole({ user: [], session: [] });
const roles = {
  ADMIN: accessControl.newRole(adminAc.statements),
  COUNTER_STAFF: noAccountManagement,
  BAKER: noAccountManagement,
  SHIPPER: noAccountManagement,
  CUSTOMER: noAccountManagement,
};

const ADMIN_PLUGIN_ROUTES = [
  'ban-user',
  'create-user',
  'get-user',
  'has-permission',
  'impersonate-user',
  'list-user-sessions',
  'list-users',
  'remove-user',
  'revoke-user-session',
  'revoke-user-sessions',
  'set-role',
  'set-user-password',
  'stop-impersonating',
  'unban-user',
  'update-user',
].map((route) => `/admin/${route}`);

export type AuthConfig = {
  database: BetterAuthOptions['database'];
  secret: string;
  /** The website address: browsers reach these routes through its /api/auth proxy. */
  baseURL: string;
  trustedOrigins?: string[];
  google?: { clientId: string; clientSecret: string };
  /** Without a sender, no code can be requested. */
  sendOtp?: OtpSender;
};

export function createAuth({
  database,
  secret,
  baseURL,
  trustedOrigins,
  google,
  sendOtp,
}: AuthConfig) {
  return betterAuth({
    database,
    secret,
    baseURL,
    trustedOrigins,
    // Staff sign in with a password, and only the admin (or the seed script) creates them.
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
    plugins: [
      admin({ ac: accessControl, roles, defaultRole: 'CUSTOMER', adminRoles: ['ADMIN'] }),
      phoneNumber({
        otpLength: OTP_RULES.codeLength,
        expiresIn: OTP_RULES.codeTtlSeconds,
        allowedAttempts: OTP_RULES.maxAttempts,
        // Without a sender both code routes are closed below.
        sendOTP: async ({ phoneNumber, code }) => sendOtp?.(phoneNumber, code),
        // The first correct code creates the account. Better Auth needs an address and a name; the
        // address is a placeholder that can never receive mail.
        signUpOnVerification: {
          getTempEmail: (phone) => `${phone.slice(1)}@phone.scorns.invalid`,
          getTempName: maskPhone,
        },
      }),
      otpGuard(),
    ],
    // Phone accounts have no password, so the password routes of the phone plugin stay closed.
    disabledPaths: [
      '/sign-in/phone-number',
      '/phone-number/request-password-reset',
      '/phone-number/reset-password',
      // Accounts change only through /admin/staff, which keeps one admin and writes the audit log.
      ...ADMIN_PLUGIN_ROUTES,
      ...(sendOtp ? [] : ['/phone-number/send-otp', '/phone-number/verify']),
    ],
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
