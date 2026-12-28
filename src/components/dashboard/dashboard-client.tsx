"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { MoreHorizontal, X } from 'lucide-react';
import { FormattedDate, ReportIssue } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { NoCreditsDialog } from './no-credits-dialog';
import { PostReportSurveyModal } from './post-report-survey-modal';
import { VerifyEmailBanner } from './verify-email-banner';
import { useCurrentUser } from '@/hooks/use-current-user';

interface AnalysisRun {
  id: number;
  status: string;
  overallScore?: number | null;
  createdAt: string | Date;
}

interface Project {
  id: number;
  name: string;
  baseUrl: string;
  orgName?: string | null;
  createdAt: string | Date;
  nextRescanAt?: string | Date | null;
  analysisRuns?: AnalysisRun[];
}

interface DashboardClientProps {
  projects?: Project[];
}

const COLUMNS = [
  { label: 'Project', width: '26%' },
  { label: 'Score', width: '9%' },
  { label: 'Trend', width: '12%' },
  { label: 'Last report', width: '13%' },
  { label: 'Scan again', width: '15%' },
];

function getStatusText(status?: string): string {
  if (!status) return 'No report yet';
  if (status === 'completed') return 'Completed';
  return status === 'failed' || status === 'error' ? 'Failed' : 'In progress';
}

/** Scores of the finished reports, oldest first, on a fixed 0 to 10 scale. */
function ScoreTrend({ runs }: { runs: AnalysisRun[] }) {
  const scores = runs.flatMap((run) => (run.status === 'completed' && run.overallScore != null ? [run.overallScore] : [])).reverse();
  if (scores.length < 2) return null;
  const points = scores.map((score, i) => ({ x: 2 + (i / (scores.length - 1)) * 90, y: 38 - score * 3.4 }));
  const last = points[points.length - 1];
  return (
    <svg role="img" aria-label={`Scores so far: ${scores.join(', ')}`} viewBox="0 0 100 40" width="100" height="40">
      <polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} fill="none" strokeWidth="2.5" className="stroke-teal-700" />
      <rect x={last.x - 4} y={last.y - 4} width="8" height="8" className="fill-slate-900" />
    </svg>
  );
}

