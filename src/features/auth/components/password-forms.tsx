'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { Logo } from '@/components/common/logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MIN_PASSWORD_LENGTH } from '@/lib/validations';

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
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-gray-100 to-slate-200 py-12 px-4">
      <div className="max-w-md mx-auto">
        <Link href="/" className="flex justify-center mb-8"><Logo className="h-16" /></Link>
        <Card className="bg-white shadow-2xl rounded-xl border-slate-200/80">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-slate-800">{title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {state === 'done' ? (
              <p role="status" className="text-slate-600">{done}</p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-1.5">
                  <Label htmlFor={field.id}>{label}</Label>
                  <Input {...field} required value={value} onChange={(e) => setValue(e.target.value)} />
                </div>
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <Button type="submit" className="w-full btn-atmo text-white" disabled={state === 'sending'}>
                  {state === 'sending' && <Loader2 size={20} className="mr-2 animate-spin" />}
                  {button}
                </Button>
              </form>
            )}
            <Link href="/login" className="inline-block min-h-[44px] leading-[44px] text-sm font-medium text-teal-600 hover:underline">
              Go to sign in
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function ForgotPasswordForm() {
  return (
    <OneFieldForm
      title="Reset your password"
      field={{ id: 'email', label: 'Email Address', type: 'email', autoComplete: 'email', placeholder: 'your@email.com' }}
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
