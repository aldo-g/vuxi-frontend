"use client";

import React, { Suspense } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AnalysisWizard } from '@/features/analysis';
import { useSearchParams } from 'next/navigation';

function CreateAnalysisContent() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get('url') ?? undefined;
  const projectIdParam = searchParams.get('projectId');
  const projectId = projectIdParam ? parseInt(projectIdParam, 10) : undefined;

  return <AnalysisWizard initialUrl={initialUrl} projectId={projectId} rescan={searchParams.has('rescan')} />;
}

export default function CreateAnalysisPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header with back link */}
        <div className="mb-8">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-slate-600 hover:text-teal-700 transition-colors duration-200 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Dashboard
          </Link>
        </div>

        {/* Page Title */}
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-4 tracking-tight">
            Create New Analysis
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Let&apos;s analyze your website&apos;s UX and generate comprehensive insights
          </p>
        </div>

        {/* Wizard Component */}
        <Suspense fallback={null}>
          <CreateAnalysisContent />
        </Suspense>
      </div>
    </div>
  );
}
