"use client";

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { AnalysisWizard } from '@/features/analysis';
import { PENDING_URL_KEY } from '@/lib/constants';

function CreateAnalysisContent() {
  const searchParams = useSearchParams();
  const [pendingUrl, setPendingUrl] = useState<string>();
  const urlParam = searchParams.get('url');
  const projectIdParam = searchParams.get('projectId');
  const projectId = projectIdParam ? parseInt(projectIdParam, 10) : undefined;

  // The address typed on the home page before signing in
  useEffect(() => {
    const saved = localStorage.getItem(PENDING_URL_KEY);
    localStorage.removeItem(PENDING_URL_KEY);
    if (saved) setPendingUrl(saved);
  }, []);

  return <AnalysisWizard initialUrl={urlParam ?? pendingUrl} projectId={projectId} rescan={searchParams.has('rescan')} />;
}

export default function CreateAnalysisPage() {
  return (
    <MainLayout link={{ href: '/dashboard', label: 'All projects' }}>
      <Suspense fallback={null}>
        <CreateAnalysisContent />
      </Suspense>
    </MainLayout>
  );
}
