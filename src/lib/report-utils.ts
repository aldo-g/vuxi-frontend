/**
 * Report Utilities - Data Processing and Display Helpers
 * 
 * Utility functions for processing and displaying report data
 * including score calculations, styling classes, screenshot
 * URL generation, and text formatting.
 * 
 * @responsibilities
 * - Generates score-based styling classes and colors
 * - Calculates progress indicators and status text
 * - Constructs screenshot URLs from job data
 * - Formats section names and page display names
 * - Provides consistent data presentation helpers
 */

import type { Screenshot, CaptureJob } from '@/types';

// Score-related utilities
export const getScoreBoxClasses = (score: number): string => {
  if (score >= 9) return "bg-emerald-100 text-emerald-800 border-emerald-300";
  if (score >= 7) return "bg-green-100 text-green-800 border-green-300";
  if (score >= 6) return "bg-lime-100 text-lime-800 border-lime-300";
  if (score >= 5) return "bg-yellow-100 text-yellow-800 border-yellow-300";
  if (score >= 4) return "bg-orange-100 text-orange-800 border-orange-300";
  if (score >= 2) return "bg-red-100 text-red-700 border-red-300";
  return "bg-red-200 text-red-900 border-red-400";
};

export const getOverallScoreStatusText = (score: number): string => {
  if (score >= 8) return "Excellent";
  if (score >= 6) return "Good";
  return "Needs Improvement";
};

export const getProgressColorClass = (score: number): string => {
  if (score >= 8) return "bg-emerald-500";
  if (score >= 6) return "bg-green-500";
  if (score >= 4) return "bg-amber-500";
  return "bg-red-500";
};

export const getScoreColorTextClass = (score: number): string => {
  if (score >= 8) return "text-emerald-600";
  if (score >= 6) return "text-green-600";
  if (score >= 4) return "text-amber-600";
  return "text-red-600";
};

// Screenshot utilities
export const getScreenshotUrl = (screenshot: Screenshot, jobId: string): string => {
  const screenshotData = screenshot.success ? screenshot.data : null;

  if (!screenshotData) {
    const pipelineUrl = process.env.NEXT_PUBLIC_PIPELINE_URL || 'http://localhost:3001';
    return `${pipelineUrl}/data/job_${jobId}/desktop/placeholder.png`;
  }

  const baseUrl = `${process.env.NEXT_PUBLIC_PIPELINE_URL || 'http://localhost:3001'}/data/job_${jobId}`;

  // Priority 1: Supabase / fully-qualified Storage URL only
  if (
    screenshotData.storageUrl &&
    typeof screenshotData.storageUrl === 'string' &&
    screenshotData.storageUrl.startsWith('http')
  ) {
    return screenshotData.storageUrl;
  }

  // Priority 2: Custom uploaded screenshots (dataUrl)
  if (screenshotData.isCustom) {
    if (screenshotData.dataUrl) {
      return screenshotData.dataUrl;
    }
    return `${baseUrl}/desktop/placeholder.png`;
  }

  // Priority 3: Explicit path/filename fields
  if (screenshotData.path && typeof screenshotData.path === 'string') {
    return `${baseUrl}/${screenshotData.path}`;
  }
  if (screenshotData.filename && typeof screenshotData.filename === 'string') {
    return `${baseUrl}/desktop/${screenshotData.filename}`;
  }

  // Priority 4: storageUrl as a relative path stored by DB (e.g. "desktop/001_foo.png")
  if (screenshotData.storageUrl && typeof screenshotData.storageUrl === 'string') {
    const rel = screenshotData.storageUrl;
    return rel.startsWith('desktop/') ? `${baseUrl}/${rel}` : `${baseUrl}/desktop/${rel}`;
  }

  return `${baseUrl}/desktop/placeholder.png`;
};

/** Screenshots of a scan behind a login: their links expire, so they are no use to someone else. */
export const isPrivateImage = (url: string) => url.includes('/screenshots-private/');

// Text formatting utilities
export const formatSectionName = (key: string): string => {
  return key.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
};

