"use client";

import React, { useEffect, useCallback, useState } from 'react';
import { WIZARD_STEPS } from '@/lib/constants';
import { useWizardState, getDeletedPages, saveDeletedPages } from '../../hooks/use-wizard-state';
import { UrlInputStep, OrganizationStep, PurposeStep, ProcessingStep } from './steps';
import { ScreenshotReview } from './screenshot-review';
import { AnalysisComplete } from './analysis-complete';
import { StepHeading } from './step-heading';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { isPrivateImage } from '@/lib/report-utils';
import type { Screenshot } from '@/types';
import type { SiteLogin } from '../../types';

interface AnalysisWizardProps {
  onCancel?: () => void;
  initialUrl?: string;
  projectId?: number;
  /** Take fresh screenshots of a site scanned before, without asking */
  rescan?: boolean;
}

interface SavedScreenshotData {
  project: { id: number; baseUrl: string; orgName: string | null; orgPurpose: string | null; targetAudience: string | null; primaryGoal: string | null; industry: string | null };
  screenshots: Screenshot[];
  captureJobId: string | null;
}

const projectDetails = ({ project }: SavedScreenshotData) => ({
  websiteUrl: project.baseUrl,
  organizationName: project.orgName ?? '',
  sitePurpose: project.orgPurpose ?? '',
  targetAudience: project.targetAudience ?? '',
  primaryGoal: project.primaryGoal ?? '',
  industry: project.industry ?? '',
});

