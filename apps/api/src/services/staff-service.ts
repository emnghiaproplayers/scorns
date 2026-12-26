import { staffChangeProblem } from '@scorns/domain/staff';
import type { ApiSources } from '@scorns/shared/api';
import type { Me } from '@scorns/shared/auth';
import { pageWindow } from '@scorns/shared/pages';
import { type NewStaff, staffMemberSchema } from '@scorns/shared/staff';
import type { StaffRepository, StaffRow } from '../repositories/staff-repository';
import { AppError } from '../utils/errors';

const toMember = (row: StaffRow) =>
  staffMemberSchema.parse({ ...row, locked: row.banned === true });

const PROBLEMS = {
  NOT_FOUND: [404, 'No such staff account'],
  SELF_CHANGE: [409, 'You can not change your own account'],
  LAST_ADMIN: [409, 'The shop needs at least one admin'],
  SHIPPER_BUSY: [409, 'This shipper is on the way with an order'],
} as const;

export function createStaffService(
  repository: StaffRepository,
  createAccount: (actor: Me, input: NewStaff) => Promise<{ id: string }>,
): NonNullable<ApiSources['staff']> {
  return {
    async list(_actor, query) {
      const { rows, total } = await repository.list(pageWindow({ pageSize: 10, ...query }));
      return { items: rows.map(toMember), total };
    },

    async create(actor, input) {
      const { id } = await createAccount(actor, input);
      return toMember({
        id,
        name: input.name,
        email: input.email.toLowerCase(),
        role: input.role,
        banned: false,
      });
    },

    async update(actor, id, input) {
      const saved = await repository.update(actor.id, id, input, staffChangeProblem);
      if ('problem' in saved) {
        const [status, message] = PROBLEMS[saved.problem];
        throw new AppError(saved.problem, status, message);
      }
      return toMember(saved.row);
    },
  };
}
