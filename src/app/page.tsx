"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Brackets } from '@/components/common/brackets';
import { Logo } from '@/components/common/logo';
import { SampleSite } from '@/components/home/sample-site';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { API_ENDPOINTS, PENDING_URL_KEY } from '@/lib/constants';

interface PublicReport {
  id: string;
  name: string;
  overall_score: number;
  website_url: string;
  preview_screenshot: string | null;
}

const EXAMPLE_TASKS = [
  { label: 'Book a workshop', result: 'Managed it', color: 'text-teal-700' },
  { label: 'Buy a mug as a gift', result: 'Got stuck', color: 'text-rose-700' },
  { label: 'Find out what delivery costs', result: 'Got stuck', color: 'text-rose-700' },
];

const EXAMPLE_CHANGES = [
  { label: 'Contact form had no labels', result: 'Fixed', color: 'text-teal-700' },
  { label: 'Main button fades into the page', result: 'Still there', color: 'text-rose-700' },
  { label: 'Products have no prices', result: 'Newly found', color: 'text-amber-800' },
];

const STEPS = [
  { title: 'Enter an address', text: 'Yours, a client’s or a competitor’s.' },
  { title: 'Vuxi captures every page', text: 'Full screenshots of what visitors see. Check them, swap them or add your own.' },
  { title: 'Claude reviews each one', text: 'Layout, clarity and usability, judged against what the site is for.' },
  { title: 'You get the report', text: 'What to fix first, with every finding marked on the page.' },
];