export const getPageDisplayName = (url: string, customName?: string): string => {
  if (customName) return customName;
  
  try {
    const urlObj = new URL(url);
    if (urlObj.pathname === '/') return 'Homepage';
    
    return urlObj.pathname
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/-/g, ' ')
      ?.replace(/\b\w/g, l => l.toUpperCase()) || 'Page';
  } catch {
    return 'Page';
  }
};

// Report data utilities
export const extractPageRoleAnalysis = (content: string | undefined): string | null => {
  if (!content) return null;
  
  const lines = content.split('\n');
  let pageRoleContent: string[] = [];
  let inPageRoleSection = false;
  const pageRoleKeywords = ['PAGE ROLE ANALYSIS', 'PAGE ROLE:', 'ROLE OF THIS PAGE:'];

  lines.forEach((line) => {
    const trimmedLine = line.trim();
    const upperLine = trimmedLine.toUpperCase();
    
    if (pageRoleKeywords.some(keyword => upperLine.startsWith(keyword))) {
      inPageRoleSection = true;
      const contentAfterKeyword = trimmedLine.substring(upperLine.indexOf(':') + 1).trim();
      if (contentAfterKeyword) pageRoleContent.push(contentAfterKeyword);
    } else if (trimmedLine.startsWith('## ') && inPageRoleSection) {
      if (!pageRoleKeywords.some(keyword => upperLine.startsWith(keyword))) {
        inPageRoleSection = false;
      }
    } else if (inPageRoleSection && trimmedLine && !trimmedLine.toUpperCase().includes('EVIDENCE:')) {
      pageRoleContent.push(trimmedLine);
    }
  });
  
  const result = pageRoleContent.join(' ').trim();
  return result || null;
};

/** Mean score per section across a report's pages, to one decimal. */
export const averageSectionScores = (report: unknown): Record<string, number> => {
  const pages = (report as { page_analyses?: Array<{ section_scores?: Record<string, number> }> } | null)?.page_analyses ?? [];
  const scores: Record<string, number[]> = {};
  for (const page of pages) {
    for (const [section, score] of Object.entries(page.section_scores ?? {})) {
      if (typeof score === 'number') (scores[section] ??= []).push(score);
    }
  }
  return Object.fromEntries(
    Object.entries(scores).map(([section, values]) => [
      section,
      Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10,
    ])
  );
};

const MAX_RECHECKED_PER_PAGE = 10;

/** What a new scan needs from the last report to say what was fixed. Null when that report has nothing to check. */
export const getPreviousScan = (run: { id: number; finalReport: unknown } | null) => {
  type Problem = { id?: string; url: string; title: string; problem: string; fix: string; status?: string };
  const report = run?.finalReport as {
    page_analyses?: Array<{ url: string; walkthrough?: { steps: Array<Problem & { previousId?: string }> } }>;
    visitor_tasks?: Array<{ goal: string; success: string; outcome: string }>;
    changes?: { problems: Problem[] };
    logged_in?: boolean;
  } | null | undefined;
  if (!run || !report) return null;

  const steps = (report.page_analyses ?? []).flatMap((page) => (page.walkthrough?.steps ?? []).map((step) => ({ ...step, url: page.url })));
  const covered = new Set(steps.map((step) => step.previousId));
  // Problems that report carried over from the one before it, and that are not known to be fixed
  const carriedOver = (report.changes?.problems ?? []).filter((problem) => problem.status !== 'fixed' && !covered.has(problem.id));

  const perPage: Record<string, number> = {};
  const problems = [...steps, ...carriedOver]
    .filter(({ url }) => (perPage[url] = (perPage[url] ?? 0) + 1) <= MAX_RECHECKED_PER_PAGE)
    .map(({ url, title, problem, fix }) => ({ url, title, problem, fix }));
  const tasks = (report.visitor_tasks ?? []).map(({ goal, success, outcome }) => ({ goal, success, outcome }));
  return problems.length || tasks.length ? { reportId: run.id, problems, tasks, loggedIn: !!report.logged_in } : null;
};
