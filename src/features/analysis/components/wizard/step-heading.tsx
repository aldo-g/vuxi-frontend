export function StepHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div>
      <h1 className="break-words text-title">{title}</h1>
      {children && <p className="mt-3 max-w-[640px] text-lg text-slate-600">{children}</p>}
    </div>
  );
}
