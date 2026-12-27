import Link from 'next/link';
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
    <section className="mb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          {problems.length === 1 ? 'Fix this first' : `Fix these ${problems.length} things first`}
        </h2>
        <CopyForDeveloper items={located.map(({ source, view, ...item }) => ({ ...item, url: source.url, imageUrl: view?.src }))} />
      </div>
      <ol className="space-y-5">
        {located.map(({ title, problem, fix, rewording, also_on, source, page, view }, i) => (
          <li key={i} className="page-break-avoid bg-white rounded-2xl border border-slate-200/70 shadow-lg overflow-hidden grid md:grid-cols-5">
            <div className="md:col-span-3 p-6 sm:p-8">
              <h3 className="text-xl font-bold text-slate-900 mb-2">{i + 1}. {title}</h3>
              <p className="text-slate-700 leading-relaxed mb-4">{problem}</p>
              <h4 className="text-sm font-semibold text-teal-700 mb-1">How to fix it</h4>
              <p className="text-slate-700 leading-relaxed">{fix}</p>
              {rewording && (
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-slate-50 p-4 text-sm">
                  <dt className="text-slate-500">Now</dt>
                  <dd className="text-slate-700">{rewording.from}</dd>
                  <dt className="text-slate-500">Change to</dt>
                  <dd className="font-semibold text-slate-900">{rewording.to}</dd>
                </dl>
              )}
              <p className="mt-4 text-sm text-slate-500 break-words">
                {source.task !== undefined ? 'Seen when a visitor tried this' : 'Seen on '}
                {source.task === undefined && (page
                  ? <Link href={pageHref(page.id)} className="text-teal-700 hover:underline">{page.title}</Link>
                  : source.url)}
                {also_on.length > 0 && `, and on ${also_on.length} other page${also_on.length === 1 ? '' : 's'}`}
              </p>
            </div>
            {view && (
              <div className="md:col-span-2 self-center">
                <ScreenshotView alt={`Where this was seen: ${title}`} {...view} />
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
