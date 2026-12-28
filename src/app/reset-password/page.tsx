import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/features/auth';

// The address holds the token
export const metadata: Metadata = { referrer: 'no-referrer' };

export default function ResetPasswordPage({ searchParams }: { searchParams: { token?: string } }) {
  return <ResetPasswordForm token={String(searchParams.token ?? '')} />;
}