function Results({ title, text, items }: { title: string; text: string; items: typeof EXAMPLE_TASKS }) {
  return (
    <div className="space-y-5">
      <h3 className="font-display text-[clamp(24px,2.36vw,34px)] font-semibold leading-[1.08] tracking-[-0.02em]">{title}</h3>
      <p className="text-lg text-slate-600">{text}</p>
      <ul className="border-t border-slate-900">
        {items.map(({ label, result, color }) => (
          <li key={label} className="flex justify-between gap-4 border-b py-4 text-[17px]">
            <span>{label}</span>
            <span className={`flex-none font-semibold ${color}`}>{result}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [url, setUrl] = useState('');
  const [reports, setReports] = useState<PublicReport[] | null>(null);

  useEffect(() => {
    fetch(API_ENDPOINTS.AUTH.ME)
      .then(res => { if (res.ok) setIsLoggedIn(true); })
      .catch(() => {});
    fetch('/api/reports')
      .then(res => res.ok ? res.json() : [])
      .then(setReports)
      .catch(() => setReports([]));
  }, []);

  const startHref = isLoggedIn ? '/create-analysis' : '/create-account';

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    // Kept for the first analysis: signing up and confirming the email come first
    if (url.trim()) localStorage.setItem(PENDING_URL_KEY, url.trim());
    router.push(startHref);
  };

  const accountLinks = isLoggedIn
    ? [{ href: '/dashboard', label: 'Your projects' }]
    : [{ href: '/login', label: 'Sign in' }, { href: '/create-account', label: 'Sign up' }];

  return (
    <>
      <header className="bg-slate-900 text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-5">
          <Link href="/" aria-label="Vuxi home" className="dark"><Logo className="h-10" /></Link>
          <nav className="flex flex-wrap items-center gap-5">
            {accountLinks.map(({ href, label }, i) => (
              <Link
                key={href}
                href={href}
                className={i === accountLinks.length - 1
                  ? 'inline-flex min-h-[48px] items-center border border-slate-400 px-5 font-semibold hover:bg-white hover:text-slate-900'
                  : 'text-link text-white hover:text-teal-400'}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <section className="bg-slate-900 text-white">
          <div className="wrap grid items-center gap-14 pb-14 pt-14 lg:grid-cols-2 lg:pb-[104px]">
            <div className="flex min-w-0 flex-col gap-7">
              <h1 className="text-hero">Find what’s putting visitors off your site</h1>
              <p className="max-w-[520px] text-xl leading-[1.55] text-slate-300">
                Vuxi visits every page, captures what people actually see, and tells you exactly what to fix first. Powered by Claude.
              </p>
              <form onSubmit={handleSubmit} className="flex flex-wrap gap-3">
                <label htmlFor="site-address" className="sr-only">Your website address</label>
                <Input
                  id="site-address"
                  inputMode="url"
                  placeholder="yourwebsite.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="h-14 w-auto min-w-0 flex-[1_1_220px] border-white text-slate-900"
                />
                <Button type="submit" size="lg" className="bg-teal-400 text-slate-900 hover:bg-white">Analyse my site</Button>
              </form>
              <p className="text-[15px] text-slate-300">Free during the beta. No card needed.</p>
            </div>
            <div className="min-w-0">
              <SampleSite mark={{ x: 46, y: 304, w: 180, h: 50 }} />
              <div className="space-y-2 bg-white p-6">
                <p className="font-display text-[22px] font-semibold leading-tight tracking-[-0.01em] text-slate-900">The main button fades into the page</p>
                <p className="text-slate-600">Fix: fill it with the dark brown from your logo and set the text in white.</p>
              </div>
            </div>
          </div>
        </section>

        <section>
          <div className="wrap space-y-[72px] py-14 lg:py-24">
            <h2 className="max-w-[640px] text-title">A report you can act on this afternoon</h2>
            <div className="grid items-center gap-14 lg:grid-cols-2">
              <SampleSite top={480} mark={{ x: 38, y: 760, w: 724, h: 60 }} />
              <div className="space-y-5">
                <h3 className="font-display text-[clamp(24px,2.36vw,34px)] font-semibold leading-[1.08] tracking-[-0.02em]">The few things to fix first</h3>
                <p className="text-lg text-slate-600">
                  Every report opens with the problems that matter most, each shown where it happens, with the change to make. New wording is written for you.
                </p>
                <dl className="grid grid-cols-[96px_minmax(0,1fr)] border-t">
                  <dt className="border-b py-3 text-slate-600">Now</dt>
                  <dd className="border-b py-3 text-slate-600">“Enquire for price”</dd>
                  <dt className="py-3 font-semibold text-teal-700">Change to</dt>
                  <dd className="py-3 font-semibold">“£28, ready to post”</dd>
                </dl>
                <p className="text-slate-600">One click copies the whole list for your developer.</p>
              </div>
            </div>
            <div className="grid items-start gap-14 lg:grid-cols-2">
              <Results
                title="Whether visitors can do what they came for"
                text="An AI visitor tries real tasks on your live site. It can look and click, but it never sends forms or buys anything."
                items={EXAMPLE_TASKS}
              />
              <Results
                title="What changed since last time"
                text="Scan again after you’ve made changes, or have Vuxi do it every month. You’ll see what’s fixed, what’s still there and what’s new."
                items={EXAMPLE_CHANGES}
              />
            </div>
          </div>
        </section>

        <section className="bg-slate-100">
          <div className="wrap grid gap-12 py-14 lg:grid-cols-2 lg:py-24">
            <h2 className="text-section">From address to report in minutes</h2>
            <ol>
              {STEPS.map(({ title, text }, i) => (
                <li key={title} className={`grid grid-cols-[56px_minmax(0,1fr)] border-t py-5 ${i === 0 ? 'border-slate-900' : ''}`}>
                  <span className="font-display text-2xl font-semibold text-teal-700">{i + 1}</span>
                  <div className="space-y-1.5">
                    <h3 className="text-[19px] font-semibold leading-snug">{title}</h3>
                    <p className="text-slate-600">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {reports?.length !== 0 && (
          <section>
            <div className="wrap space-y-10 py-14 lg:py-24">
              <h2 className="text-title">Read a real one</h2>
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {reports ? reports.map((report) => (
                  <Link key={report.id} href={`/report/${report.id}`} className="group space-y-4">
                    {report.preview_screenshot ? (
                      <img
                        src={report.preview_screenshot}
                        alt={`${report.name} home page`}
                        className="aspect-[3/2] w-full border object-cover object-top"
                      />
                    ) : <div className="aspect-[3/2] border bg-slate-100" />}
                    <span className="flex items-baseline justify-between gap-4">
                      <span className="text-lg font-semibold leading-snug group-hover:underline">{report.name}</span>
                      <span className="flex-none font-display text-[22px] font-semibold">
                        {report.overall_score}<span className="text-[15px] text-slate-600">/10</span>
                      </span>
                    </span>
                  </Link>
                )) : [0, 1, 2].map((i) => <div key={i} className="aspect-[3/2] animate-pulse bg-slate-100 motion-reduce:animate-none" />)}
              </div>
            </div>
          </section>
        )}

        <section className="bg-teal-700 text-white">
          <div className="wrap py-14 lg:py-20">
            <div className="relative flex flex-wrap items-center gap-8 px-8 py-14 sm:px-12">
              <Brackets className="border-white" />
              <div className="flex-[1_1_320px] space-y-4">
                <h2 className="text-[clamp(32px,3.89vw,56px)] leading-[1.08]">Your first report is free</h2>
                <p className="max-w-[520px] text-[19px] leading-[1.55]">
                  Vuxi is in beta. Sign up, confirm your email and you get a credit for your first analysis.
                </p>
              </div>
              <Button asChild size="lg" className="bg-teal-400 text-slate-900 hover:bg-white">
                <Link href={startHref}>Analyse my site</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-900">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 py-8">
          <span className="dark"><Logo className="h-8" /></span>
          <div className="flex flex-wrap gap-6">
            {accountLinks.map(({ href, label }) => (
              <Link key={href} href={href} className="text-link text-white hover:text-teal-400">{label}</Link>
            ))}
          </div>
        </div>
      </footer>
    </>
  );
}
