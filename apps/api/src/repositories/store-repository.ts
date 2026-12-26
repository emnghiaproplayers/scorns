import type { PrismaClient } from '@scorns/db';
import { HOLD_MINUTES } from '@scorns/domain/order';
import { type StoreSettings, storeSettingsSchema } from '@scorns/shared/store';
import { PICKUP_GRACE_MINUTES } from './paid-order';

const DEFAULTS: StoreSettings = {
  openingHours: { open: '06:30', close: '20:00' },
  holdMinutes: HOLD_MINUTES,
  pickupGraceMinutes: PICKUP_GRACE_MINUTES,
};
const KEYS = ['holdMinutes', 'pickupGraceMinutes'] as const;

/** The settings of one branch. A missing or broken value falls back to the business rule default. */
export async function readStoreSettings(
  db: Pick<PrismaClient, 'branch'>,
  branchId: string,
): Promise<StoreSettings> {
  const branch = await db.branch.findUnique({
    where: { id: branchId },
    select: { openingHours: true, settings: { where: { key: { in: [...KEYS] } } } },
  });
  const stored = Object.fromEntries((branch?.settings ?? []).map((row) => [row.key, row.value]));
  const pick = <K extends keyof StoreSettings>(key: K, value: unknown): StoreSettings[K] => {
    const parsed = storeSettingsSchema.shape[key].safeParse(value);
    return (parsed.success ? parsed.data : DEFAULTS[key]) as StoreSettings[K];
  };
  return {
    openingHours: pick('openingHours', branch?.openingHours),
    holdMinutes: pick('holdMinutes', stored.holdMinutes),
    pickupGraceMinutes: pick('pickupGraceMinutes', stored.pickupGraceMinutes),
  };
}

export function createStoreRepository(prisma: PrismaClient) {
  const defaultBranchId = async () =>
    (await prisma.branch.findFirst({ orderBy: { createdAt: 'asc' } }))?.id ?? null;
  return {
    defaultBranchId,
    read: (branchId: string) => readStoreSettings(prisma, branchId),

    /** New values and the audit line are saved together. */
    async save(branchId: string, input: StoreSettings, actorId: string) {
      await prisma.$transaction(
        async (tx) => {
          const before = await readStoreSettings(tx, branchId);
          await tx.branch.update({
            where: { id: branchId },
            data: { openingHours: input.openingHours },
          });
          for (const key of KEYS) {
            await tx.storeSetting.upsert({
              where: { branchId_key: { branchId, key } },
              create: { branchId, key, value: input[key] },
              update: { value: input[key] },
            });
          }
          await tx.auditLog.create({
            data: {
              branchId,
              actorId,
              action: 'STORE_SETTINGS_CHANGED',
              entity: 'branch',
              entityId: branchId,
              before,
              after: input,
            },
          });
        },
        { maxWait: 15_000, timeout: 20_000 },
      );
    },
  };
}

export type StoreRepository = ReturnType<typeof createStoreRepository>;