function RunRow({ run, onDelete }: { run: AnalysisRun; onDelete: (id: number) => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(run.id);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  return (
    <li className="flex flex-wrap items-center gap-x-6 border-t first:border-t-0">
      <span className="w-32"><FormattedDate dateString={run.createdAt} /></span>
      <span className="w-14 font-semibold">{run.overallScore != null && `${run.overallScore}/10`}</span>
      <span className="flex-1 text-slate-600">{getStatusText(run.status)}</span>
      {run.status === 'completed' && <Link href={`/report/${run.id}`} className="text-link">Open report</Link>}
      {confirming ? (
        <>
          <button type="button" onClick={handleDelete} disabled={deleting} className="text-link text-rose-700">{deleting ? 'Deleting…' : 'Yes, delete'}</button>
          <button type="button" onClick={() => setConfirming(false)} className="text-link text-slate-600">Cancel</button>
        </>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className="text-link text-slate-600">Delete</button>
      )}
    </li>
  );
}

function ProjectRows({ project, onDeleted, hasCredits, onNoCredits }: {
  project: Project;
  onDeleted: (id: number) => void;
  hasCredits: boolean;
  onNoCredits: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [runs, setRuns] = useState<AnalysisRun[]>(project.analysisRuns ?? []);
  const [nextRescanAt, setNextRescanAt] = useState(project.nextRescanAt ?? null);
  const [rescanSaving, setRescanSaving] = useState(false);
  const [error, setError] = useState('');

  const latest = runs.find((run) => run.status === 'completed');

  const handleRescanChange = async (monthlyRescan: boolean) => {
    setRescanSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthlyRescan }),
      });
      const data = await res.json();
      if (res.ok) setNextRescanAt(data.nextRescanAt);
      else setError(data.error);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setRescanSaving(false);
    }
  };

  const handleRunDelete = async (runId: number) => {
    const res = await fetch(`/api/reports/${runId}`, { method: 'DELETE' });
    if (res.ok) setRuns((prev) => prev.filter((run) => run.id !== runId));
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, { method: 'DELETE' });
      if (res.ok) onDeleted(project.id);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  const cell = `py-[22px] pr-4 align-middle ${expanded ? '' : 'border-b'}`;

  return (
    <>
      <tr>
        <th scope="row" className={`${cell} text-left font-normal`}>
          <span className="block text-[19px] font-semibold">{project.orgName || project.name}</span>
          <span className="block break-all text-[15px] text-slate-600">{project.baseUrl.replace(/^https?:\/\/|\/$/g, '')}</span>
        </th>
        <td className={cell}>
          {latest?.overallScore != null
            ? <span className="font-display text-[28px] font-semibold tracking-[-0.02em]">{latest.overallScore}</span>
            : <span className="text-slate-600">Not yet</span>}
        </td>
        <td className={cell}><ScoreTrend runs={runs} /></td>
        <td className={cell}>
          {latest ? <FormattedDate dateString={latest.createdAt} /> : getStatusText(runs[0]?.status)}
        </td>
        <td className={`${cell} text-[15px]`}>
          {latest ? (
            <>
              <label className="flex min-h-[44px] items-center gap-2.5" title="Uses 1 credit each month">
                <Checkbox checked={!!nextRescanAt} onCheckedChange={(checked) => handleRescanChange(checked === true)} disabled={rescanSaving} />
                Every month
              </label>
              {nextRescanAt && <span className="block text-sm text-slate-600">Next: <FormattedDate dateString={nextRescanAt} /></span>}
              {error && <span role="alert" className="block text-sm text-rose-700">{error}</span>}
            </>
          ) : <span className="text-slate-600">After the first report</span>}
        </td>
        <td className={`${cell} pr-0`}>
          <div className="flex items-center justify-end gap-5 whitespace-nowrap">
            {confirming ? (
              <>
                <span>Delete project?</span>
                <button type="button" onClick={handleDelete} disabled={deleting} className="text-link text-rose-700">{deleting ? 'Deleting…' : 'Yes, delete'}</button>
                <button type="button" onClick={() => setConfirming(false)} className="text-link text-slate-600">Cancel</button>
              </>
            ) : (
              <>
                {hasCredits
                  ? <Link href={`/create-analysis?url=${encodeURIComponent(project.baseUrl)}&projectId=${project.id}`} className="text-link text-slate-900">Scan again</Link>
                  : <button type="button" onClick={onNoCredits} className="text-link text-slate-900">Scan again</button>}
                {latest && <Link href={`/report/${latest.id}`} className="text-link">Open report</Link>}
                <DropdownMenu>
                  <DropdownMenuTrigger aria-label={`More for ${project.orgName || project.name}`} className="flex h-11 w-8 items-center justify-center text-slate-600 hover:text-slate-900">
                    <MoreHorizontal className="h-5 w-5" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {runs.length > 0 && (
                      <DropdownMenuItem onSelect={() => setExpanded(!expanded)}>
                        {expanded ? 'Hide all reports' : `Show all reports (${runs.length})`}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onSelect={() => setConfirming(true)} className="text-rose-700">Delete project</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
          </div>
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={COLUMNS.length + 1} className="border-b pb-6">
            <ul className="bg-slate-100 px-6 py-2">
              {runs.map((run) => <RunRow key={run.id} run={run} onDelete={handleRunDelete} />)}
              {runs.length === 0 && <li className="py-3 text-slate-600">No reports left.</li>}
            </ul>
          </td>
        </tr>
      )}
    </>
  );
}

export function DashboardClient({ projects: initialProjects = [] }: DashboardClientProps) {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [surveyDone, setSurveyDone] = useState(false);
  const [surveyThanks, setSurveyThanks] = useState(false);
  const [surveyDismissed, setSurveyDismissed] = useState(false);
  const [noCreditsOpen, setNoCreditsOpen] = useState(false);
  const [newCredits, setNewCredits] = useState<number | null>(null);
  const { user, loading: userLoading } = useCurrentUser();

  const credits = newCredits ?? user?.credits ?? 0;
  const surveyDue = !!user && !user.surveyCompletedAt && !surveyDone
    && projects.some((project) => project.analysisRuns?.some((run) => run.status === 'completed'));

  // Ask after the first finished report
  React.useEffect(() => {
    if (surveyDue && !surveyDismissed) setSurveyOpen(true);
  }, [surveyDue, surveyDismissed]);

  // Nothing is known about credits until the user has loaded, so let the click through
  const hasCredits = credits > 0 || userLoading;
  const newAnalysis = hasCredits
    ? <Button asChild><Link href="/create-analysis">New analysis</Link></Button>
    : <Button onClick={() => setNoCreditsOpen(true)}>New analysis</Button>;

  return (
    <div className="space-y-12">
      {surveyThanks && (
        <div role="status" className="flex items-center justify-between gap-4 bg-slate-900 px-7 py-4 font-semibold text-white">
          Thanks for the feedback. We&apos;ve added 1 credit.
          <button type="button" onClick={() => setSurveyThanks(false)} aria-label="Close" className="flex h-11 w-11 items-center justify-center">
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title">{projects.length > 0 ? 'Your projects' : 'Get started'}</h1>
        {newAnalysis}
      </div>

      {user && !user.emailVerified && user.credits === 0 && projects.length === 0 && <VerifyEmailBanner email={user.email} />}

      {projects.length > 0 ? (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[1000px] border-separate border-spacing-0 tabular-nums">
            <thead>
              <tr className="text-left text-[15px] text-slate-600">
                {COLUMNS.map(({ label, width }) => (
                  <th key={label} scope="col" style={{ width }} className="border-b border-slate-900 pb-3 pr-4 font-medium">{label}</th>
                ))}
                <th scope="col" className="border-b border-slate-900 pb-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <ProjectRows
                  key={project.id}
                  project={project}
                  onDeleted={(id) => setProjects((prev) => prev.filter((p) => p.id !== id))}
                  hasCredits={hasCredits}
                  onNoCredits={() => setNoCreditsOpen(true)}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="max-w-[520px] text-lg text-slate-600">
          You have no projects yet. Give us a website address and we&apos;ll show you what to fix first.
        </p>
      )}

      {surveyDue && (
        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-100 px-7 py-6">
          <p className="text-[17px]">Tell us how your first report went and get a free credit.</p>
          <button type="button" onClick={() => setSurveyOpen(true)} className="text-link">Answer the survey</button>
        </div>
      )}

      <NoCreditsDialog open={noCreditsOpen} onClose={() => setNoCreditsOpen(false)} onRedeemed={setNewCredits} />
      <PostReportSurveyModal
        open={surveyOpen}
        onClose={() => { setSurveyOpen(false); setSurveyDismissed(true); }}
        onCompleted={(newTotal) => {
          setSurveyOpen(false);
          setSurveyDone(true);
          setSurveyThanks(true);
          setNewCredits(newTotal);
        }}
      />
      <ReportIssue context="Dashboard" />
    </div>
  );
}
