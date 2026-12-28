/**
 * Register Form Component - New User Registration Interface
 * 
 * Registration form component for new user account creation.
 * Handles form validation, password requirements, and account
 * creation workflow.
 * 
 * @responsibilities
 * - Renders registration form with name/email/password fields
 * - Validates password strength and requirements
 * - Handles user registration and account creation
 * - Manages registration errors and success states
 * - Provides loading states during registration
 * - Redirects users after successful registration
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

export function RegisterForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

  const { register, isLoading, error } = useAuth();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await register(formData);
  };

  const handleInputChange = (field: keyof typeof formData) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  return (
    <AuthLayout
      title="Create your account"
      intro="No card needed."
      aside={{ title: 'Your first report is on us', text: 'Confirm your email and you get one free credit, enough to analyse a whole site.' }}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            type="text"
            autoComplete="name"
            value={formData.name}
            onChange={handleInputChange('name')}
            required
            disabled={isLoading}
          />
        </div>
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
            autoComplete="new-password"
            value={formData.password}
            onChange={handleInputChange('password')}
            placeholder="At least 8 characters"
            minLength={8}
            required
            disabled={isLoading}
          />
        </div>
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        <Button type="submit" className="min-h-[52px] w-full" disabled={isLoading}>
          {isLoading ? 'Creating account…' : 'Create account'}
        </Button>
        <GoogleButton />
      </form>
      <p className="text-slate-600">
        Already have an account? <Link href="/login" className="text-link">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
