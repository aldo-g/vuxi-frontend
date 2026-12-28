"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { PurposeStepProps } from '../../../types';
import { CaptureStatus } from '../capture-status';
import { StepHeading } from '../step-heading';


const INDUSTRIES = [
  'Technology / SaaS',
  'E-commerce / Retail',
  'Professional Services',
  'Healthcare',
  'Finance / Fintech',
  'Education',
  'Non-profit',
  'Real Estate',
  'Hospitality / Travel',
  'Media / Publishing',
  'Manufacturing / Industrial',
  'Creative / Agency',
  'Other',
];

const OTHER_SENTINEL = '__other__';

export function PurposeStep({
  targetAudience,
  primaryGoal,
  industry,
  onTargetAudienceChange,
  onPrimaryGoalChange,
  onIndustryChange,
  onNext,
  onBack,
  captureJob,
  captureStarted,
}: PurposeStepProps) {
  const isOther = industry === OTHER_SENTINEL || (industry !== '' && !INDUSTRIES.includes(industry));
  const [selectValue, setSelectValue] = useState(isOther ? OTHER_SENTINEL : industry);

  const handleSelectChange = (value: string) => {
    setSelectValue(value);
    if (value !== OTHER_SENTINEL) {
      onIndustryChange(value);
    } else {
      onIndustryChange('');
    }
  };

  const handleOtherInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onIndustryChange(e.target.value);
  };

  const primaryGoalFilled = primaryGoal.trim() && primaryGoal !== '_other_';
  const isValid = primaryGoalFilled && targetAudience.trim() && industry.trim();

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (isValid) onNext(); }} className="space-y-8">
      <StepHeading title="What is the site for?">We judge the site against what it is meant to do.</StepHeading>
      <CaptureStatus captureJob={captureJob} captureStarted={captureStarted} />

      <div className="max-w-[640px] space-y-6">
        <div>
          <Label htmlFor="industry" className="mb-2 block">Industry</Label>
          <Select value={selectValue} onValueChange={handleSelectChange}>
            <SelectTrigger id="industry" className="h-[52px] text-[17px]">
              <SelectValue placeholder="Choose an industry" />
            </SelectTrigger>
            <SelectContent>
              {INDUSTRIES.map((ind) => (
                <SelectItem key={ind} value={ind === 'Other' ? OTHER_SENTINEL : ind}>{ind}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectValue === OTHER_SENTINEL && (
            <Input
              aria-label="Your industry"
              placeholder="Your industry"
              className="mt-3"
              value={industry}
              onChange={handleOtherInputChange}
              autoFocus
            />
          )}
        </div>

        <div>
          <Label htmlFor="primary-goal" className="mb-2 block">What should visitors do on the site?</Label>
          <Textarea
            id="primary-goal"
            placeholder="For example: buy pottery, or book a workshop"
            value={primaryGoal}
            onChange={(e) => onPrimaryGoalChange(e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="target-audience" className="mb-2 block">Who is it for?</Label>
          <Input
            id="target-audience"
            type="text"
            placeholder="For example: people looking for a gift"
            value={targetAudience}
            onChange={(e) => onTargetAudienceChange(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={onBack} variant="outline">Back</Button>
        <Button type="submit" disabled={!isValid}>Continue</Button>
      </div>
    </form>
  );
}
