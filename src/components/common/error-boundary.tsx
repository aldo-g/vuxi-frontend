/**
 * Error Boundary Component - Application Crash Protection
 * 
 * React error boundary that catches JavaScript errors anywhere in
 * the component tree and displays fallback UI instead of crashing
 * the entire application.
 * 
 * @responsibilities
 * - Catches and handles React component errors
 * - Displays user-friendly error messages
 * - Provides error recovery mechanisms
 * - Logs errors for debugging and monitoring
 * - Prevents application crashes from propagating
 */

"use client";

import { Component, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { track } from '@/lib/track';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Error caught by boundary:', error, errorInfo);
    track('error', String(error));
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <main className="wrap space-y-6 py-14">
          <h1 className="text-title">Something went wrong</h1>
          <p className="text-lg text-slate-600">Please try refreshing the page.</p>
          {process.env.NODE_ENV === 'development' && this.state.error && (
            <pre className="overflow-auto bg-slate-100 p-4 text-sm text-rose-700">{this.state.error.stack}</pre>
          )}
          <Button onClick={() => window.location.reload()}>Refresh page</Button>
        </main>
      );
    }

    return this.props.children;
  }
}