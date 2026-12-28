'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { track } from '@/lib/track';

export function Tracker() {
  const pathname = usePathname();

  useEffect(() => track('page_view'), [pathname]);

  useEffect(() => {
    const onError = (event: ErrorEvent) => track('error', event.message);
    const onRejection = (event: PromiseRejectionEvent) => track('error', String(event.reason));
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  return null;
}
