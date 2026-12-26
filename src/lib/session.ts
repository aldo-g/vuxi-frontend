import { cookies } from 'next/headers';
import * as jose from 'jose';

/** The logged-in user's ID from the JWT cookie, or null. */
export async function getUserId(): Promise<number | null> {
  const token = cookies().get('token')?.value;
  if (!token) return null;
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jose.jwtVerify(token, secret);
    return typeof payload.userId === 'number' ? payload.userId : null;
  } catch {
    return null;
  }
}
