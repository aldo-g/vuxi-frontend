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
      <h3 className={`mb-4 border-b-2 border-current pb-3 text-lg font-semibold ${color}`}>{heading} ({items.length})</h3>
      {items.length === 0 && <p className="text-slate-600">{empty}</p>}
      <ul className="space-y-4">
        {items.slice(0, limit).map(({ title, where, reason }, i) => (
          <li key={i} className="leading-snug">
            <span className="block text-[17px]">{title}</span>
            <span className="block break-words text-[15px] text-slate-600">{where}{reason && `: ${reason}`}</span>
          </li>
        ))}
      </ul>
      {items.length > limit && <p className="mt-4 text-[15px] text-slate-600">And {items.length - limit} more in the pages below.</p>}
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
    <div>
      <p className="mb-8 text-[17px] text-slate-600">
        We checked the problems from <Link href={`/report/${changes.previousReportId}`} className="text-teal-700 underline hover:text-slate-900">your last report</Link> again.
        {unclear > 0 && ` ${unclear} could not be checked this time.`}
      </p>
      <div className="grid gap-10 md:grid-cols-3">
        <Group heading="Fixed" color="text-teal-700" items={withStatus('fixed')} empty="Nothing yet." />
        <Group heading="Still there" color="text-rose-700" items={withStatus('still_there')} empty="None that we could see." />
        <Group heading="Newly found" color="text-amber-800" items={found} limit={4} empty="Nothing new." />
      </div>
    </div>
  );
}
