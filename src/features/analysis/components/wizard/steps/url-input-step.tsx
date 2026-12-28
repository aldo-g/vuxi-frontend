"use client";

import React from 'react';
import { Brackets } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useCurrentUser } from '@/hooks/use-current-user';
import { StepHeading } from '../step-heading';
import type { SiteLogin, UrlStepProps } from '../../../types';

const LOGIN_FIELDS: Array<{ key: keyof SiteLogin; label: string; type: string; placeholder?: string }> = [
  { key: 'loginUrl', label: 'Login page address', type: 'text', placeholder: 'example.com/login' },
  { key: 'username', label: 'Email or username', type: 'text' },
  { key: 'password', label: 'Password', type: 'password' },
];

export function UrlInputStep({ 
  websiteUrl, 
  onUrlChange, 
  login,
  onLoginChange,
  onNext, 
  isLoading, 
  error 
}: UrlStepProps) {
  const { user } = useCurrentUser();
  const canContinue = !!websiteUrl && !isLoading && (!login || !!(login.loginUrl && login.username && login.password));

  return (
    <form
      noValidate
      onSubmit={(e) => { e.preventDefault(); if (canContinue) onNext(); }}
      className="space-y-8"
    >
      <StepHeading title="Which site should we look at?">
        Yours, a client&apos;s or a competitor&apos;s. Vuxi finds the pages for you.
      </StepHeading>

      <div className="max-w-[640px] space-y-8">
        <div className="relative px-9 py-10">
          <Brackets className="border-teal-600" />
          <Label htmlFor="website-url" className="mb-2 block">Website address</Label>
          <Input
            id="website-url"
            type="url"
            placeholder="example.com"
            value={websiteUrl}
            onChange={(e) => onUrlChange(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-[22px_minmax(0,1fr)] gap-x-3.5">
          <Checkbox
            id="needs-login"
            aria-describedby="needs-login-hint"
            checked={!!login}
            onCheckedChange={(checked) => onLoginChange(checked === true ? { loginUrl: '', username: '', password: '' } : null)}
          />
          <div>
            <Label htmlFor="needs-login" className="cursor-pointer text-[17px]">Some pages are behind a login</Label>
            <p id="needs-login-hint" className="mt-1 text-slate-600">You&apos;ll need a test account with no real customer data and two-step login turned off.</p>
          </div>
        </div>

        {login && (
          <div className="space-y-5 bg-slate-100 p-6">
            <p className="text-slate-600">
              <strong className="font-semibold text-slate-900">Use a test account</strong> without real customer data: screenshots of its pages are sent to our AI.
              We don&apos;t save the password, and we block anything that would change the account.
            </p>
            <p className="text-amber-800">
              <strong className="font-semibold">Turn off two-step login (MFA) on the test account first, or the scan won&apos;t work.</strong> That includes codes by
              text, email or app, and passkeys. The account also needs its own password: we can&apos;t use &quot;Sign in with Google&quot; or
              similar. Leave these protections on for your real accounts.
            </p>
            {LOGIN_FIELDS.map(({ key, label, type, placeholder }) => (
              <div key={key}>
                <Label htmlFor={`login-${key}`} className="mb-2 block">{label}</Label>
                <Input
                  id={`login-${key}`}
                  type={type}
                  placeholder={placeholder}
                  value={login[key]}
                  // Browsers would fill in the user's Vuxi login here
                  autoComplete={type === 'password' ? 'new-password' : 'off'}
                  onChange={(e) => onLoginChange({ ...login, [key]: e.target.value })}
                />
              </div>
            ))}
          </div>
        )}

        {error && <p role="alert" className="text-rose-700">{error}</p>}

        <div className="flex flex-wrap items-center gap-5">
          <Button type="submit" disabled={!canContinue}>{isLoading ? 'Starting…' : 'Continue'}</Button>
          {user && <p className="text-slate-600">Uses 1 credit. You have {user.credits}.</p>}
        </div>
      </div>
    </form>
  );
}
