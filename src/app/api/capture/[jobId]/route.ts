import { NextRequest, NextResponse } from 'next/server';
import { canUseCaptureJob } from '@/lib/analysis-runs';
import { pipelineFetch } from '@/lib/pipeline';
import { withImageLinks } from '@/lib/private-images';
import { getUserId } from '@/lib/session';

export async function GET(
  _request: NextRequest,
  { params }: { params: { jobId: string } }
) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const response = await pipelineFetch(`/api/capture/${encodeURIComponent(params.jobId)}`);
    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({ error: errorText }, { status: response.status });
    }
    const result = await response.json();
    const captureJobId = result.captureJobId ?? params.jobId;
    if (!(await canUseCaptureJob(userId, captureJobId))) {
      return NextResponse.json({ error: 'Capture job not found' }, { status: 404 });
    }
    return NextResponse.json(await withImageLinks(result, captureJobId));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to get capture status';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
