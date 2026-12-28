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
  const color = change > 0 ? 'text-teal-700' : change < 0 ? 'text-rose-700' : 'text-slate-600';
  return (
    <tr className="border-b">
      <th scope="row" className="py-3 text-left font-normal">{label}</th>
      <td className="py-3 text-right text-slate-600">{before}</td>
      <td className="py-3 text-right font-semibold">{after}</td>
      <td className={`py-3 text-right font-semibold ${color}`}>{change > 0 ? `+${change}` : change}</td>
    </tr>
  );
}

export function ScoreComparison({ previous, current }: ScoreComparisonProps) {
  const sections = Object.keys(current.sections).filter((key) => key in previous.sections);
  return (
    <div className="max-w-[760px]">
      <p className="mb-6 text-[17px] text-slate-600">
        Compared with the <Link href={`/report/${previous.id}`} className="text-teal-700 underline hover:text-slate-900">report from <FormattedDate dateString={previous.createdAt} /></Link>. Section scores are averages across the pages analysed, out of 10.
      </p>
      <table className="w-full tabular-nums">
        <thead>
          <tr className="border-b border-slate-900 text-slate-600">
            <th scope="col" className="pb-3 text-left font-medium">Area</th>
            <th scope="col" className="pb-3 text-right font-medium">Before</th>
            <th scope="col" className="pb-3 text-right font-medium">Now</th>
            <th scope="col" className="pb-3 text-right font-medium">Change</th>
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
    </div>
  );
}
