import Link from 'next/link';
import { FormattedDate } from '@/components/common';
import { formatSectionName } from '@/lib/report-utils';

export interface ScoreSnapshot {
  overall: number | null;
  sections: Record<string, number>;
}

export interface ScoreComparisonProps {
  previous: ScoreSnapshot & { id: number; createdAt: string };
  current: ScoreSnapshot;
}

function Row({ label, before, after }: { label: string; before: number; after: number }) {
  const change = Math.round((after - before) * 10) / 10;
  const color = change > 0 ? 'text-teal-700' : change < 0 ? 'text-rose-600' : 'text-slate-500';
  return (
    <tr className="border-t border-slate-100">
      <th scope="row" className="py-2.5 text-left font-medium text-slate-700">{label}</th>
      <td className="py-2.5 text-right text-slate-500">{before}</td>
      <td className="py-2.5 text-right text-slate-900 font-semibold">{after}</td>
      <td className={`py-2.5 text-right font-semibold ${color}`}>{change > 0 ? `+${change}` : change}</td>
    </tr>
  );
}

export function ScoreComparison({ previous, current }: ScoreComparisonProps) {
  const sections = Object.keys(current.sections).filter((key) => key in previous.sections);
  return (
    <section className="bg-white rounded-2xl border border-slate-200/70 shadow-lg p-6 sm:p-8 mb-10">
      <h2 className="text-xl font-semibold text-slate-900">Changes since your last analysis</h2>
      <p className="text-sm text-slate-500 mt-1 mb-4">
        Compared with the <Link href={`/report/${previous.id}`} className="text-teal-700 hover:underline">report from <FormattedDate dateString={previous.createdAt} /></Link>. Section scores are averages across the pages analyzed, out of 10.
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-slate-500">
            <th scope="col" className="pb-2 text-left font-medium">Area</th>
            <th scope="col" className="pb-2 text-right font-medium">Before</th>
            <th scope="col" className="pb-2 text-right font-medium">Now</th>
            <th scope="col" className="pb-2 text-right font-medium">Change</th>
          </tr>
        </thead>
        <tbody>
          {previous.overall != null && current.overall != null && (
            <Row label="Overall" before={previous.overall} after={current.overall} />
          )}
          {sections.map((key) => (
            <Row key={key} label={formatSectionName(key)} before={previous.sections[key]} after={current.sections[key]} />
          ))}
        </tbody>
      </table>
    </section>
  );
}
