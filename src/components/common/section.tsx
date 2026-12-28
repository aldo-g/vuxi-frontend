import { cn } from '@/lib/utils';

/** A full-width band of the page. */
export function Section({ muted, className, children }: { muted?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn(muted && 'bg-slate-100', className)}>
      <div className="wrap py-14 lg:py-[72px]">{children}</div>
    </section>
  );
}
