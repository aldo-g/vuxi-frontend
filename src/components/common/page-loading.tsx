import { Brackets } from "./brackets";


/** Fills the page while its data loads. */
export function PageLoading({ message = "Loading…" }: { message?: string }) {
  return (
    <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-6">
      <div aria-hidden className="relative h-16 w-16 animate-pulse-size motion-reduce:animate-pulse">
        <Brackets className="border-teal-600" size={22} thickness={5} />
      </div>
      <p className="text-lg text-slate-600">{message}</p>
    </div>
  );
}
