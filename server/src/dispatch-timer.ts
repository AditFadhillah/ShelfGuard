import { PrismaClient } from '@prisma/client';

export const DISPATCH_STAGE_DELAY_MS = 60_000;
export const DISPATCH_TIMER_INTERVAL_MS = 1_000;

export async function advanceDispatches(prisma: PrismaClient, now = new Date()): Promise<void> {
  const cutoff = new Date(now.getTime() - DISPATCH_STAGE_DELAY_MS);
  const due = await prisma.officeDispatch.findMany({
    where: { status: { in: ['Packaged', 'Delivering'] }, statusChangedAt: { lte: cutoff } },
    select: { id: true, status: true },
  });

  for (const dispatch of due) {
    const next = dispatch.status === 'Packaged' ? 'Delivering' : 'Received';
    await prisma.$transaction(async (tx) => {
      const updated = await tx.officeDispatch.updateMany({
        where: { id: dispatch.id, status: dispatch.status, statusChangedAt: { lte: cutoff } },
        data: { status: next, statusChangedAt: now },
      });
      if (updated.count) {
        await tx.dispatchEvent.create({
          data: { dispatchId: dispatch.id, status: next, createdAt: now },
        });
      }
    });
  }
}
