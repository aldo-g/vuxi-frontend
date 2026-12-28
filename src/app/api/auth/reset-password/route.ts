import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/database';
import { userFromEmailToken } from '@/lib/email-tokens';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { MIN_PASSWORD_LENGTH } from '@/lib/validations';

export async function POST(request: Request) {
  const limited = await rateLimit(`reset:${clientIp(request)}`, 10, 60);
  if (limited) return limited;

  const { token, password } = (await request.json().catch(() => null)) ?? {};
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return NextResponse.json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.` }, { status: 400 });
  }
  try {
    const user = await userFromEmailToken('reset-password', token);
    if (!user) {
      return NextResponse.json({ error: 'This link has expired or was already used. Please request a new one.' }, { status: 400 });
    }
    // passwordHash again, so that of two requests with the same link only one succeeds
    const { count } = await prisma.user.updateMany({
      where: { id: user.id, passwordHash: user.passwordHash },
      data: { passwordHash: await bcrypt.hash(password, 10) },
    });
    if (count === 0) {
      return NextResponse.json({ error: 'This link was already used. Please request a new one.' }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
