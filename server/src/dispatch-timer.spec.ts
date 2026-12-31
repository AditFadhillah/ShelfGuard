// @vitest-environment node
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { advanceDispatches } from './dispatch-timer';

describe('simulated dispatch timer', () => {
  const pool = new Pool({ connectionString: 'postgresql://localhost/unused' });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  const now = new Date('2026-01-01T10:02:00.000Z');
  const dispatch = {
    id: 'dispatch-1',
    inventoryItemId: null,
    itemName: 'Monitor',
    sku: 'MON-00001',
    office: 'Main',
    quantity: 1,
    createdAt: new Date('2026-01-01T10:00:00.000Z'),
    statusChangedAt: new Date('2026-01-01T10:01:00.000Z'),
  };

  afterEach(() => vi.restoreAllMocks());

  it('only selects stages that have been active for at least one minute', async () => {
    const find = vi.spyOn(prisma.officeDispatch, 'findMany').mockResolvedValue([]);
    await advanceDispatches(prisma, now);
    expect(find).toHaveBeenCalledWith({
      where: {
        status: { in: ['Packaged', 'Delivering'] },
        statusChangedAt: { lte: new Date('2026-01-01T10:01:00.000Z') },
      },
      select: { id: true, status: true },
    });
  });

  it.each([
    ['Packaged', 'Delivering'],
    ['Delivering', 'Received'],
  ] as const)('records %s to %s atomically', async (previous, next) => {
    vi.spyOn(prisma.officeDispatch, 'findMany').mockResolvedValue([
      { ...dispatch, status: previous },
    ]);
    vi.spyOn(prisma, '$transaction').mockImplementation(async (callback) => {
      if (typeof callback !== 'function') throw new Error('Expected interactive transaction');
      return callback(prisma);
    });
    const update = vi.spyOn(prisma.officeDispatch, 'updateMany').mockResolvedValue({ count: 1 });
    const create = vi.spyOn(prisma.dispatchEvent, 'create').mockResolvedValue({
      id: 'event-1', dispatchId: 'dispatch-1', status: next, createdAt: now,
    });

    await advanceDispatches(prisma, now);
    expect(update).toHaveBeenCalledWith({
      where: { id: 'dispatch-1', status: previous, statusChangedAt: { lte: new Date('2026-01-01T10:01:00.000Z') } },
      data: { status: next, statusChangedAt: now },
    });
    expect(create).toHaveBeenCalledWith({ data: { dispatchId: 'dispatch-1', status: next, createdAt: now } });
  });

  it('does not duplicate events when another worker advances the same dispatch', async () => {
    vi.spyOn(prisma.officeDispatch, 'findMany').mockResolvedValue([{ ...dispatch, status: 'Packaged' }]);
    vi.spyOn(prisma, '$transaction').mockImplementation(async (callback) => {
      if (typeof callback !== 'function') throw new Error('Expected interactive transaction');
      return callback(prisma);
    });
    vi.spyOn(prisma.officeDispatch, 'updateMany').mockResolvedValue({ count: 0 });
    const create = vi.spyOn(prisma.dispatchEvent, 'create');
    await advanceDispatches(prisma, now);
    expect(create).not.toHaveBeenCalled();
  });
});
