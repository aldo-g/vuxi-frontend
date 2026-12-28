"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { OrganizationStepProps } from '../../../types';
import { CaptureStatus } from '../capture-status';
import { StepHeading } from '../step-heading';

export function OrganizationStep({ 
  organizationName, 
  onOrgChange, 
  onNext, 
  onBack, 
  captureJob, 
  captureStarted 
}: OrganizationStepProps) {
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (organizationName.trim()) onNext(); }}
      className="space-y-8"
    >
      <StepHeading title="Whose site is it?">The name goes at the top of your report.</StepHeading>
      <CaptureStatus captureJob={captureJob} captureStarted={captureStarted} />

      <div className="max-w-[640px]">
        <Label htmlFor="org-name" className="mb-2 block">Organisation name</Label>
        <Input id="org-name" type="text" value={organizationName} onChange={(e) => onOrgChange(e.target.value)} />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={onBack} variant="outline">Back</Button>
        <Button type="submit" disabled={!organizationName.trim()}>Continue</Button>
      </div>
    </form>
  );
}
