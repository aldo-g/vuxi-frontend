import { NextResponse } from 'next/server';
import { canUseCaptureJob } from '@/lib/analysis-runs';
import { pipelineFetch } from '@/lib/pipeline';
import { getUserId } from '@/lib/session';
import { validateAndNormalizeUrl } from '@/lib/validations';

export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const { url, jobId } = await request.json();

    if (!url || !jobId) {
      return NextResponse.json({ error: 'url and jobId are required' }, { status: 400 });
    }

    if (!(await canUseCaptureJob(userId, jobId))) {
      return NextResponse.json({ error: 'Capture job not found' }, { status: 404 });
    }

    const validation = validateAndNormalizeUrl(url);
    if (!validation.isValid) {
      return NextResponse.json({ error: validation.error || 'Invalid URL' }, { status: 400 });
    }

    const response = await pipelineFetch('/api/capture/single', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, jobId }),
    });

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json({ error }, { status: response.status });
    }

    const result = await response.json();
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to refresh page';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
