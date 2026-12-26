import { describe, expect, it } from 'vitest';
import { planReorder, type ReorderBatch } from './reorder';

const now = new Date('2026-12-26T03:00:00Z');
const batch = (id: string, over: Partial<ReorderBatch> = {}): ReorderBatch => ({
  id,
  productSlug: 'croissant',
  status: 'BAKING',
  available: 10,
  scheduledOutAt: '2026-12-26T05:00:00Z',
  publicReserveFrom: '2026-12-26T01:00:00Z',
  ...over,
});

describe('planReorder', () => {
  it('takes the earliest batch that can be held', () => {
    const plan = planReorder(
      [{ productSlug: 'croissant', quantity: 2 }],
      [batch('late', { scheduledOutAt: '2026-12-26T08:00:00Z' }), batch('soon')],
      now,
    );
    expect(plan).toEqual({ lines: [{ bakeBatchId: 'soon', quantity: 2 }], missing: [] });
  });

  it('skips closed, empty, not yet open and overdue batches', () => {
    const plan = planReorder(
      [{ productSlug: 'croissant', quantity: 1 }],
      [
        batch('cancelled', { status: 'CANCELLED' }),
        batch('empty', { available: 0 }),
        batch('closed', { publicReserveFrom: '2026-12-26T04:00:00Z' }),
        batch('overdue', { status: 'PLANNED', scheduledOutAt: '2026-12-26T02:00:00Z' }),
      ],
      now,
    );
    expect(plan).toEqual({ lines: [], missing: ['croissant'] });
  });

  it('adds what is left and says it is not all of it', () => {
    const plan = planReorder(
      [{ productSlug: 'croissant', quantity: 4 }],
      [batch('few', { available: 3 })],
      now,
    );
    expect(plan).toEqual({ lines: [{ bakeBatchId: 'few', quantity: 3 }], missing: ['croissant'] });
  });
});
