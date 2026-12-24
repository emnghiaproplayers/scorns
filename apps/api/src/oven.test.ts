import { describe, expect, it, vi } from 'vitest';
import type { BakeRepository } from './repositories/bake-repository';
import { createBakeService } from './services/bake-service';
import { createOvenService } from './services/oven-service';

const NOW = new Date('2026-12-20T03:00:00Z');
const at = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

const row = {
  id: 'b1',
  quantity: 10,
  reservedQty: 3,
  soldQty: 1,
  status: 'BAKING',
  scheduledOutAt: at(30),
  outAt: null,
  publicReserveFrom: at(-30),
  product: {
    slug: 'matcha-croissant',
    name: { vi: 'Croissant matcha', en: 'Matcha croissant' },
    priceVnd: 58_000,
    images: [],
  },
};

describe('the oven board', () => {
  it('lets go of abandoned holds before counting what is free', async () => {
    const order: string[] = [];
    const repository = {
      defaultBranchId: async () => 'branch-1',
      board: async () => {
        order.push('read');
        return [row];
      },
    } as unknown as BakeRepository;
    const board = await createOvenService(
      repository,
      async () => order.push('sweep'),
      () => NOW,
    ).board();

    expect(order).toEqual(['sweep', 'read']);
    expect(board.branchId).toBe('branch-1');
    expect(board.batches[0]).toMatchObject({
      available: 6,
      imageUrl: null,
      status: 'BAKING',
      outAt: null,
    });
    // Nothing about who holds the portions leaves the server.
    expect(Object.keys(board.batches[0] ?? {})).not.toContain('reservedQty');
  });

  it('leaves out a batch that is past its time and was never started', async () => {
    const late = { ...row, id: 'late', status: 'PLANNED', scheduledOutAt: at(-1) };
    const lateInTheOven = { ...row, id: 'slow', scheduledOutAt: at(-1) };
    const repository = {
      defaultBranchId: async () => 'branch-1',
      board: async () => [late, lateInTheOven],
    } as unknown as BakeRepository;
    const board = await createOvenService(
      repository,
      async () => 0,
      () => NOW,
    ).board();
    expect(board.batches.map((batch) => batch.id)).toEqual(['slow']);
  });
});

describe('announcing batch changes', () => {
  const stored = {
    ...row,
    productId: 'p1',
    outAt: null,
    earlyReserveFrom: at(-40),
    product: { slug: 'matcha-croissant', name: row.product.name, bakeMinutes: 20 },
  };

  it('announces a saved step and stays quiet about a refused one', async () => {
    const onChange = vi.fn();
    const repository = {
      batch: async () => stored,
      changeStatus: async () => true,
    } as unknown as BakeRepository;
    const service = createBakeService(repository, () => NOW, onChange);
    const actor = { branchId: 'branch-1' } as Parameters<typeof service.act>[0];

    await service.act(actor, 'b1', 'OUT');
    expect(onChange).toHaveBeenCalledWith('b1');

    onChange.mockClear();
    // A batch that is already baking cannot be started again.
    await expect(service.act(actor, 'b1', 'START')).rejects.toMatchObject({
      code: 'INVALID_TRANSITION',
    });
    expect(onChange).not.toHaveBeenCalled();
  });
});
