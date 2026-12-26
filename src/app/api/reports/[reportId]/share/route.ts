import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/database';
import { getUserId } from '@/lib/session';

type Params = { params: { reportId: string } };

async function setShareToken(params: Params['params'], shareToken: string | null) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const { count } = await prisma.analysisRun.updateMany({
    where: { id: parseInt(params.reportId, 10) || 0, status: 'completed', project: { userId } },
    data: { shareToken },
  });
  if (count === 0) {
    return NextResponse.json({ error: 'Report not found' }, { status: 404 });
  }
  return NextResponse.json({ shareToken });
}

// Creates a link that lets anyone view the report
export async function POST(_request: NextRequest, { params }: Params) {
  return setShareToken(params, randomBytes(24).toString('base64url'));
}

// Turns the link off
export async function DELETE(_request: NextRequest, { params }: Params) {
  return setShareToken(params, null);
}
