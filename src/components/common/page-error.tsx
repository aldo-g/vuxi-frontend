import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/layout/header";

/** Shown in place of a page that could not load. */
export function PageError({ error }: { error?: Error | null }) {
  return (
    <>
      <Header />
      <main className="wrap space-y-6 py-14">
        <h1 className="text-title">We couldn&apos;t open this page</h1>
        <p role="alert" className="max-w-[640px] text-lg text-slate-600">{error?.message ?? 'Something went wrong. Please try again.'}</p>
        <Button asChild><Link href="/">Go to the home page</Link></Button>
      </main>
    </>
  );
}
