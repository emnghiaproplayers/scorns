// Who is signed in and what they may do. The role names match the UserRole enum in the database.
import { z } from 'zod';

export const USER_ROLES = ['CUSTOMER', 'COUNTER_STAFF', 'BAKER', 'SHIPPER', 'OWNER'] as const;
export const STAFF_ROLES = ['COUNTER_STAFF', 'BAKER', 'SHIPPER', 'OWNER'] as const;

export const userRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof userRoleSchema>;

/** The signed-in person, as the API describes them. */
export const meSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  image: z.string().nullable(),
  role: userRoleSchema,
  locale: z.string(),
  branchId: z.string().nullable(),
});
export type Me = z.infer<typeof meSchema>;

export const isStaff = (role: UserRole) => (STAFF_ROLES as readonly UserRole[]).includes(role);
