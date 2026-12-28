import { NextResponse } from 'next/server';
import { CREDITS_PER_ANALYSIS } from '@/lib/analysis-runs';
import prisma from '@/lib/database';
import { recordEvent } from '@/lib/events';
import { pipelineFetch } from '@/lib/pipeline';
import { rateLimit } from '@/lib/rate-limit';
import { getUserId } from '@/lib/session';
import { validateAndNormalizeUrl } from '@/lib/validations';

export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { baseUrl, options, login } = body;

    if (!baseUrl) {
      return NextResponse.json({ error: 'baseUrl is required' }, { status: 400 });
    }

    const validation = validateAndNormalizeUrl(baseUrl);
    if (!validation.isValid) {
      return NextResponse.json({ error: validation.error || 'Invalid URL' }, { status: 400 });
    }

    let loginUrl: string | undefined;
    if (login) {
      const filledIn = [login.loginUrl, login.username, login.password].every((value) => typeof value === 'string' && value && value.length <= 500);
      if (!filledIn) {
        return NextResponse.json({ error: 'Please fill in the login page, username and password' }, { status: 400 });
      }
      const page = validateAndNormalizeUrl(login.loginUrl);
      if (!page.isValid) {
        return NextResponse.json({ error: `Login page: ${page.error}` }, { status: 400 });
      }
      if (!page.normalizedUrl.toLowerCase().startsWith('https://')) {
        return NextResponse.json({ error: 'The login page address must start with https://, so the password is sent safely' }, { status: 400 });
      }
      loginUrl = page.normalizedUrl;
    }

    // Captures are free, but only for people who could go on to analyze them
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { credits: true } });
    if (!user || user.credits < CREDITS_PER_ANALYSIS) {
      return NextResponse.json({ error: 'You need a credit to scan a website.' }, { status: 402 });
    }
    const limited = await rateLimit(`capture:${userId}`, 5, 60);
    if (limited) return limited;

    const response = await pipelineFetch('/api/capture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseUrl: validation.normalizedUrl,
        options,
        ...(login && { login: { loginUrl, username: login.username, password: login.password } }),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({ error: errorText }, { status: response.status });
    }

    const result = await response.json();
    await recordEvent('capture_started');
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to start capture';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get('jobId');

  if (!jobId) {
    return NextResponse.json({ error: 'jobId is required' }, { status: 400 });
  }

  try {
    const response = await pipelineFetch(`/api/capture/${encodeURIComponent(jobId)}`);
    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({ error: errorText }, { status: response.status });
    }
    const result = await response.json();
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to get capture status';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
