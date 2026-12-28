import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/database';
import { nextMonth } from '@/lib/analysis-runs';
import { removeCaptureImages } from '@/lib/private-images';
import { getPreviousScan } from '@/lib/report-utils';
import { getUserId } from '@/lib/session';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { projectId: string } }
) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const id = parseInt(params.projectId, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Invalid project ID' }, { status: 400 });
  }

  try {
    const project = await prisma.project.findFirst({ where: { id, userId }, select: { id: true } });
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Collect captureJobIds before deleting DB records
    const runs = await prisma.analysisRun.findMany({
      where: { projectId: id },
      select: { id: true, captureJobId: true },
    });
    const runIds = runs.map(r => r.id);
    const captureJobIds = runs.map(r => r.captureJobId).filter((id): id is string => !!id);

    // Cascade: delete screenshots → analyzed pages → analysis runs → project
    await prisma.$transaction(async (tx) => {
      if (runIds.length > 0) {
        const pages = await tx.analyzedPage.findMany({ where: { runId: { in: runIds } }, select: { id: true } });
        const pageIds = pages.map(p => p.id);
        if (pageIds.length > 0) {
          await tx.screenshot.deleteMany({ where: { analyzedPageId: { in: pageIds } } });
        }
        await tx.analyzedPage.deleteMany({ where: { runId: { in: runIds } } });
        await tx.analysisRun.deleteMany({ where: { projectId: id } });
      }

      await tx.project.delete({ where: { id } });
    });

    // Delete screenshot files from storage after DB records are gone
    await Promise.all(captureJobIds.map(jobId => removeCaptureImages(jobId)))
      .catch((err) => console.error('Failed to delete screenshots:', err));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete project:', error);
    return NextResponse.json({ error: 'Failed to delete project' }, { status: 500 });
  }
}

// PATCH — turn monthly re-scans on or off
export async function PATCH(
  request: NextRequest,
  { params }: { params: { projectId: string } }
) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const id = parseInt(params.projectId, 10);
  const { monthlyRescan } = (await request.json().catch(() => null)) ?? {};
  if (isNaN(id) || typeof monthlyRescan !== 'boolean') {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  try {
    if (monthlyRescan) {
      const lastRun = await prisma.analysisRun.findFirst({
        where: { projectId: id, project: { userId }, status: 'completed' },
        orderBy: { createdAt: 'desc' },
        select: { id: true, finalReport: true },
      });
      if (!lastRun) {
        return NextResponse.json({ error: 'Run a first analysis before turning on re-scans.' }, { status: 409 });
      }
      if (getPreviousScan(lastRun)?.loggedIn) {
        return NextResponse.json({ error: "Sites behind a login can't be re-scanned automatically, because we don't keep the password." }, { status: 409 });
      }
    }
    const nextRescanAt = monthlyRescan ? nextMonth() : null;
    const { count } = await prisma.project.updateMany({ where: { id, userId }, data: { nextRescanAt } });
    if (count === 0) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }
    return NextResponse.json({ nextRescanAt });
  } catch (error) {
    console.error('Failed to update project:', error);
    return NextResponse.json({ error: 'Failed to update project' }, { status: 500 });
  }
}