function AnalysisProgressStep({ analysisJob, captureJobId, error }: { analysisJob: any; captureJobId: string; error: string | null }) {
  const handleViewReport = async () => {
    const res = await fetch(`/api/analysis/save?captureJobId=${encodeURIComponent(captureJobId)}`);
    if (res.ok) {
      const { analysisRunId } = await res.json();
      window.location.href = `/report/${analysisRunId}`;
    } else {
      window.location.href = '/dashboard';
    }
  };
  const isCompleted = analysisJob?.status === 'completed';
  const problem = error ?? (analysisJob?.status === 'failed' ? analysisJob.progress?.message ?? 'Analysis failed.' : null);

  if (problem) {
    return (
      <div className="space-y-8">
        <StepHeading title="We couldn't finish the analysis" />
        <p role="alert" className="max-w-[640px] text-lg text-rose-700">{problem}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <StepHeading title={isCompleted ? 'Your report is ready' : 'Writing your report'}>
        {analysisJob?.progress?.message ?? 'Starting the analysis…'}
      </StepHeading>
      <Progress value={analysisJob?.progress?.percentage ?? 0} aria-label="Analysis progress" />
      {isCompleted
        ? <Button onClick={handleViewReport}>Open report</Button>
        : <p className="text-slate-600">We&apos;ll email you when it&apos;s ready.</p>}
    </div>
  );
}

export function AnalysisWizard({ onCancel, initialUrl, projectId, rescan }: AnalysisWizardProps) {
  const {
    currentStep,
    analysisData,
    captureJob,
    analysisJob,
    isLoading,
    error,
    captureStarted,
    isAnalyzing,
    updateAnalysisData,
    startCapture,
    startAnalysis,
    startCapturePolling,
    pollCaptureJobStatus,
    pollAnalysisJobStatus,
    nextStep,
    previousStep,
    goToStep,
    resetWizard,
  } = useWizardState(projectId);

  const [login, setLogin] = useState<SiteLogin | null>(null);
  const [savedData, setSavedData] = useState<SavedScreenshotData | null>(null);
  // null = not decided yet, 'saved' = use existing, 'fresh' = recapture
  const [screenshotChoice, setScreenshotChoice] = useState<'saved' | 'fresh' | null>(null);
  // show choice card only when projectId is present AND no draft was restored
  const [showChoiceCard, setShowChoiceCard] = useState(() => {
    if (!projectId) return false;
    // If a draft exists at step 5+ for this same project, skip the choice card
    try {
      const raw = typeof window !== 'undefined' ? sessionStorage.getItem('vuxi_wizard_draft') : null;
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft.currentStep >= 5 && draft.projectId === projectId) return false;
      }
    } catch {}
    return true;
  });

  // Pre-fill URL if provided
  useEffect(() => {
    if (initialUrl) {
      updateAnalysisData({ websiteUrl: initialUrl });
    }
  }, [initialUrl]);

  // Fetch saved screenshots when projectId is provided
  useEffect(() => {
    if (!projectId) return;
    fetch(`/api/projects/${projectId}/screenshots`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data && data.screenshots?.length > 0) {
          setSavedData(data);
          if (rescan) handleRecapture(data);
        } else {
          // No saved screenshots — skip choice card and go straight to wizard
          setShowChoiceCard(false);
        }
      })
      .catch(() => { setShowChoiceCard(false); });
  }, [projectId]);

  // When user chooses to use saved screenshots, load them and jump to review step
  const handleUseSaved = useCallback(() => {
    if (!savedData) return;
    setScreenshotChoice('saved');
    // Use the real captureJobId from the DB so screenshot URLs resolve correctly.
    // Fall back to a synthetic ID only if no real job ID exists.
    const captureJobId = savedData.captureJobId ?? `saved-${crypto.randomUUID()}`;
    // Filter out pages the user has previously deleted for this website
    const deletedUrls = new Set(getDeletedPages(savedData.project.baseUrl));
    const screenshots = deletedUrls.size > 0
      ? savedData.screenshots.filter((s) => !deletedUrls.has(s.url))
      : savedData.screenshots;
    updateAnalysisData({ ...projectDetails(savedData), captureJobId, screenshots });
    goToStep(5);
  }, [savedData, updateAnalysisData, goToStep]);

  const handleRecapture = useCallback((data: SavedScreenshotData) => {
    updateAnalysisData(projectDetails(data));
    // The last scan was logged in, so this one probably should be too
    if (data.screenshots.some((s) => isPrivateImage(s.data?.storageUrl ?? ''))) setLogin({ loginUrl: '', username: '', password: '' });
    setScreenshotChoice('fresh');
  }, [updateAnalysisData]);

  // Start capture polling once capture is initiated
  useEffect(() => {
    if (captureStarted && captureJob && captureJob.status !== 'completed' && captureJob.status !== 'failed') {
      startCapturePolling();
    }
  }, [captureStarted, captureJob?.status]);

  // Poll analysis job while analyzing
  useEffect(() => {
    if (!isAnalyzing || !analysisJob?.id) return;
    const interval = setInterval(pollAnalysisJobStatus, 3000);
    return () => clearInterval(interval);
  }, [isAnalyzing, analysisJob?.id]);

  const handleUrlNext = useCallback(async () => {
    const success = await startCapture(analysisData.websiteUrl, login);
    if (!success) return;
    setLogin((current) => current && { ...current, password: '' });
    nextStep();
  }, [analysisData.websiteUrl, login, startCapture, nextStep]);

  const handleProcessingNext = useCallback(() => {
    if (captureJob?.status === 'completed') nextStep();
  }, [captureJob?.status, nextStep]);

  const handleManualUpload = useCallback((screenshots: Screenshot[], captureJobId: string) => {
    updateAnalysisData({ screenshots, captureJobId, failedPages: [] });
    goToStep(5);
  }, [updateAnalysisData, goToStep]);

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <UrlInputStep
            websiteUrl={analysisData.websiteUrl}
            onUrlChange={(url) => updateAnalysisData({ websiteUrl: url })}
            login={login}
            onLoginChange={setLogin}
            onNext={handleUrlNext}
            onBack={onCancel ?? (() => {})}
            isLoading={isLoading}
            error={error}
          />
        );
      case 2:
        return (
          <OrganizationStep
            organizationName={analysisData.organizationName}
            onOrgChange={(name) => updateAnalysisData({ organizationName: name })}
            onNext={nextStep}
            onBack={previousStep}
            captureJob={captureJob}
            captureStarted={captureStarted}
          />
        );
      case 3:
        return (
          <PurposeStep
            targetAudience={analysisData.targetAudience}
            primaryGoal={analysisData.primaryGoal}
            industry={analysisData.industry}
            onTargetAudienceChange={(audience) => updateAnalysisData({ targetAudience: audience })}
            onPrimaryGoalChange={(goal) => updateAnalysisData({ primaryGoal: goal })}
            onIndustryChange={(industry) => updateAnalysisData({ industry })}
            onNext={nextStep}
            onBack={previousStep}
            captureJob={captureJob}
            captureStarted={captureStarted}
          />
        );
      case 4:
        return (
          <ProcessingStep
            captureJob={captureJob}
            websiteUrl={analysisData.websiteUrl}
            screenshots={analysisData.screenshots ?? []}
            onNext={handleProcessingNext}
            onBack={previousStep}
            onRetryLogin={() => goToStep(1)}
            error={error}
            onManualUpload={handleManualUpload}
          />
        );
      case 5: {
        const updateAnalysisDataWithDeleteTracking = (updates: Parameters<typeof updateAnalysisData>[0]) => {
          if (updates.screenshots && analysisData.websiteUrl) {
            const currentUrls = new Set((analysisData.screenshots ?? []).map((s) => s.url));
            const nextUrls = new Set(updates.screenshots.map((s) => s.url));
            const removed = Array.from(currentUrls).filter((u) => !nextUrls.has(u));
            if (removed.length > 0) {
              const existing = getDeletedPages(analysisData.websiteUrl);
              const merged = Array.from(new Set(existing.concat(removed)));
              saveDeletedPages(analysisData.websiteUrl, merged);
            }
          }
          updateAnalysisData(updates);
        };
        return (
          <ScreenshotReview
            screenshots={analysisData.screenshots ?? []}
            failedPages={analysisData.failedPages ?? []}
            captureJobId={analysisData.captureJobId ?? ''}
            organizationName={analysisData.organizationName}
            primaryGoal={analysisData.primaryGoal}
            onStartAnalysis={startAnalysis}
            onBack={previousStep}
            isAnalyzing={isAnalyzing}
            updateAnalysisData={updateAnalysisDataWithDeleteTracking}
            error={error}
          />
        );
      }
      case 6:
        return (
          <AnalysisProgressStep
            analysisJob={analysisJob}
            captureJobId={analysisData.captureJobId ?? ''}
            error={error}
          />
        );
      case 7:
        return <AnalysisComplete onRestart={resetWizard} />;
      default:
        return null;
    }
  };

  // Show choice card if projectId is present and user hasn't decided yet
  if (showChoiceCard && screenshotChoice === null) {
    const count = savedData?.screenshots.length;
    return (
      <div className="max-w-[760px] space-y-8">
        <StepHeading title="Scan again">
          {savedData
            ? `We still have ${count} screenshot${count === 1 ? '' : 's'} from the last scan.`
            : 'Checking for saved screenshots…'}
        </StepHeading>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: 'Take fresh screenshots', hint: 'Best if the site has changed.', onClick: () => savedData && handleRecapture(savedData) },
            { label: 'Use the saved ones', hint: 'Skips the capture and goes straight to checking them.', onClick: handleUseSaved },
          ].map(({ label, hint, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              disabled={!savedData}
              className="border p-6 text-left hover:border-slate-900 disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="block text-lg font-semibold">{label}</span>
              <span className="mt-1 block text-slate-600">{hint}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // The last step only shows when a finished report could not be opened
  const steps = WIZARD_STEPS.slice(0, 6);

  return (
    <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
      <p className="text-slate-600 lg:hidden">
        Step {Math.min(currentStep, steps.length)} of {steps.length}: {steps[Math.min(currentStep, steps.length) - 1].title}
      </p>
      <ol className="hidden self-start border-t lg:block">
        {steps.map(({ title }, i) => {
          const step = i + 1;
          const color = step < currentStep ? 'text-teal-700' : step === currentStep ? 'font-semibold' : 'text-slate-600';
          return (
            <li key={title} aria-current={step === currentStep ? 'step' : undefined} className={`flex min-h-[47px] items-center border-b last:border-b-0 ${color}`}>
              <span className="w-[30px]">{step}</span>
              <span className="flex-1">{title}</span>
              {step < currentStep && <span>Done</span>}
            </li>
          );
        })}
      </ol>
      <div className="min-w-0">{renderStep()}</div>
    </div>
  );
}
