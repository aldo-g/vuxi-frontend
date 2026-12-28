import { NextResponse } from 'next/server';
import prisma from '@/lib/database';
import { CREDITS_PER_ANALYSIS, failAnalysisRun, nextMonth } from '@/lib/analysis-runs';
import { sendRescansStoppedEmail } from '@/lib/email';
import { isFromPipeline, pipelineFetch } from '@/lib/pipeline';
import { getPreviousScan } from '@/lib/report-utils';
import { validateAndNormalizeUrl } from '@/lib/validations';

const PER_CALL = 5; // leaves room in the pipeline's queue for people who are waiting
const DAY_MS = 24 * 60 * 60 * 1000;

// POST — the pipeline service calls this every hour to start the monthly re-scans that are due
export async function POST(request: Request) {
  if (!isFromPipeline(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } });
  await prisma.event.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 90 * DAY_MS) } } });

  const due = await prisma.project.findMany({
    where: { nextRescanAt: { lte: new Date() } },
    orderBy: { nextRescanAt: 'asc' },
    take: PER_CALL,
    include: {
      user: { select: { email: true } },
      analysisRuns: { where: { status: 'completed' }, orderBy: { createdAt: 'desc' }, take: 1, select: { id: true, finalReport: true } },
    },
  });

  let started = 0;
  for (const project of due) {
    try {
      if (await startRescan(project)) started++;
    } catch (error) {
      console.error(`Failed to re-scan project ${project.id}:`, error);
    }
  }
  return NextResponse.json({ started });
}

type DueProject = NonNullable<Awaited<ReturnType<typeof prisma.project.findFirst>>> & {
  user: { email: string };
  analysisRuns: { id: number; finalReport: unknown }[];
};

async function startRescan(project: DueProject): Promise<boolean> {
  const site = validateAndNormalizeUrl(project.baseUrl);
  const previousScan = getPreviousScan(project.analysisRuns[0] ?? null);
  // A login isn't kept, so a scan that needed one can't be repeated
  const possible = site.isValid && !previousScan?.loggedIn;

  const outcome = await prisma.$transaction(async (tx) => {
    // Moving the date claims this re-scan, in case two calls overlap
    const claimed = await tx.project.updateMany({
      where: { id: project.id, nextRescanAt: project.nextRescanAt },
      data: { nextRescanAt: possible ? nextMonth() : null },
    });
    if (claimed.count === 0 || !possible) return null;

    const charged = await tx.user.updateMany({
      where: { id: project.userId, credits: { gte: CREDITS_PER_ANALYSIS } },
      data: { credits: { decrement: CREDITS_PER_ANALYSIS } },
    });
    if (charged.count === 0) {
      await tx.project.update({ where: { id: project.id }, data: { nextRescanAt: null } });
      return 'no-credits' as const;
    }
    return tx.analysisRun.create({
      data: { projectId: project.id, status: 'analyzing', progress: { stage: 'analyzing', startedAt: new Date().toISOString() } },
    });
  });
  if (!outcome) return false;
  if (outcome === 'no-credits') {
    await sendRescansStoppedEmail({ to: project.user.email, websiteUrl: project.baseUrl });
    return false;
  }

  // From here the credit is spent, so every failure must go through failAnalysisRun
  const response = await pipelineFetch('/api/pipeline', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      analysisData: {
        websiteUrl: site.normalizedUrl,
        organizationName: project.orgName || project.name,
        sitePurpose: project.orgPurpose,
        targetAudience: project.targetAudience,
        primaryGoal: project.primaryGoal,
        industry: project.industry,
        options: { maxPages: 10, timeout: 15000, concurrency: 3 }, // as in the wizard
        previousScan,
        analysisRunId: outcome.id,
      },
    }),
  }).catch(() => null);
  if (response?.ok) return true;

  await failAnalysisRun(outcome.id, 'The monthly re-scan could not be started.');
  await prisma.project.updateMany({ where: { id: project.id, nextRescanAt: { not: null } }, data: { nextRescanAt: new Date(Date.now() + DAY_MS) } });
  return false;
}
