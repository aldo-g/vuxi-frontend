import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/database';
import { sendVerificationEmail } from '@/lib/email';
import { userFromEmailToken } from '@/lib/email-tokens';
import { rateLimit } from '@/lib/rate-limit';
import { getUserId } from '@/lib/session';

const SIGNUP_CREDITS = 1;

// GET — the link in the email
export async function GET(request: NextRequest) {
  const user = await userFromEmailToken('verify-email', request.nextUrl.searchParams.get('token'));
  if (user) {
    // Only the first time, whatever address the account has later
    await prisma.user.updateMany({
      where: { id: user.id, email: user.email, emailVerified: null },
      data: { emailVerified: new Date(), credits: { increment: SIGNUP_CREDITS } },
    });
  }
  return NextResponse.redirect(new URL('/dashboard', process.env.NEXTAUTH_URL!));
}

// POST — send the email again
export async function POST() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const limited = await rateLimit(`verify-email:${userId}`, 3, 60);
  if (limited) return limited;

  // Accounts from before addresses were confirmed got their credit at signup
  const user = await prisma.user.findFirst({ where: { id: userId, emailVerified: null, projects: { none: {} } } });
  if (!user) {
    return NextResponse.json({ error: 'Your email address does not need confirming.' }, { status: 409 });
  }
  try {
    await sendVerificationEmail(user);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to send verification email:', error);
    return NextResponse.json({ error: 'The email could not be sent. Please try again later.' }, { status: 502 });
  }
}
