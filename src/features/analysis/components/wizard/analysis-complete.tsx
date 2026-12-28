"use client";

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { StepHeading } from './step-heading';

interface AnalysisCompleteProps {
  onRestart: () => void;
}

export function AnalysisComplete({ onRestart }: AnalysisCompleteProps) {
  return (
    <div className="space-y-8">
      <StepHeading title="Your report is ready">You can open it from your projects.</StepHeading>
      <div className="flex flex-wrap gap-3">
        <Button asChild><Link href="/dashboard">See your projects</Link></Button>
        <Button onClick={onRestart} variant="outline">Start another analysis</Button>
      </div>
    </div>
  );
}
