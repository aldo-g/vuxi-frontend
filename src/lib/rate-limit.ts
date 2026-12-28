import { NextResponse } from 'next/server';
import prisma from '@/lib/database';

/** The visitor's IP address, as set by the hosting platform's proxy. */
export function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
}

/** Counts one use of `key`. Returns the response to send once there were more than `limit` in the time window. */
export async function rateLimit(key: string, limit: number, minutes: number): Promise<NextResponse | null> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + minutes * 60 * 1000);
  try {
    const [{ count }] = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."resetAt" < ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" < ${now} THEN ${resetAt} ELSE "RateLimit"."resetAt" END
      RETURNING "count"`;
    if (count <= limit) return null;
  } catch (error) {
    // Nobody should be locked out because the counter is broken
    console.error('Rate limit check failed:', error);
    return null;
  }
  return NextResponse.json({ error: 'Too many attempts. Please wait a while and try again.' }, { status: 429 });
}
