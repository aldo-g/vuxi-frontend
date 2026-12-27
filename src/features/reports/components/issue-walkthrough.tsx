'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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
    <section aria-label="Problems on this page" className="print-hide mb-10 bg-white rounded-2xl border border-slate-200/70 shadow-lg overflow-hidden grid lg:grid-cols-3">
      <div className="lg:col-span-2 relative">
        <ScreenshotView src={imageSrc} alt="Screenshot of the page" width={width} height={height} box={box} top={top} />
        {top === null && (
          <p className="absolute bottom-3 left-3 rounded-lg bg-slate-900/85 text-white text-xs font-medium px-3 py-1.5">
            This is about the page as a whole
          </p>
        )}
      </div>

      <div className="flex flex-col p-6 sm:p-8">
        <div aria-live="polite" className="flex-1">
          <p className="text-sm font-medium text-slate-500 mb-2">Problem {index + 1} of {steps.length}</p>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">{title}</h2>
          <p className="text-slate-700 leading-relaxed mb-5">{problem}</p>
          <h3 className="text-sm font-semibold text-teal-700 mb-1">How to fix it</h3>
          <p className="text-slate-700 leading-relaxed">{fix}</p>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            type="button"
            onClick={() => setIndex(index - 1)}
            disabled={index === 0}
            className="inline-flex items-center gap-1 px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <button
            type="button"
            onClick={() => setIndex(index + 1)}
            disabled={index === steps.length - 1}
            className="inline-flex flex-1 items-center justify-center gap-1 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium disabled:opacity-40 transition-colors"
          >
            Next problem <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
