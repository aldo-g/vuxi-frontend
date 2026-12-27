import Link from 'next/link';
import type { Walkthrough } from './issue-walkthrough';

export interface ScanChangesData {
  previousReportId: number;
  problems: Array<{ id: string; url: string; title: string; status: 'fixed' | 'still_there' | 'unclear'; reason?: string }>;
}

interface ScanChangesProps {
  changes: ScanChangesData;
  pages: Array<{ url: string; title: string; walkthrough?: Walkthrough }>;
}

type Item = { title: string; where: string; reason?: string };

function Group({ heading, color, items, empty, limit = Infinity }: { heading: string; color: string; items: Item[]; empty: string; limit?: number }) {
  return (
    <div>
      <h3 className={`font-semibold mb-3 ${color}`}>{heading} ({items.length})</h3>
      {items.length === 0 && <p className="text-sm text-slate-500">{empty}</p>}
      <ul className="space-y-3">
        {items.slice(0, limit).map(({ title, where, reason }, i) => (
          <li key={i} className="text-sm">
            <span className="block text-slate-900">{title}</span>
            <span className="block text-slate-500 break-words">{where}{reason && `: ${reason}`}</span>
          </li>
        ))}
      </ul>
      {items.length > limit && <p className="mt-3 text-sm text-slate-500">And {items.length - limit} more in the pages below.</p>}
    </div>
  );
}

export function ScanChanges({ changes, pages }: ScanChangesProps) {
  const where = (url: string) => pages.find((page) => page.url === url)?.title ?? url;
  const withStatus = (status: string) => changes.problems
    .filter((problem) => problem.status === status)
    .map(({ title, url, reason }) => ({ title, where: where(url), reason }));
  const found = pages.flatMap((page) => (page.walkthrough?.steps ?? [])
    .filter((step) => !step.previousId)
    .map((step) => ({ title: step.title, where: page.title })));
  const unclear = withStatus('unclear').length;

  return (
    <section className="bg-white rounded-2xl border border-slate-200/70 shadow-lg p-6 sm:p-8 mb-10">
      <h2 className="text-xl font-semibold text-slate-900">What changed since your last report</h2>
      <p className="text-sm text-slate-500 mt-1 mb-6">
        We checked the problems from <Link href={`/report/${changes.previousReportId}`} className="text-teal-700 hover:underline">your last report</Link> again.
        {unclear > 0 && ` ${unclear} could not be checked this time.`}
      </p>
      <div className="grid md:grid-cols-3 gap-8">
        <Group heading="Fixed" color="text-teal-700" items={withStatus('fixed')} empty="Nothing yet." />
        <Group heading="Still there" color="text-rose-600" items={withStatus('still_there')} empty="None that we could see." />
        <Group heading="Newly found" color="text-amber-700" items={found} limit={4} empty="Nothing new." />
      </div>
    </section>
  );
}
