import Link from 'next/link';
import { Brackets } from '@/components/common/brackets';
import { Logo } from '@/components/common/logo';

interface AuthLayoutProps {
  title: string;
  intro?: string;
  aside: { title: string; text: string };
  children: React.ReactNode;
}

export function AuthLayout({ title, intro, aside, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <main className="flex flex-col gap-14 px-6 pb-14 pt-8">
        <div className="mx-auto w-full max-w-[440px]">
          <Link href="/" aria-label="Vuxi home" className="inline-block"><Logo className="h-11" /></Link>
        </div>
        <div className="m-auto flex w-full max-w-[440px] flex-col gap-6">
          <div className="space-y-2.5">
            <h1 className="text-[clamp(36px,3.19vw,46px)] leading-[1.08]">{title}</h1>
            {intro && <p className="text-[17px] text-slate-600">{intro}</p>}
          </div>
          {children}
        </div>
      </main>
      <aside className="flex items-center justify-center bg-slate-900 px-6 py-16 text-white sm:px-12">
        <div className="relative max-w-[460px] space-y-4 px-12 py-14">
          <Brackets className="border-teal-400" />
          <h2 className="text-[clamp(30px,3.19vw,46px)] leading-[1.08]">{aside.title}</h2>
          <p className="text-lg text-slate-300">{aside.text}</p>
        </div>
      </aside>
    </div>
  );
}
