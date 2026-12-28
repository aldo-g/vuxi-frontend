import { NextResponse } from 'next/server';
import { recordEvent } from '@/lib/events';
import { clientIp, rateLimit } from '@/lib/rate-limit';

const NAMES = ['page_view', 'error'];

export async function POST(request: Request) {
  const { name, path, detail } = (await request.json().catch(() => null)) ?? {};
  if (!NAMES.includes(name) || typeof path !== 'string' || !['string', 'undefined'].includes(typeof detail)) {
    return NextResponse.json({ error: 'Invalid event' }, { status: 400 });
  }
  const limited = await rateLimit(`events:${clientIp(request)}`, 300, 60);
  if (limited) return limited;
  await recordEvent(name, { path, detail });
  return new NextResponse(null, { status: 204 });
}
