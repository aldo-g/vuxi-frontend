import Link from 'next/link';
import { Section } from '@/components/common/section';
import { CopyForDeveloper } from './copy-for-developer';
import type { Walkthrough } from './issue-walkthrough';
import { ScreenshotView } from './screenshot-view';
import type { VisitorTask } from './visitor-tasks';

export interface TopProblem {
  title: string;
  problem: string;
  fix: string;
  /** Where it was seen: a step of a page's walkthrough, or a visitor task */
  source: { url: string; step?: number; task?: number };
  also_on: string[];
  rewording: { from: string; to: string } | null;
}

interface TopProblemsProps {
  problems: TopProblem[];
  pages: Array<{ id: string; url: string; title: string; walkthrough?: Walkthrough }>;
  tasks: VisitorTask[];
  pageHref: (pageId: string) => string;
}

export function TopProblems({ problems, pages, tasks, pageHref }: TopProblemsProps) {
  const located = problems.map((problem) => {
    const page = pages.find(({ url }) => url === problem.source.url);
    const { step, task } = problem.source;
    const walkthrough = step !== undefined ? page?.walkthrough : undefined;
    const seenAt = walkthrough?.steps[step!];
    const visit = task !== undefined ? tasks[task] : undefined;
    const lastStep = visit?.steps[visit.steps.length - 1];
    // No picture for a problem with the page as a whole or on a phone: the desktop screenshot wouldn't show it
    const view = walkthrough?.imageUrl && seenAt && seenAt.top !== null
      ? { src: walkthrough.imageUrl, width: walkthrough.width, height: walkthrough.height, box: seenAt.box, top: seenAt.top }
      : visit && lastStep?.imageUrl
        ? { src: lastStep.imageUrl, width: visit.width, height: visit.height, box: null, top: 0 }
        : null;
    return { ...problem, page, view };
  });

  return (
    <Section>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-section">
          {problems.length === 1 ? 'Fix this first' : `Fix these ${problems.length} things first`}
        </h2>
        <CopyForDeveloper items={located.map(({ source, view, ...item }) => ({ ...item, url: source.url, imageUrl: view?.src }))} />
      </div>
      <ol>
        {located.map(({ title, problem, fix, rewording, also_on, source, page, view }, i) => (
          <li key={i} className={`page-break-avoid grid items-start gap-8 border-t py-10 lg:grid-cols-2 lg:gap-12 ${i === 0 ? 'border-slate-900' : ''}`}>
            {view && <ScreenshotView alt={`Where this was seen: ${title}`} {...view} />}
            <div className={`min-w-0 space-y-4 ${view ? '' : 'lg:col-span-2 lg:max-w-[720px]'}`}>
              <h3 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.02em]">{i + 1}. {title}</h3>
              <p className="text-[17px] text-slate-600">{problem}</p>
              <p className="text-[17px] text-slate-600"><strong className="font-semibold text-slate-900">How to fix it.</strong> {fix}</p>
              {rewording && (
                <dl className="grid grid-cols-[96px_minmax(0,1fr)] border-t">
                  <dt className="border-b py-3 text-slate-600">Now</dt>
                  <dd className="border-b py-3 text-slate-600">“{rewording.from}”</dd>
                  <dt className="py-3 font-semibold text-teal-700">Change to</dt>
                  <dd className="py-3 font-semibold">“{rewording.to}”</dd>
                </dl>
              )}
              <p className="break-words text-[15px] text-slate-600">
                {source.task !== undefined ? 'Seen when a visitor tried this' : 'Seen on '}
                {source.task === undefined && (page
                  ? <Link href={pageHref(page.id)} className="text-teal-700 underline hover:text-slate-900">{page.title}</Link>
                  : source.url)}
                {also_on.length > 0 && `, and on ${also_on.length} other page${also_on.length === 1 ? '' : 's'}`}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
