import * as jose from 'jose';
import prisma from '@/lib/database';

type Purpose = 'verify-email' | 'reset-password';
type TokenUser = { id: number; email: string; passwordHash: string | null };

const EXPIRES: Record<Purpose, string> = { 'verify-email': '7d', 'reset-password': '1h' };

// Never the plain JWT_SECRET: that would make an emailed token work as a login cookie.
// With the password hash in the key, a reset link stops working once the password was changed.
const keyFor = (purpose: Purpose, user: TokenUser) =>
  new TextEncoder().encode(`${purpose}:${process.env.JWT_SECRET}:${purpose === 'reset-password' ? user.passwordHash : ''}`);

export function createEmailToken(purpose: Purpose, user: TokenUser): Promise<string> {
  return new jose.SignJWT({ id: user.id, email: user.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(EXPIRES[purpose])
    .sign(keyFor(purpose, user));
}

/** The user a token was emailed to, or null if it is not valid (any more). */
export async function userFromEmailToken(purpose: Purpose, token: unknown): Promise<TokenUser | null> {
  if (typeof token !== 'string') return null;
  try {
    const { id } = jose.decodeJwt(token); // only to find the key; checked below
    if (typeof id !== 'number') return null;
    const user = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true, passwordHash: true } });
    if (!user) return null;
    const { payload } = await jose.jwtVerify(token, keyFor(purpose, user));
    return payload.email === user.email ? user : null;
  } catch (error) {
    if (error instanceof jose.errors.JOSEError) return null;
    throw error;
  }
}
