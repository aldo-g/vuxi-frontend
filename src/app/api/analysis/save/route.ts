import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/database';
import { failAnalysisRun } from '@/lib/analysis-runs';
import { sendReportReadyEmail } from '@/lib/email';
import { isFromPipeline } from '@/lib/pipeline';
import { getUserId } from '@/lib/session';

type PipelinePage = { url: string; filename: string; storageUrl: string | null };

// GET — the browser looks up the saved report for a capture job
export async function GET(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const captureJobId = request.nextUrl.searchParams.get('captureJobId');
  if (!captureJobId) {
    return NextResponse.json({ error: 'Missing captureJobId' }, { status: 400 });
  }
  const run = await prisma.analysisRun.findFirst({
    where: { captureJobId, status: 'completed', project: { userId } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, status: true },
  });
  if (!run) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json({ analysisRunId: run.id, status: run.status });
}

// POST — the pipeline service reports how a run ended
export async function POST(request: NextRequest) {
  if (!isFromPipeline(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { analysisRunId, status, reportData, overallScore, error, captureJobId, pages } = await request.json();
    if (typeof analysisRunId !== 'number') {
      return NextResponse.json({ error: 'Missing analysisRunId' }, { status: 400 });
    }

    if (status === 'failed') {
      await failAnalysisRun(analysisRunId, error || 'Analysis failed');
      return NextResponse.json({ success: true, analysisRunId });
    }
    if (!reportData) {
      return NextResponse.json({ error: 'Missing reportData' }, { status: 400 });
    }

    const count = await prisma.$transaction(async (tx) => {
      const { count } = await tx.analysisRun.updateMany({
        where: { id: analysisRunId, status: { not: 'completed' } },
        data: {
          status: 'completed',
          finalReport: reportData,
          overallScore: overallScore ?? null,
          ...(pages && { captureJobId }),
          progress: {
            stage: 'completed',
            percentage: 100,
            message: 'Analysis completed successfully',
          },
        },
      });
      if (count === 0 || !pages) return count;

      // Sent for re-scans, whose pages were not saved before the analysis
      const byUrl = new Map<string, PipelinePage[]>();
      for (const page of pages as PipelinePage[]) {
        if (page.storageUrl) byUrl.set(page.url, [...(byUrl.get(page.url) ?? []), page]);
      }
      for (const [url, shots] of Array.from(byUrl)) {
        await tx.analyzedPage.create({
          data: {
            runId: analysisRunId,
            url,
            pageAim: `Analysis of ${url}`,
            screenshots: { create: shots.map(({ filename, storageUrl }) => ({ url, filename, storageUrl: storageUrl!, viewport: 'desktop' })) },
          },
        });
      }
      return count;
    });

    // count is 0 when the pipeline retries a save that worked: don't email twice
    if (count === 1) {
      try {
        const run = await prisma.analysisRun.findUniqueOrThrow({
          where: { id: analysisRunId },
          select: { projectId: true, project: { select: { baseUrl: true, user: { select: { email: true } } } } },
        });
        const previous = await prisma.analysisRun.findFirst({
          where: { projectId: run.projectId, id: { lt: analysisRunId }, status: 'completed' },
          orderBy: { id: 'desc' },
          select: { overallScore: true },
        });
        await sendReportReadyEmail({
          to: run.project.user.email,
          reportId: analysisRunId,
          websiteUrl: run.project.baseUrl,
          score: overallScore,
          previousScore: previous?.overallScore,
        });
      } catch (err) {
        console.error('Failed to send report-ready email:', err);
      }
    }

    return NextResponse.json({ success: true, analysisRunId });
  } catch (error) {
    console.error('Failed to save analysis report:', error);
    return NextResponse.json({ error: 'Failed to save report' }, { status: 500 });
  }
}
