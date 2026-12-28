import prisma from '@/lib/database';

export const CREDITS_PER_ANALYSIS = 1;

/** When a monthly re-scan is next due. */
export const nextMonth = () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

// Longer than a full queue takes to clear
const STALE_AFTER_MS = 6 * 60 * 60 * 1000;

/**
 * False if the capture job belongs to someone else. A job with no saved run yet
 * (just captured, or a manual upload) is allowed: its ID is only known to its creator.
 */
export async function canUseCaptureJob(userId: number, captureJobId: string): Promise<boolean> {
  const othersRun = await prisma.analysisRun.findFirst({
    where: { captureJobId, project: { userId: { not: userId } } },
    select: { id: true },
  });
  return !othersRun;
}

/** Marks a running analysis as failed and refunds its credit. Safe to call more than once. */
export async function failAnalysisRun(runId: number, message: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.analysisRun.updateMany({
      where: { id: runId, status: 'analyzing' },
      data: { status: 'failed', progress: { stage: 'failed', percentage: 0, message } },
    });
    if (count === 0) return; // already failed (and refunded) or completed

    const run = await tx.analysisRun.findUniqueOrThrow({
      where: { id: runId },
      select: { project: { select: { userId: true } } },
    });
    await tx.user.update({
      where: { id: run.project.userId },
      data: { credits: { increment: CREDITS_PER_ANALYSIS } },
    });
  });
}

/** Refunds runs the pipeline never reported back on, e.g. because it restarted. */
export async function failStaleRuns(userId: number): Promise<void> {
  const running = await prisma.analysisRun.findMany({
    where: { status: 'analyzing', project: { userId } },
    select: { id: true, progress: true },
  });
  for (const run of running) {
    const startedAt = (run.progress as { startedAt?: string } | null)?.startedAt;
    if (startedAt && Date.now() - Date.parse(startedAt) > STALE_AFTER_MS) {
      await failAnalysisRun(run.id, 'The analysis did not finish. Your credit was refunded.');
    }
  }
}
