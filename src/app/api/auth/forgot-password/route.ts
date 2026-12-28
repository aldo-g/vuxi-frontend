import { NextResponse } from 'next/server';
import prisma from '@/lib/database';
import { sendPasswordResetEmail } from '@/lib/email';
import { clientIp, rateLimit } from '@/lib/rate-limit';

export async function POST(request: Request) {
  const { email } = (await request.json().catch(() => null)) ?? {};
  if (typeof email !== 'string' || !email) {
    return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
  }
  const limited =
    (await rateLimit(`forgot:${clientIp(request)}`, 10, 60)) ?? (await rateLimit(`forgot:${email.toLowerCase()}`, 3, 60));
  if (limited) return limited;

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) await sendPasswordResetEmail(user);
  } catch (error) {
    console.error('Failed to send password reset email:', error);
  }
  // The same answer either way, so this can't be used to find out who has an account
  return NextResponse.json({ success: true });
}
