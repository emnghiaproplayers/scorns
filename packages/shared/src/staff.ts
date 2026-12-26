// Staff accounts as the admin manages them.
import { z } from 'zod';
import { STAFF_ROLES } from './auth';

export const staffRoleSchema = z.enum(STAFF_ROLES);

export const staffMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: staffRoleSchema,
  locked: z.boolean(),
});

export const staffListSchema = z.object({
  items: z.array(staffMemberSchema),
  total: z.number().int(),
});

export const newStaffSchema = z.object({
  name: z.string().trim().min(1).max(60),
  email: z.email().max(120),
  password: z.string().min(10).max(128),
  role: staffRoleSchema,
});

export const staffUpdateSchema = z
  .object({ role: staffRoleSchema, locked: z.boolean() })
  .partial()
  .refine((value) => value.role !== undefined || value.locked !== undefined, {
    message: 'Change the role, the lock or both',
  });

export type StaffMember = z.infer<typeof staffMemberSchema>;
export type StaffList = z.infer<typeof staffListSchema>;
export type NewStaff = z.infer<typeof newStaffSchema>;
export type StaffUpdate = z.infer<typeof staffUpdateSchema>;
