/**
 * Login Form Component - User Authentication Interface
 * 
 * Authentication form component that handles user login with
 * email and password. Provides form validation, error handling,
 * and integration with authentication system.
 * 
 * @responsibilities
 * - Renders login form with email/password fields
 * - Handles form validation and submission
 * - Manages authentication state and errors
 * - Provides loading states during authentication
 * - Redirects users after successful login
 * - Offers navigation to registration
 */

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthLayout } from './auth-layout';
import { GoogleButton } from './google-button';
import { useAuth } from '../hooks/use-auth';

export function LoginForm() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const { login, isLoading, error } = useAuth();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await login(formData);
  };

  const handleInputChange = (field: keyof typeof formData) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  return (
    <AuthLayout
      title="Sign in"
      intro="Pick up where you left off."
      aside={{ title: 'Fixed something since last time?', text: 'Scan again and your report will show what’s sorted, what’s still there and what’s new.' }}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={formData.email}
            onChange={handleInputChange('email')}
            required
            disabled={isLoading}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={formData.password}
            onChange={handleInputChange('password')}
            required
            disabled={isLoading}
          />
        </div>
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        <Button type="submit" className="min-h-[52px] w-full" disabled={isLoading}>
          {isLoading ? 'Signing in…' : 'Sign in'}
        </Button>
        <GoogleButton />
      </form>
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-slate-600">
        <span>New here? <Link href="/create-account" className="text-link">Create an account</Link></span>
        <Link href="/forgot-password" className="text-link">Forgot password?</Link>
      </div>
    </AuthLayout>
  );
}
