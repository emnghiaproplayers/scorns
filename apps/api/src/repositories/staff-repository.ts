import type { PrismaClient } from '@scorns/db';
import type { StaffChangeProblem, staffChangeProblem } from '@scorns/domain/staff';
import { STAFF_ROLES, type UserRole } from '@scorns/shared/auth';
import type { StaffUpdate } from '@scorns/shared/staff';

const select = { id: true, name: true, email: true, role: true, banned: true } as const;

export type StaffRow = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  banned: boolean | null;
};

export type StaffSaved =
  | { row: StaffRow }
  | { problem: StaffChangeProblem | 'NOT_FOUND' | 'SHIPPER_BUSY' };

export function createStaffRepository(prisma: PrismaClient) {
  return {
    async list(window?: { skip: number; take: number }) {
      const where = { role: { in: [...STAFF_ROLES] } };
      const [rows, total] = await prisma.$transaction([
        prisma.user.findMany({
          where,
          select,
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          ...window,
        }),
        prisma.user.count({ where }),
      ]);
      return { rows, total };
    },

    /**
     * Changes one account under a lock on every admin row, so two admins locking each other at the
     * same moment can not leave the shop with none. Signs the person out in the same transaction.
     */
    update(
      actorId: string,
      id: string,
      change: StaffUpdate,
      check: typeof staffChangeProblem,
    ): Promise<StaffSaved> {
      return prisma.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT id FROM "user" WHERE role = 'ADMIN' FOR UPDATE`;
          const current = await tx.user.findFirst({
            where: { id, role: { in: [...STAFF_ROLES] } },
            select: { ...select, branchId: true },
          });
          if (!current) return { problem: 'NOT_FOUND' as const };
          const activeAdmins = await tx.user.count({
            where: { role: 'ADMIN', NOT: { banned: true } },
          });
          const target = { id, role: current.role, locked: current.banned === true };
          const problem = check({ actorId, target, change, activeAdmins });
          if (problem) return { problem };

          const role = change.role ?? current.role;
          const locked = change.locked ?? target.locked;
          if (role === current.role && locked === target.locked) return { row: current };

          if (current.role === 'SHIPPER') {
            const onTheWay = await tx.delivery.count({
              where: { shipperId: id, status: 'ON_THE_WAY' },
            });
            if (onTheWay > 0) return { problem: 'SHIPPER_BUSY' as const };
            // What they had not picked up goes back to the counter to hand out again.
            await tx.delivery.updateMany({
              where: { shipperId: id, status: 'ASSIGNED' },
              data: { status: 'PENDING', shipperId: null, assignedAt: null },
            });
          }
          const row = await tx.user.update({
            where: { id },
            data: { role, banned: locked },
            select,
          });
          await tx.session.deleteMany({ where: { userId: id } });
          await tx.auditLog.create({
            data: {
              branchId: current.branchId,
              actorId,
              action: 'STAFF_ACCOUNT_CHANGED',
              entity: 'user',
              entityId: id,
              before: { role: current.role, locked: target.locked },
              after: { role, locked },
            },
          });
          return { row };
        },
        { maxWait: 15_000, timeout: 20_000 },
      );
    },
  };
}

export type StaffRepository = ReturnType<typeof createStaffRepository>;
