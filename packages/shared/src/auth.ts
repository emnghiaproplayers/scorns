// Who is signed in and what they may do. The role names match the UserRole enum in the database.
import { z } from 'zod';
import { LOCALES } from './locales';

export const USER_ROLES = ['CUSTOMER', 'COUNTER_STAFF', 'BAKER', 'SHIPPER', 'ADMIN'] as const;
export const STAFF_ROLES = ['COUNTER_STAFF', 'BAKER', 'SHIPPER', 'ADMIN'] as const;

export const userRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof userRoleSchema>;

/** The signed-in person, as the API describes them. */
export const meSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  image: z.string().nullable(),
  /** Normalised +84… number; null for accounts that signed in another way. */
  phoneNumber: z.string().nullable(),
  role: userRoleSchema,
  locale: z.string(),
  branchId: z.string().nullable(),
  /** When the account was created (ISO 8601). */
  createdAt: z.string(),
});
export type Me = z.infer<typeof meSchema>;

export const isStaff = (role: UserRole) => (STAFF_ROLES as readonly UserRole[]).includes(role);

/** What a person may change about themselves. Role, phone and address are not on this list. */
export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    locale: z.enum(LOCALES),
  })
  .partial()
  .refine((value) => value.name !== undefined || value.locale !== undefined, {
    message: 'Send a name, a language or both',
  });
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;
