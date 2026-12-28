import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/database';
import { removePrivateCapture, withImageLinks } from '@/lib/private-images';
import { PUBLIC_REPORT_IDS } from '@/lib/public-reports';
import { averageSectionScores } from '@/lib/report-utils';
import { getUserId } from '@/lib/session';

export async function DELETE(
  request: NextRequest,
  { params }: { params: { reportId: string } }
) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const id = parseInt(params.reportId, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Invalid report ID' }, { status: 400 });
  }

  try {
    // Verify the report belongs to this user before deleting
    const run = await prisma.analysisRun.findUnique({
      where: { id },
      select: { captureJobId: true, project: { select: { userId: true } } },
    });

    if (!run || run.project.userId !== userId) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    const captureStillUsed = await prisma.$transaction(async (tx) => {
      // Repeat analyses of the same capture show these screenshots too, so hand them over
      const sibling = run.captureJobId && (await tx.analysisRun.findFirst({
        where: { captureJobId: run.captureJobId, id: { not: id }, project: { userId } },
        select: { id: true },
      }));
      if (sibling) {
        await tx.analyzedPage.updateMany({ where: { runId: id }, data: { runId: sibling.id } });
      }

      const pages = await tx.analyzedPage.findMany({ where: { runId: id }, select: { id: true } });
      const pageIds = pages.map(p => p.id);
      if (pageIds.length > 0) {
        await tx.screenshot.deleteMany({ where: { analyzedPageId: { in: pageIds } } });
        await tx.analyzedPage.deleteMany({ where: { runId: id } });
      }
      await tx.analysisRun.delete({ where: { id } });
      return !!sibling;
    });

    // Nothing else would ever delete these once the report is gone
    if (run.captureJobId && !captureStillUsed) {
      await removePrivateCapture(run.captureJobId).catch((err) => console.error('Failed to delete private screenshots:', err));
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete report:', error);
    return NextResponse.json({ error: 'Failed to delete report' }, { status: 500 });
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { reportId: string } }
) {
  const id = parseInt(params.reportId, 10);

  if (isNaN(id)) {
    return NextResponse.json({ error: 'Invalid report ID' }, { status: 400 });
  }

  const shareToken = request.nextUrl.searchParams.get('share');
  const isPublic = PUBLIC_REPORT_IDS.includes(id);
  const userId = await getUserId();

  if (!isPublic && !shareToken && !userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const run = await prisma.analysisRun.findUnique({
      where: { id },
      include: {
        project: true,
        analyzedPages: {
          include: {
            screenshots: true,
          },
        },
      },
    });

    const isOwner = !!run && run.project.userId === userId;
    const isShared = !!run?.shareToken && run.shareToken === shareToken;
    if (!run || !(isPublic || isOwner || isShared)) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    if (!run.finalReport) {
      return NextResponse.json({ error: 'Report not yet available' }, { status: 404 });
    }

    // Build filename -> storageUrl and pageUrl -> storageUrl[] maps for the frontend.
    // Query all AnalyzedPages for this captureJobId across all runs — sync-screenshots
    // may have created pages on a sibling run if a second run was created between
    // capture and sync.
    const runsForJob = await prisma.analysisRun.findMany({
      where: { captureJobId: run.captureJobId },
      select: { id: true },
    });
    const allPagesForJob = await prisma.analyzedPage.findMany({
      where: { runId: { in: runsForJob.map(r => r.id) } },
      include: { screenshots: true },
    });

    const screenshots: Record<string, string> = {};
    const screenshotsByUrl: Record<string, string[]> = {};
    const normalizeUrl = (u: string) => {
      try {
        const parsed = new URL(u);
        parsed.hostname = parsed.hostname.replace(/^www\./, '');
        if (parsed.pathname === '/') parsed.pathname = '';
        return parsed.href.replace(/\/$/, '');
      } catch {
        return u.replace(/\/$/, '');
      }
    };
    for (const page of allPagesForJob) {
      const pageUrl = normalizeUrl(page.url);
      for (const shot of page.screenshots) {
        if (shot.filename && shot.storageUrl) {
          screenshots[shot.filename] = shot.storageUrl;
        }
        if (shot.storageUrl) {
          if (!screenshotsByUrl[pageUrl]) screenshotsByUrl[pageUrl] = [];
          screenshotsByUrl[pageUrl].push(shot.storageUrl);
        }
      }
    }

    const previousRun = isOwner
      ? await prisma.analysisRun.findFirst({
          where: { projectId: run.projectId, status: 'completed', createdAt: { lt: run.createdAt } },
          orderBy: { createdAt: 'desc' },
          select: { id: true, createdAt: true, overallScore: true, finalReport: true },
        })
      : null;

    return NextResponse.json(await withImageLinks({
      isOwner,
      shareToken: isOwner ? run.shareToken : null,
      comparison: previousRun && {
        previous: {
          id: previousRun.id,
          createdAt: previousRun.createdAt,
          overall: previousRun.overallScore,
          sections: averageSectionScores(previousRun.finalReport),
        },
        current: { overall: run.overallScore, sections: averageSectionScores(run.finalReport) },
      },
      // Only the owner sees what earlier reports said
      reportData: isOwner ? run.finalReport : { ...(run.finalReport as object), changes: undefined },
      captureJobId: run.captureJobId,
      screenshots,
      screenshotsByUrl,
      project: {
        id: run.project.id,
        name: run.project.name,
        baseUrl: run.project.baseUrl,
        targetAudience: run.project.targetAudience,
        primaryGoal: run.project.primaryGoal,
        industry: run.project.industry,
      },
    }, run.captureJobId));
  } catch (error) {
    console.error('Failed to fetch report:', error);
    return NextResponse.json({ error: 'Failed to fetch report' }, { status: 500 });
  }
}
