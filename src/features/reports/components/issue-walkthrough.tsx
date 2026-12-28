'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScreenshotView, type Box } from './screenshot-view';

export interface Walkthrough {
  image: string;
  imageUrl?: string | null;
  width: number;
  height: number;
  steps: Array<{
    title: string;
    problem: string;
    fix: string;
    /** Pixels in the screenshot; null when the problem isn't one element */
    box: Box | null;
    /** Where to scroll to; null when the problem is about the whole page */
    top: number | null;
    /** What the marked element says now, where it is one piece of text */
    text?: string;
    /** The problem in the previous report that this is the same as */
    previousId?: string;
  }>;
}

export function IssueWalkthrough({ walkthrough, imageSrc }: { walkthrough: Walkthrough; imageSrc: string }) {
  const [index, setIndex] = useState(0);
  const { width, height, steps } = walkthrough;
  const { title, problem, fix, box, top } = steps[index];

  return (
    <section aria-label="Problems on this page" className="print-hide space-y-8">
      <div className="flex flex-wrap items-start gap-8 lg:gap-12">
        <div className="relative min-w-0 flex-[999_1_560px]">
          <ScreenshotView src={imageSrc} alt="Screenshot of the page" width={width} height={height} box={box} top={top} />
          {top === null && (
            <p className="absolute bottom-0 left-0 bg-slate-900 px-4 py-2 text-[15px] font-semibold text-white">
              This is about the page as a whole
            </p>
          )}
        </div>
        <div aria-live="polite" className="min-w-0 flex-[1_1_320px] space-y-4">
          <p className="text-slate-600">Problem {index + 1} of {steps.length}</p>
          <h2 className="text-[34px] leading-[1.12]">{title}</h2>
          <p className="text-lg text-slate-600">{problem}</p>
          <h3 className="pt-2 text-lg font-semibold">How to fix it</h3>
          <p className="text-lg text-slate-600">{fix}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => setIndex(index - 1)} disabled={index === 0}>Back</Button>
        <Button onClick={() => setIndex(index + 1)} disabled={index === steps.length - 1}>Next problem</Button>
      </div>
    </section>
  );
}
