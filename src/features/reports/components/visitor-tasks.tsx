"use client";

import { useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, XCircle } from 'lucide-react';
import { ScreenshotView, type Box } from './screenshot-view';

export interface VisitorTask {
  goal: string;
  success: string;
  outcome: 'done' | 'stuck';
  /** How the same task went in the previous report */
  previousOutcome?: 'done' | 'stuck';
  summary: string;
  fix: string;
  width: number;
  height: number;
  steps: Array<{ url: string; thought: string; action: string; imageUrl?: string; box: Box | null }>;
}

const OUTCOMES = {
  done: { label: 'Managed it', Icon: CheckCircle2, color: 'text-teal-700' },
  stuck: { label: 'Got stuck', Icon: XCircle, color: 'text-rose-600' },
};

function Outcome({ task }: { task: VisitorTask }) {
  const { label, Icon, color } = OUTCOMES[task.outcome];
  const changed = task.previousOutcome && task.previousOutcome !== task.outcome;
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${color}`}>
      <Icon className="w-4 h-4 flex-shrink-0" />
      {label}{changed && (task.outcome === 'done' ? ' (got stuck last time)' : ' (managed it last time)')}
    </span>
  );
}

export function VisitorTasks({ tasks, loggedIn }: { tasks: VisitorTask[]; loggedIn?: boolean }) {
  const [taskIndex, setTaskIndex] = useState(() => Math.max(0, tasks.findIndex((task) => task.outcome === 'stuck')));
  const [stepIndex, setStepIndex] = useState(0);
  const task = tasks[taskIndex];
  const step = task.steps[stepIndex];
  const isLast = stepIndex === task.steps.length - 1;

  return (
    <section className="mb-10">
      <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Can visitors do what they came for?</h2>
      <p className="text-slate-600 mt-1 mb-5">
        We {loggedIn ? 'logged an AI visitor in to' : 'sent an AI visitor to'} your live site to find out. It can look and click, but it never sends forms or buys anything.
      </p>

      <div className="grid sm:grid-cols-3 gap-3 mb-4">
        {tasks.map((item, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === taskIndex}
            onClick={() => { setTaskIndex(i); setStepIndex(0); }}
            className={`text-left rounded-xl border-2 bg-white p-4 transition-colors ${i === taskIndex ? 'border-slate-800' : 'border-slate-200 hover:border-slate-400'}`}
          >
            <span className="block font-semibold text-slate-900 mb-1">{item.goal}</span>
            <Outcome task={item} />
          </button>
        ))}
      </div>

      <div className="print-hide bg-white rounded-2xl border border-slate-200/70 shadow-lg overflow-hidden grid lg:grid-cols-3">
        <div className="lg:col-span-2">
          {step.imageUrl ? (
            <ScreenshotView src={step.imageUrl} alt={`What the visitor saw at step ${stepIndex + 1}`} width={task.width} height={task.height} box={step.box} zoom={false} />
          ) : (
            <p className="p-8 text-sm text-slate-500">The picture of this step was not saved.</p>
          )}
        </div>
        <div className="flex flex-col p-6 sm:p-8">
          <div aria-live="polite" className="flex-1">
            <p className="text-sm font-medium text-slate-500 mb-2">Step {stepIndex + 1} of {task.steps.length}</p>
            <h3 className="text-xl font-bold text-slate-900 mb-3 break-words">{step.action}</h3>
            <p className="text-slate-700 leading-relaxed">“{step.thought}”</p>
            <p className="text-xs text-slate-500 font-mono mt-3 break-all">{step.url}</p>
            {isLast && (
              <div className="mt-5 pt-5 border-t border-slate-100">
                <p className="text-slate-700 leading-relaxed">{task.summary}</p>
                {task.fix && (
                  <>
                    <h4 className="text-sm font-semibold text-teal-700 mt-4 mb-1">What would help</h4>
                    <p className="text-slate-700 leading-relaxed">{task.fix}</p>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={() => setStepIndex(stepIndex - 1)}
              disabled={stepIndex === 0}
              className="inline-flex items-center gap-1 px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
            <button
              type="button"
              onClick={() => setStepIndex(stepIndex + 1)}
              disabled={isLast}
              className="inline-flex flex-1 items-center justify-center gap-1 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium disabled:opacity-40 transition-colors"
            >
              Next step <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <ul className="print-only">
        {tasks.map((item, i) => (
          <li key={i} className="mb-3">{item.goal}: {item.summary}{item.fix && ` What would help: ${item.fix}`}</li>
        ))}
      </ul>
    </section>
  );
}
