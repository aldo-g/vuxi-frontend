'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MIN_PASSWORD_LENGTH } from '@/lib/validations';
import { AuthLayout } from './auth-layout';

interface FormProps {
  title: string;
  field: React.ComponentProps<typeof Input> & { id: string; label: string };
  button: string;
  endpoint: string;
  body: (value: string) => object;
  done: string;
}

function OneFieldForm({ title, field: { label, ...field }, button, endpoint, body, done }: FormProps) {
  const [value, setValue] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState('sending');
    setError('');
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body(value)),
      });
      if (res.ok) return setState('done');
      setError((await res.json()).error);
    } catch {
      setError('Something went wrong. Please try again.');
    }
    setState('idle');
  };

  return (
    <AuthLayout
      title={title}
      aside={{ title: 'Fixed something since last time?', text: 'Scan again and your report will show what’s sorted, what’s still there and what’s new.' }}
    >
      {state === 'done' ? (
        <p role="status" className="text-[17px] text-slate-600">{done}</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor={field.id}>{label}</Label>
            <Input {...field} required value={value} onChange={(e) => setValue(e.target.value)} />
          </div>
          {error && <p role="alert" className="text-rose-700">{error}</p>}
          <Button type="submit" className="min-h-[52px] w-full" disabled={state === 'sending'}>
            {state === 'sending' ? 'Sending…' : button}
          </Button>
        </form>
      )}
      <p><Link href="/login" className="text-link">Go to sign in</Link></p>
    </AuthLayout>
  );
}

export function ForgotPasswordForm() {
  return (
    <OneFieldForm
      title="Reset your password"
      field={{ id: 'email', label: 'Email', type: 'email', autoComplete: 'email' }}
      button="Email me a link"
      endpoint="/api/auth/forgot-password"
      body={(email) => ({ email })}
      done="If that address has an account, we've sent it a link to choose a new password. It works for one hour."
    />
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  return (
    <OneFieldForm
      title="Choose a new password"
      field={{ id: 'password', label: `New password (at least ${MIN_PASSWORD_LENGTH} characters)`, type: 'password', autoComplete: 'new-password', minLength: MIN_PASSWORD_LENGTH }}
      button="Save password"
      endpoint="/api/auth/reset-password"
      body={(password) => ({ token, password })}
      done="Your password was changed. You can sign in with it now."
    />
  );
}
