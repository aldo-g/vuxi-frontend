'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function VerifyEmailBanner({ email }: { email: string }) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleResend = async () => {
    setSending(true);
    try {
      const res = await fetch('/api/auth/verify-email', { method: 'POST' });
      setMessage(res.ok ? 'Sent. Please check your inbox.' : (await res.json()).error);
    } catch {
      setMessage('Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
      <p>
        <strong>Confirm your email to get your free credit.</strong> We sent a link to {email}.
        {message && <span role="status" className="block mt-1">{message}</span>}
      </p>
      <Button size="sm" variant="outline" onClick={handleResend} disabled={sending}>Send it again</Button>
    </div>
  );
}
