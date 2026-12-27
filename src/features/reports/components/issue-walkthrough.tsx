'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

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
    box: { x: number; y: number; w: number; h: number } | null;
    /** Where to scroll to; null when the problem is about the whole page */
    top: number | null;
  }>;
}

const ASPECT = 16 / 10;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

export function IssueWalkthrough({ walkthrough, imageSrc }: { walkthrough: Walkthrough; imageSrc: string }) {
  const [index, setIndex] = useState(0);
  const { width, height, steps } = walkthrough;
  const { title, problem, fix, box, top } = steps[index];

  // The part of the screenshot to show: the box with room around it, or the full width
  const viewWidth = box ? clamp(Math.max(box.w * 1.5, box.h * 1.5 * ASPECT), width * 0.5, width) : width;
  const viewHeight = viewWidth / ASPECT;
  const left = box ? clamp(box.x + box.w / 2 - viewWidth / 2, 0, width - viewWidth) : 0;
  const centered = box ? box.y + box.h / 2 - viewHeight / 2 : top ?? 0;
  const viewTop = clamp(box && box.h > viewHeight ? box.y - 20 : centered, 0, height - viewHeight);
  const scale = width / viewWidth;
  const percent = (value: number, of: number) => `${(value / of) * 100}%`;

  return (
    <section aria-label="Problems on this page" className="print-hide mb-10 bg-white rounded-2xl border border-slate-200/70 shadow-lg overflow-hidden grid lg:grid-cols-3">
      <div className="lg:col-span-2 relative overflow-hidden bg-slate-100" style={{ aspectRatio: ASPECT }}>
        <div
          className="absolute inset-x-0 top-0 origin-top-left transition-transform duration-700 ease-in-out motion-reduce:transition-none"
          style={{
            aspectRatio: `${width} / ${height}`,
            transform: `scale(${scale}) translate(-${percent(left, width)}, -${percent(viewTop, height)})`,
          }}
        >
          <img src={imageSrc} alt="Screenshot of the page" className="block w-full h-full" />
          {box && (
            <div
              className="absolute rounded-sm"
              style={{
                left: percent(box.x, width),
                top: percent(box.y, height),
                width: percent(box.w, width),
                height: percent(box.h, height),
                outline: `${3 / scale}px solid #e11d48`,
                outlineOffset: `${3 / scale}px`,
                boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.35)',
              }}
            />
          )}
        </div>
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
