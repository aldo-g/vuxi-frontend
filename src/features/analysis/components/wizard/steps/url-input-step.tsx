"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Globe, Loader2, ArrowRight, AlertCircle } from 'lucide-react';
import type { SiteLogin, UrlStepProps } from '../../../types';

const LOGIN_FIELDS: Array<{ key: keyof SiteLogin; label: string; type: string; placeholder?: string }> = [
  { key: 'loginUrl', label: 'Login page address', type: 'text', placeholder: 'https://example.com/login' },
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
  return (
    <Card className="border-slate-200 bg-white shadow-lg">
      <CardHeader className="text-center pb-6">
        <div className="w-16 h-16 bg-white border-2 border-slate-900 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Globe className="w-8 h-8 text-slate-900" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">Enter Website URL</CardTitle>
        <p className="text-slate-600 mt-2">
          Which website would you like to analyze? We&apos;ll start capturing data while you provide additional details.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="website-url" className="text-sm font-medium">
            Website URL
          </Label>
          <Input
            id="website-url"
            type="url"
            placeholder="example.com or https://example.com"
            value={websiteUrl}
            onChange={(e) => onUrlChange(e.target.value)}
            className="text-lg py-3"
          />
          <p className="text-xs text-slate-500">
            Enter a website URL (with or without https://)
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 p-4 space-y-4">
          <div className="flex items-center gap-3">
            <Checkbox
              id="needs-login"
              checked={!!login}
              onCheckedChange={(checked) => onLoginChange(checked === true ? { loginUrl: '', username: '', password: '' } : null)}
            />
            <Label htmlFor="needs-login" className="text-sm font-medium cursor-pointer">I want to scan pages behind a login</Label>
          </div>
          {login && (
            <>
              <p className="text-sm text-slate-600">
                <strong>Use a test account</strong> without real customer data: screenshots of its pages are sent to our AI.
                We don&apos;t save the password, and we block anything that would change the account.
              </p>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2 text-amber-800">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p className="text-sm">
                  <strong>Turn off two-step login (MFA) on the test account first, or the scan won&apos;t work.</strong> That includes codes by
                  text, email or app, and passkeys. The account also needs its own password: we can&apos;t use &quot;Sign in with Google&quot; or
                  similar. Leave these protections on for your real accounts.
                </p>
              </div>
              {LOGIN_FIELDS.map(({ key, label, type, placeholder }) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={`login-${key}`} className="text-sm font-medium">{label}</Label>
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
            </>
          )}
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        <Button 
          onClick={onNext}
          disabled={!websiteUrl || isLoading || (!!login && !(login.loginUrl && login.username && login.password))}
          className="w-full btn-atmo text-white py-3"
          size="lg"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Starting Analysis...
            </>
          ) : (
            <>
              Analyse this URL
              <ArrowRight className="w-5 h-5 ml-2" />
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}