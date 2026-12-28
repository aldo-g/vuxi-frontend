"use client";

import { useState } from 'react';
import { Section } from '@/components/common/section';
import { Button } from '@/components/ui/button';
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
  done: { label: 'Managed it', color: 'text-teal-700' },
  stuck: { label: 'Got stuck', color: 'text-rose-700' },
};

function Outcome({ task }: { task: VisitorTask }) {
  const { label, color } = OUTCOMES[task.outcome];
  const changed = task.previousOutcome && task.previousOutcome !== task.outcome;
  return (
    <span className={`text-[15px] font-semibold ${color}`}>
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
    <Section muted>
      <h2 className="text-section">Can visitors do what they came for?</h2>
      <p className="mb-10 mt-3 max-w-[640px] text-[17px] text-slate-600">
        We {loggedIn ? 'logged an AI visitor in to' : 'sent an AI visitor to'} your live site to find out. It can look and click, but it never sends forms or buys anything.
      </p>

      <div className="mb-10 grid gap-4 md:grid-cols-3">
        {tasks.map((item, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === taskIndex}
            onClick={() => { setTaskIndex(i); setStepIndex(0); }}
            className={`flex min-h-[96px] flex-col gap-2 bg-white p-5 text-left ${i === taskIndex ? 'outline outline-2 -outline-offset-2 outline-slate-900' : 'border hover:border-slate-900'}`}
          >
            <span className="text-[17px] font-semibold">{item.goal}</span>
            <Outcome task={item} />
          </button>
        ))}
      </div>

      <div className="print-hide grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        {step.imageUrl ? (
          <ScreenshotView src={step.imageUrl} alt={`What the visitor saw at step ${stepIndex + 1}`} width={task.width} height={task.height} box={step.box} zoom={false} />
        ) : (
          <p className="bg-white p-8 text-slate-600">The picture of this step was not saved.</p>
        )}
        <div className="min-w-0 space-y-4">
          <div aria-live="polite" className="space-y-4">
            <p className="text-[15px] text-slate-600">Step {stepIndex + 1} of {task.steps.length}</p>
            <h3 className="break-words font-display text-[28px] font-semibold leading-tight tracking-[-0.02em]">{step.action}</h3>
            <p className="text-lg">“{step.thought}”</p>
            <p className="break-all text-[15px] text-slate-600">{step.url}</p>
            {isLast && <p className="text-[17px] text-slate-600">{task.summary}</p>}
            {isLast && task.fix && (
              <p className="text-[17px] text-slate-600"><strong className="font-semibold text-slate-900">What would help.</strong> {task.fix}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="outline" onClick={() => setStepIndex(stepIndex - 1)} disabled={stepIndex === 0}>Back</Button>
            {!isLast && <Button onClick={() => setStepIndex(stepIndex + 1)}>Next step</Button>}
            {isLast && stepIndex > 0 && <button type="button" onClick={() => setStepIndex(0)} className="text-link">See step 1 again</button>}
          </div>
        </div>
      </div>

      <ul className="print-only">
        {tasks.map((item, i) => (
          <li key={i} className="mb-3">{item.goal}: {item.summary}{item.fix && ` What would help: ${item.fix}`}</li>
        ))}
      </ul>
    </Section>
  );
}
