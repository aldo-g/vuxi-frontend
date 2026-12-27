/**
 * Individual Page Analysis View - Detailed Page Insights
 * 
 * Dynamic page component that displays detailed UX analysis for a 
 * specific page within a report. Shows section-by-section scoring,
 * issues, recommendations, and visual evidence.
 * 
 * @responsibilities
 * - Displays detailed analysis for individual pages
 * - Shows section scores and explanations
 * - Lists identified issues and improvement recommendations
 * - Displays page screenshots and visual evidence
 * - Provides navigation back to report overview
 * - Handles page-specific data loading and error states
 */

"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useCurrentUser } from "@/hooks/use-current-user";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CopyForDeveloper, IssueWalkthrough, type Walkthrough } from "@/features/reports";
import { ExternalLink, FileText, Target as TargetIcon, CheckCircle2, AlertTriangleIcon, Info, ImageOff, MessageSquareHeart, X, ChevronLeft, ChevronRight, Bug } from "lucide-react";

// --- Interfaces and Helper Functions ---
interface PageIssue {
  issue: string;
  how_to_fix?: string;
}

interface PageRecommendation {
  recommendation: string;
  benefit?: string;
}

interface PageSection {
  name: string;
  title: string;
  score: number;
  summary: string;
  points: string[];
  evidence: string;
  score_explanation: string;
  rawContent?: string;
}

interface PageAnalysisDetail {
  id: string;
  page_type: string;
  title: string;
  overall_score: number;
  url: string;
  section_scores: { [key: string]: number };
  key_issues: PageIssue[];
  recommendations: PageRecommendation[];
  summary: string;
  overall_explanation?: string;
  sections?: PageSection[];
  detailed_analysis?: string;
  raw_analysis?: string;
  screenshot_path?: string;
  walkthrough?: Walkthrough;
}

interface OverallSummary {
  executive_summary: string;
  overall_score: number;
  site_score_explanation?: string;
  total_pages_analyzed: number;
  most_critical_issues: string[];
  top_recommendations: string[];
  key_strengths: string[];
  performance_summary: string;
  detailed_markdown_content: string;
}

interface ReportMetadata {
  organization_name?: string;
  generated_at?: string;
}

interface ReportData {
  organization?: string;
  analysis_date?: string;
  timestamp?: string;
  overall_summary: OverallSummary;
  page_analyses: PageAnalysisDetail[];
  metadata?: ReportMetadata;
  screenshots?: { [filename: string]: string };
  screenshotsByUrl?: { [url: string]: string[] };
}

const normalizeReportData = (data: ReportData): ReportData => {
  if (!data.overall_summary) {
    data.overall_summary = {
      executive_summary: "Executive summary not available.",
      overall_score: 0,
      site_score_explanation: "Site score explanation not available.",
      total_pages_analyzed: data.page_analyses?.length || 0,
      most_critical_issues: [],
      top_recommendations: [],
      key_strengths: [],
      performance_summary: "Performance summary not available.",
      detailed_markdown_content: "# Overview Not Available\n\nThe detailed overview content could not be loaded."
    };
  } else {
    data.overall_summary = {
      executive_summary: data.overall_summary.executive_summary || "Executive summary not available.",
      overall_score: typeof data.overall_summary.overall_score === 'number' ? data.overall_summary.overall_score : 0,
      site_score_explanation: data.overall_summary.site_score_explanation || "Site score explanation not available.",
      total_pages_analyzed: typeof data.overall_summary.total_pages_analyzed === 'number' ? data.overall_summary.total_pages_analyzed : (data.page_analyses?.length || 0),
      most_critical_issues: Array.isArray(data.overall_summary.most_critical_issues) ? data.overall_summary.most_critical_issues : [],
      top_recommendations: Array.isArray(data.overall_summary.top_recommendations) ? data.overall_summary.top_recommendations : [],
      key_strengths: Array.isArray(data.overall_summary.key_strengths) ? data.overall_summary.key_strengths : [],
      performance_summary: data.overall_summary.performance_summary || "Performance summary not available.",
      detailed_markdown_content: data.overall_summary.detailed_markdown_content || "# Overview Not Available\n\nThe detailed overview content could not be loaded."
    };
  }
  if (!Array.isArray(data.page_analyses)) {
    data.page_analyses = [];
  }
  return data;
};

const fetchReportData = async (reportId: string | undefined, shareQuery: string): Promise<ReportData> => {
  if (!reportId) {
    throw new Error("Report ID is undefined. Cannot fetch report data.");
  }

  // Numeric IDs are DB-backed reports; string IDs are legacy static file reports
  if (/^\d+$/.test(reportId)) {
    const response = await fetch(`/api/reports/${reportId}${shareQuery}`);
    if (!response.ok) {
      throw new Error(`Report not found (${response.status})`);
    }
    const { reportData: data, screenshots, screenshotsByUrl } = await response.json();
    if (screenshots) data.screenshots = screenshots;
    if (screenshotsByUrl) data.screenshotsByUrl = screenshotsByUrl;
    return normalizeReportData(data);
  }

  const dataPath = `/all_analysis_runs/${reportId}/report-data.json`;
  const response = await fetch(dataPath);
  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Failed to fetch report data from ${dataPath}:`, response.status, errorText);
    throw new Error(`Network response was not ok for report ${reportId} from ${dataPath}: ${response.statusText}`);
  }
  try {
    const data = await response.json();
    return normalizeReportData(data);
  } catch (e) {
    console.error(`Failed to parse JSON from ${dataPath}:`, e);
    throw new Error(`Failed to parse report data for ${reportId}.`);
  }
};

const getScoreBoxClasses = (score: number): string => {
  if (score >= 9) return "bg-teal-50 text-teal-800 border-teal-200";
  if (score >= 7) return "bg-teal-50 text-teal-700 border-teal-200";
  if (score >= 5) return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-rose-50 text-rose-700 border-rose-200";
};

const getOverallScoreStatusText = (score: number) => {
  if (score >= 8) return "Excellent";
  if (score >= 6) return "Good";
  return "Needs Improvement";
};

const getProgressColorClass = (score: number): string => {
  if (score >= 8) return "bg-teal-400";
  if (score >= 6) return "bg-teal-300";
  if (score >= 4) return "bg-amber-300";
  return "bg-rose-300";
};

const getScoreColorTextClass = (score: number): string => {
  if (score >= 8) return "text-teal-700";
  if (score >= 6) return "text-teal-600";
  if (score >= 4) return "text-amber-600";
  return "text-rose-600";
};

const extractPageRoleAnalysis = (content: string | undefined): string | null => {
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
      if (!pageRoleKeywords.some(keyword => upperLine.startsWith(keyword))) inPageRoleSection = false;
    } else if (inPageRoleSection && trimmedLine && !trimmedLine.toUpperCase().includes('EVIDENCE:')) {
      pageRoleContent.push(trimmedLine);
    }
  });
  const result = pageRoleContent.join(' ').trim();
  return result || null;
};

const parseDetailedAnalysisSections = (content: string | undefined, sectionScores: { [key: string]: number } = {}): PageSection[] => {
  if (!content) return [];
  const lines = content.split('\n');
  const parsedSections: PageSection[] = [];
  const titleToScoreKey: { [key: string]: keyof typeof sectionScores } = {
    'FIRST IMPRESSION & CLARITY': 'first_impression_clarity',
    'GOAL ALIGNMENT': 'goal_alignment',
    'VISUAL DESIGN': 'visual_design',
    'CONTENT QUALITY': 'content_quality',
    'USABILITY & ACCESSIBILITY': 'usability_accessibility',
    'CONVERSION OPTIMIZATION': 'conversion_optimization',
    'TECHNICAL EXECUTION': 'technical_execution'
  };
  let currentSectionData: Partial<PageSection> & { contentBuffer?: string[] } = {};
  let collectingEvidence = false;

  const finalizeSection = () => {
    if (currentSectionData.title) {
      const scoreKey = titleToScoreKey[currentSectionData.title.toUpperCase() as keyof typeof titleToScoreKey];
      const scoreValue = scoreKey ? sectionScores[scoreKey] : undefined;
      const sectionRawScoreMatch = currentSectionData.title.match(/\(Score:\s*(\d+)\/10\)/i);
      let finalScore = 5; // Default score

      if (typeof scoreValue === 'number') {
        finalScore = scoreValue;
      } else if (sectionRawScoreMatch && sectionRawScoreMatch[1]) {
        finalScore = parseInt(sectionRawScoreMatch[1], 10);
      } else if (typeof currentSectionData.score === 'number') {
        finalScore = currentSectionData.score;
      }
      
      // Clean title from score string
      const cleanTitle = currentSectionData.title.replace(/\s*\(Score:\s*\d+\/10\)/i, '').trim();

      parsedSections.push({
        name: currentSectionData.name || cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
        title: cleanTitle,
        score: finalScore,
        summary: currentSectionData.summary || "Summary not available.",
        points: currentSectionData.points || [],
        evidence: currentSectionData.evidence || "Evidence not specified.",
        score_explanation: currentSectionData.score_explanation || "Score explanation not provided.",
        rawContent: (currentSectionData.contentBuffer || []).join('\n').trim() || "Detailed content not available for this section."
      });
    }
    currentSectionData = {};
    collectingEvidence = false;
  };

  for (const line of lines) {
    const trimmedLine = line.trim();
    const sectionMatch = trimmedLine.match(/^##\s*\d*\.?\s*([^(\n]+)(?:\s*\(Score:\s*(\d+)\/10\))?/i);

    if (sectionMatch) {
      finalizeSection();
      currentSectionData.title = sectionMatch[1].trim(); // Title without score part
      currentSectionData.name = currentSectionData.title.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      currentSectionData.points = [];
      currentSectionData.contentBuffer = [];
      if (sectionMatch[2]) { // Score from markdown heading itself
        currentSectionData.score = parseInt(sectionMatch[2], 10);
      }
      collectingEvidence = false;
    } else if (currentSectionData.title) {
      if (trimmedLine.toUpperCase().startsWith('EVIDENCE:')) {
        collectingEvidence = true;
        currentSectionData.evidence = trimmedLine.substring(9).trim();
      } else if (collectingEvidence) {
        currentSectionData.evidence += `\n${trimmedLine}`;
      } else if (trimmedLine.startsWith('- ')) {
        (currentSectionData.points = currentSectionData.points || []).push(trimmedLine.substring(2).trim());
      } else if (trimmedLine.toUpperCase().startsWith('SUMMARY:')) {
        currentSectionData.summary = trimmedLine.substring(8).trim();
      } else if (trimmedLine.toUpperCase().startsWith('SCORE EXPLANATION:')) {
        currentSectionData.score_explanation = trimmedLine.substring(18).trim();
      } else if (trimmedLine) {
        (currentSectionData.contentBuffer = currentSectionData.contentBuffer || []).push(trimmedLine);
      }
    }
  }
  finalizeSection();
  return parsedSections;
};

// --- The Main Page Component ---
export default function PageAnalysisPage({ params, searchParams }: { params: { reportId: string, pageId: string }; searchParams: { share?: string } }) {
  const shareQuery = searchParams.share ? `?share=${encodeURIComponent(searchParams.share)}` : "";
  const { reportId, pageId } = params;
  const [activeTab, setActiveTab] = useState("tab-detailed");
  const [activeNestedTab, setActiveNestedTab] = useState("role-analysis");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showFullAnalysis, setShowFullAnalysis] = useState(false);
  const [bugReportOpen, setBugReportOpen] = useState(false);
  const [bugMessage, setBugMessage] = useState("");
  const [bugSending, setBugSending] = useState(false);
  const [bugSent, setBugSent] = useState(false);
  const { user } = useCurrentUser();

  const { data: reportData, isLoading: isLoadingReport, error: reportError, isError: isReportError } = useQuery<ReportData, Error>({
    queryKey: ["reportData", reportId],
    queryFn: () => fetchReportData(reportId, shareQuery),
    enabled: !!reportId,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const pageData = useMemo(() => {
    return reportData?.page_analyses?.find(page => page.id === pageId);
  }, [reportData, pageId]);

  const analysisSections = useMemo(() => {
    if (pageData) {
      if (pageData.sections && pageData.sections.length > 0) {
        return pageData.sections.map(s => ({...s, score: typeof s.score === 'number' ? s.score : 5}));
      }
      return parseDetailedAnalysisSections(pageData.detailed_analysis || pageData.raw_analysis, pageData.section_scores || {});
    }
    return [];
  }, [pageData]);

  // Collect all screenshots for this page from the screenshots map (must be before early returns)
  const pageScreenshots = useMemo(() => {
    if (!pageData || !reportData) return [];

    const screenshotsMap = reportData.screenshots;
    const screenshotsByUrl = reportData.screenshotsByUrl;

    const getPrimaryFallback = () => {
      if (!pageData.screenshot_path) return [];
      const filename = pageData.screenshot_path.split('/').pop() || '';
      let src = '';
      if (screenshotsMap && screenshotsMap[filename]) {
        src = screenshotsMap[filename];
      } else {
        src = `/all_analysis_runs/${reportId}/${pageData.screenshot_path}`;
      }
      return [{ filename, src }];
    };

    // Prefer URL-keyed lookup (covers custom/uploaded screenshots too)
    // Normalize the URL to handle trailing slash mismatches
    const normalizeUrlKey = (u: string) => {
      try {
        const parsed = new URL(u);
        parsed.hostname = parsed.hostname.replace(/^www\./, '');
        if (parsed.pathname === '/') parsed.pathname = '';
        return parsed.href.replace(/\/$/, '');
      } catch {
        return u.replace(/\/$/, '');
      }
    };
    const normalizedPageUrl = normalizeUrlKey(pageData.url);
    console.log('[screenshots debug] pageData.url:', pageData.url, 'normalized:', normalizedPageUrl);
    console.log('[screenshots debug] screenshotsByUrl keys:', screenshotsByUrl ? Object.keys(screenshotsByUrl) : 'null');
    console.log('[screenshots debug] screenshotsMap keys:', screenshotsMap ? Object.keys(screenshotsMap).slice(0, 5) : 'null');
    if (screenshotsByUrl) {
      const shots = screenshotsByUrl[normalizedPageUrl] ?? screenshotsByUrl[pageData.url];
      console.log('[screenshots debug] shots found:', shots);
      if (shots) {
        return shots.map((src, i) => ({
          filename: src.split('/').pop() || `screenshot-${i}`,
          src,
        }));
      }
    }

    if (!screenshotsMap) return getPrimaryFallback();

    // Fallback: match by full path segment to avoid cross-page hostname collisions
    let urlPathname = '';
    let hostname = '';
    try {
      const parsed = new URL(pageData.url);
      hostname = parsed.hostname;
      urlPathname = parsed.pathname.replace(/^\//, '').split('/')[0] || 'index';
    } catch { hostname = pageData.url; urlPathname = 'index'; }

    const isRootPage = urlPathname === 'index' || urlPathname === '';
    const matching = Object.entries(screenshotsMap)
      .filter(([filename]) => {
        if (!filename.includes(hostname)) return false;
        if (isRootPage) return filename.includes('index');
        return filename.includes(urlPathname);
      })
      .map(([filename, src]) => ({ filename, src }))
      .sort((a, b) => a.filename.localeCompare(b.filename));

    return matching.length > 0 ? matching : getPrimaryFallback();
  }, [reportData, pageData, reportId]);

  useEffect(() => {
    if (activeTab === "tab-detailed") {
      if (analysisSections.length > 0) {
        setActiveNestedTab(`section-0`);
      } else {
        setActiveNestedTab('role-analysis');
      }
    }
  }, [analysisSections, activeTab]);

  useEffect(() => {
    if (pageData) {
      const timer = setTimeout(() => {
        const scoreRing = document.querySelector('.score-ring-progress') as SVGCircleElement;
        if (scoreRing) {
          const score = pageData.overall_score;
          const circumference = 2 * Math.PI * 45;
          const progress = (score / 10) * circumference;
          const offset = circumference - progress;
          scoreRing.style.strokeDashoffset = offset.toString();
          if (score >= 8) scoreRing.style.stroke = '#10b981';
          else if (score >= 6) scoreRing.style.stroke = '#f59e0b';
          else scoreRing.style.stroke = '#f43f5e';
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [pageData]);

  const getBadgeColors = (tabId: string) => {
    if (tabId === 'tab-issues') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (tabId === 'tab-recommendations') return 'bg-teal-50 text-teal-700 border-teal-200';
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const getDisplayDate = () => {
    const dateSource = reportData?.metadata?.generated_at || reportData?.timestamp || reportData?.analysis_date;
    return dateSource ? new Date(dateSource).toLocaleDateString() : new Date().toLocaleDateString();
  };

  const getGenericPageRoleDescription = (pageDetail: PageAnalysisDetail | undefined) => {
    if (!pageDetail || !reportData) return "Page role information not available.";
    const pageType = pageDetail.page_type.toLowerCase();
    const organization = reportData.metadata?.organization_name || reportData.organization || "the organization";
    return `This page serves as a ${pageType} for ${organization}'s website, contributing to the overall user experience and supporting the organization's digital goals. Its primary function is to [describe common function of such page type, e.g., 'provide users with information about X' or 'enable users to accomplish Y'].`;
  };

  if (isLoadingReport) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-slate-400 border-dashed rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-xl text-slate-700">Loading Page Analysis...</p>
        </div>
      </div>
    );
  }

  if (isReportError || !reportData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center p-8 bg-white shadow-xl rounded-2xl max-w-lg">
          <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <AlertTriangleIcon className="w-10 h-10 text-rose-500" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-4">Error Loading Report Data</h1>
          <p className="text-slate-600 mb-8 text-lg">Could not load data for report ID: {reportId}.</p>
          {reportError && <pre className="text-xs text-rose-700 bg-rose-50 p-4 rounded-md text-left mt-4">{reportError.message}</pre>}
          <Link href="/dashboard" className="mt-8 inline-flex items-center gap-2 btn-atmo text-white px-6 py-3 rounded-lg font-semibold transition-colors">
            <ChevronLeft size={18}/> Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!pageData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Page Not Found</h1>
          <p>Could not find analysis for page ID &quot;{pageId}&quot; in this report.</p>
          <Link href={`/report/${reportId}${shareQuery}`} className="text-teal-600 hover:text-teal-800 mt-4 inline-block">Back to Report Overview</Link>
        </div>
      </div>
    );
  }
  

  async function handleSendIssue() {
    if (!bugMessage.trim() || bugSending) return;
    setBugSending(true);
    try {
      await fetch('/api/report-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: bugMessage,
          context: `Report ${reportId} – Page: ${pageData?.title || pageId} (${pageData?.url || ''})`,
          userName: user?.Name,
          userEmail: user?.email,
        }),
      });
      setBugSent(true);
      setTimeout(() => {
        setBugReportOpen(false);
        setBugMessage('');
        setBugSent(false);
      }, 1500);
    } finally {
      setBugSending(false);
    }
  }

  // Reports made before walkthroughs existed open on the full analysis
  const walkthrough = pageData.walkthrough;
  const walkthroughImage = walkthrough && (walkthrough.imageUrl || reportData.screenshots?.[walkthrough.image]);

  return (
    <>
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-10 print-hide">
          <Link href={`/report/${reportId}${shareQuery}`} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 font-medium transition-colors group">
            <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Back to Report Overview
          </Link>
        </div>

        <header className="text-center mb-16">
          <p className="text-sm font-semibold uppercase tracking-widest text-slate-400 mb-2">Page Analysis</p>
          <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-3 tracking-tight">
            <span className="text-gradient-atmo">
              {pageData.title}
            </span>
          </h1>
          <a href={pageData.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-base text-slate-500 hover:text-teal-600 transition-colors break-all">
            {pageData.url} <ExternalLink size={14} className="inline-block flex-shrink-0"/>
          </a>
        </header>
        
        {walkthrough && walkthroughImage && (
          <>
            <IssueWalkthrough walkthrough={walkthrough} imageSrc={walkthroughImage} />
            <div className="print-hide flex flex-wrap items-center justify-center gap-6 mb-10">
              <CopyForDeveloper items={walkthrough.steps.map((step) => ({ ...step, url: pageData.url, imageUrl: walkthroughImage }))} />
              <button
                type="button"
                onClick={() => setShowFullAnalysis(!showFullAnalysis)}
                aria-expanded={showFullAnalysis}
                className="text-sm font-medium text-teal-700 hover:underline"
              >
                {showFullAnalysis ? 'Hide full analysis' : 'See full analysis'}
              </button>
            </div>
          </>
        )}

        <div className={walkthroughImage && !showFullAnalysis ? 'screen-only-hidden' : ''}>
        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-8 mb-16">
          <div className="lg:col-span-2">
            <Card className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/70 p-8 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader className="p-0 mb-6">
                <CardTitle className="text-2xl font-semibold text-slate-900">Page Overview</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <p className="text-slate-700 leading-relaxed mb-6 text-base">{pageData.summary}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 pt-6 border-t border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500 font-medium mb-1">PAGE TYPE</p>
                    <p className="text-slate-800 font-semibold">{pageData.page_type}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium mb-1">ANALYSIS DATE</p>
                    <p className="text-slate-800 font-semibold">{getDisplayDate()}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-slate-500 font-medium mb-1">URL</p>
                    <a href={pageData.url} target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-800 font-mono text-sm truncate hover:underline break-all" title={pageData.url}>
                      {pageData.url} <ExternalLink size={12} className="inline-block ml-1"/>
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="lg:col-span-1">
            <Card className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/70 p-8 shadow-lg hover:shadow-xl transition-shadow duration-300 h-full flex flex-col">
              <CardHeader className="p-0 mb-6">
                <CardTitle className="text-2xl font-semibold text-slate-900 text-center">Page Score</CardTitle>
              </CardHeader>
              <CardContent className="p-0 flex-grow flex flex-col items-center justify-center">
                <div className="relative mb-6 score-ring-container">
                  <svg className="score-ring transform -rotate-90" width="120" height="120">
                    <circle cx="60" cy="60" r="45" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                    <circle
                      className="score-ring-progress"
                      cx="60" cy="60" r="45" fill="none" strokeWidth="8" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 45}`} strokeDashoffset={`${2 * Math.PI * 45}`}
                      style={{ transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1) .5s' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-slate-900">{pageData.overall_score}</div>
                      <div className="text-sm text-slate-500 font-medium">/10</div>
                    </div>
                  </div>
                </div>
                {/* Print fallback for score ring */}
                <div className="print-score-display items-center justify-center mb-4">
                  <div className={`text-5xl font-bold px-6 py-4 rounded-2xl border-2 ${getScoreBoxClasses(pageData.overall_score)}`}>
                    {pageData.overall_score}<span className="text-2xl font-medium">/10</span>
                  </div>
                </div>
                <div className="text-center w-full">
                  <Badge variant="outline" className={`text-xs font-semibold mb-3 px-3 py-1.5 border ${getScoreBoxClasses(pageData.overall_score)}`}>
                    {getOverallScoreStatusText(pageData.overall_score)}
                  </Badge>
                  {pageData.overall_explanation && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <h4 className="text-xs font-semibold text-slate-600 mb-1.5 flex items-center justify-center gap-1.5">
                        <Info size={14} className="text-teal-500" /> Score Rationale
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed text-center">{pageData.overall_explanation}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Tabs Section */}
        <div className="bg-white/90 backdrop-blur-md rounded-2xl border shadow-xl">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="border-b px-4 py-3 print-hide">
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:flex md:w-auto bg-transparent p-0 h-auto gap-1 sm:gap-2 justify-start overflow-x-auto scrollbar-hide">
                {[
                  { id: 'tab-detailed', label: 'Detailed Analysis' },
                  { id: 'tab-issues', label: 'Key Issues', count: pageData.key_issues?.length || 0 },
                  { id: 'tab-recommendations', label: 'Recommendations', count: pageData.recommendations?.length || 0 },
                  { id: 'tab-screenshot', label: 'Screenshot', count: pageScreenshots.length > 1 ? pageScreenshots.length : 0 }
                ].map((tab) => (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    className="group flex items-center justify-center text-center sm:text-left gap-2 px-4 py-3 h-auto min-h-[52px] whitespace-nowrap rounded-lg border-2 border-transparent bg-slate-100/80 hover:bg-slate-200/80 data-[state=active]:bg-white data-[state=active]:border-teal-200 data-[state=active]:shadow-md data-[state=active]:text-teal-700 text-slate-600 font-medium transition-all duration-300 flex-shrink-0 text-xs sm:text-sm"
                  >
                    <span className="font-semibold">{tab.label}</span>
                    {typeof tab.count === 'number' && tab.count > 0 && (
                      <span className={`inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold rounded-full min-w-[20px] h-5 border ${getBadgeColors(tab.id)}`}>
                        {tab.count}
                      </span>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            
            <TabsContent value="tab-detailed" className="p-6 sm:p-8 mt-0 focus-visible:ring-0 focus-visible:ring-offset-0 outline-none">
              <h3 className="print-tab-heading">Detailed Analysis</h3>
              <div className="space-y-8">
                <div className="bg-teal-50/60 rounded-xl border border-teal-100 p-6 sm:p-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 bg-teal-700 rounded-lg flex items-center justify-center shadow">
                      <TargetIcon className="w-4 h-4 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">Page Role & Purpose</h3>
                  </div>
                  <div className="prose prose-base max-w-none text-slate-700 leading-relaxed">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {extractPageRoleAnalysis(pageData.detailed_analysis || pageData.raw_analysis) || getGenericPageRoleDescription(pageData)}
                    </ReactMarkdown>
                  </div>
                </div>

                {analysisSections.length > 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="border-b border-slate-200 bg-slate-50/90 backdrop-blur-sm px-2 py-2 print-hide">
                      <div className="grid w-full grid-cols-2 sm:grid-cols-3 md:flex md:w-auto bg-transparent p-0 h-auto gap-1 justify-start overflow-x-auto scrollbar-hide">
                        {analysisSections.map((section, index) => (
                          <button
                            key={`section-tab-${index}`}
                            onClick={() => setActiveNestedTab(`section-${index}`)}
                            data-state={activeNestedTab === `section-${index}` ? 'active' : 'inactive'}
                            className={`group flex items-center justify-center text-center sm:text-left gap-2 px-3 py-2.5 h-auto min-h-[48px] whitespace-nowrap rounded-md border-2 border-transparent bg-slate-100/70 hover:bg-slate-200/70 data-[state=active]:bg-white data-[state=active]:border-teal-200 data-[state=active]:shadow-sm data-[state=active]:text-teal-700 text-slate-500 font-medium transition-all duration-300 flex-shrink-0 text-xs`}
                          >
                            <span className={`w-5 h-5 text-xs font-bold rounded-sm flex items-center justify-center text-white ${
                              section.score >= 7 ? 'bg-teal-400' : (section.score >= 5 ? 'bg-amber-300' : 'bg-rose-300')
                            }`}>
                              {index + 1}
                            </span>
                            <span className="font-medium">{section.title}</span>
                            {typeof section.score === 'number' && (
                              <span className="text-xs text-slate-400 group-data-[state=active]:text-teal-500">({section.score}/10)</span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="p-6 sm:p-8 print-section-content">
                      {analysisSections.map((section, index) => (
                        <div
                          key={`section-content-${index}`}
                          className={`space-y-6 ${activeNestedTab === `section-${index}` ? '' : 'screen-only-hidden'}`}
                        >
                          <h4 className="print-tab-heading">{index + 1}. {section.title} — {section.score}/10</h4>
                          {section.summary && section.summary !== "Summary not available." && (
                            <div>
                              <h5 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-2">Section Summary</h5>
                              <p className="text-slate-700 leading-relaxed text-sm">{section.summary}</p>
                            </div>
                          )}
                          {section.points && section.points.length > 0 && (
                            <div>
                              <h5 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-2">Key Points</h5>
                              <ul className="space-y-2">
                                {section.points.map((point: string, idx: number) => (
                                  <li key={idx} className="flex items-start gap-2.5">
                                    <div className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${getProgressColorClass(section.score)}`}/>
                                    <span className="text-slate-700 text-sm leading-relaxed">{point}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {section.evidence && section.evidence !== "Evidence not specified." && (
                            <div>
                              <h5 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-2">Evidence Cited</h5>
                              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs text-slate-600 italic">
                                {section.evidence}
                              </div>
                            </div>
                          )}
                          {typeof section.score === 'number' && (
                            <div className="mb-4">
                              <h5 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-2">Section Score</h5>
                              <div className="flex items-center gap-3">
                                <div className="flex-grow bg-slate-200 rounded-full h-2.5">
                                  <div
                                    className={`h-2.5 rounded-full ${getProgressColorClass(section.score)}`}
                                    style={{ width: `${(section.score / 10) * 100}%`, transition: 'width 0.5s ease-in-out' }}
                                  ></div>
                                </div>
                                <span className={`text-sm font-bold ${getScoreColorTextClass(section.score)}`}>{section.score}/10</span>
                              </div>
                            </div>
                          )}
                          {section.score_explanation && section.score_explanation !== "Score explanation not provided." && (
                            <div>
                              <h5 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-2">Score Explanation</h5>
                              <p className="text-slate-700 leading-relaxed text-sm">{section.score_explanation}</p>
                            </div>
                          )}
                          {(!section.summary || section.summary === "Summary not available.") &&
                           (!section.points || section.points.length === 0) &&
                           (!section.evidence || section.evidence === "Evidence not specified.") &&
                           (!section.score_explanation || section.score_explanation === "Score explanation not provided.") &&
                           section.rawContent && (
                            <div>
                              <h5 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-2">Detailed Observations</h5>
                              <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                  {section.rawContent}
                                </ReactMarkdown>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="w-12 h-12 text-slate-400 mx-auto mb-4"/>
                    <p className="text-slate-600">No detailed analysis sections available for this page.</p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="tab-issues" className="p-6 sm:p-8 mt-0 focus-visible:ring-0 focus-visible:ring-offset-0 outline-none">
              <h3 className="print-tab-heading">Key Issues</h3>
              <div className="space-y-6">
                {(pageData.key_issues && pageData.key_issues.length > 0) ? (
                  pageData.key_issues.map((issueObj, index) => (
                    <div key={index} className="flex gap-4 sm:gap-6 p-4 sm:p-6 bg-rose-50/60 border border-rose-100 rounded-xl hover:shadow-md transition-all duration-300">
                      <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-rose-600 text-white rounded-xl flex items-center justify-center text-sm font-bold shadow-md">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="text-slate-900 font-semibold leading-relaxed text-base sm:text-lg mb-1.5 sm:mb-2">{issueObj.issue}</p>
                        {issueObj.how_to_fix && (
                          <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-red-200/90">
                            <h4 className="text-xs sm:text-sm font-semibold text-rose-700 mb-1">Suggested Fix:</h4>
                            <p className="text-slate-700 text-xs sm:text-sm leading-relaxed">{issueObj.how_to_fix}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-16 sm:py-20">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-teal-50 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                      <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 text-teal-600" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">No Critical Issues Identified</h3>
                    <p className="text-slate-600 text-base sm:text-lg">This page appears to be functioning well without major problems according to the analysis.</p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="tab-recommendations" className="p-6 sm:p-8 mt-0 focus-visible:ring-0 focus-visible:ring-offset-0 outline-none">
              <h3 className="print-tab-heading">Recommendations</h3>
              <div className="space-y-6">
                {(pageData.recommendations && pageData.recommendations.length > 0) ? (
                  pageData.recommendations.map((recObj, index) => (
                    <div key={index} className="flex gap-4 sm:gap-6 p-4 sm:p-6 bg-teal-50/60 border border-teal-100 rounded-xl hover:shadow-md transition-all duration-300">
                      <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-teal-600 text-white rounded-xl flex items-center justify-center text-sm font-bold shadow-md">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="text-slate-900 font-semibold leading-relaxed text-base sm:text-lg mb-1.5 sm:mb-2">{recObj.recommendation}</p>
                        {recObj.benefit && (
                          <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-emerald-200/90">
                            <h4 className="text-xs sm:text-sm font-semibold text-teal-700 mb-1">Potential Benefit:</h4>
                            <p className="text-slate-700 text-xs sm:text-sm leading-relaxed">{recObj.benefit}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-16 sm:py-20">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-slate-50 to-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                      <MessageSquareHeart className="w-8 h-8 sm:w-10 sm:h-10 text-slate-400" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">No Specific Recommendations</h3>
                    <p className="text-slate-600 text-base sm:text-lg">No specific improvement suggestions were provided for this page in the analysis.</p>
                  </div>
                )}
              </div>
            </TabsContent>

<TabsContent value="tab-screenshot" className="p-6 sm:p-8 mt-0 focus-visible:ring-0 focus-visible:ring-offset-0 outline-none print-hide">
              {pageScreenshots.length > 0 ? (
                <>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">Page Screenshots</h3>
                  <p className="text-slate-500 text-sm mb-6">{pageScreenshots.length} capture{pageScreenshots.length !== 1 ? 's' : ''} — click any image to enlarge</p>
                  {/* Expanded inline view */}
                  {lightboxIndex !== null && (
                    <div className="mb-6 rounded-2xl border-2 border-teal-200 bg-slate-50 shadow-lg overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white">
                        <div className="flex items-center gap-3">
                          {lightboxIndex > 0 && (
                            <button
                              onClick={() => setLightboxIndex(lightboxIndex - 1)}
                              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
                            >
                              <ChevronLeft className="w-5 h-5" />
                            </button>
                          )}
                          <span className="text-sm font-medium text-slate-600">
                            {lightboxIndex + 1} / {pageScreenshots.length} — {pageScreenshots[lightboxIndex].filename.replace(/\.\w+$/, '').replace(/^\d+_/, '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                          </span>
                          {lightboxIndex < pageScreenshots.length - 1 && (
                            <button
                              onClick={() => setLightboxIndex(lightboxIndex + 1)}
                              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
                            >
                              <ChevronRight className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                        <button
                          onClick={() => setLightboxIndex(null)}
                          className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                      <img
                        src={pageScreenshots[lightboxIndex].src}
                        alt={pageScreenshots[lightboxIndex].filename}
                        className="w-full object-contain max-h-[75vh]"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {pageScreenshots.map((shot, i) => {
                      const label = shot.filename
                        .replace(/\.\w+$/, '')
                        .replace(/^\d+_/, '')
                        .replace(/_/g, ' ')
                        .replace(/\b\w/g, c => c.toUpperCase());
                      const isActive = lightboxIndex === i;
                      return (
                        <button
                          key={shot.filename}
                          onClick={() => setLightboxIndex(isActive ? null : i)}
                          className={`group relative rounded-xl overflow-hidden border-2 shadow transition-all focus:outline-none focus:ring-2 focus:ring-teal-400 bg-slate-50 ${isActive ? 'border-teal-400 shadow-teal-100' : 'border-slate-200 hover:shadow-lg hover:border-teal-300'}`}
                        >
                          <img
                            src={shot.src}
                            alt={label}
                            className="w-full h-48 object-contain object-top group-hover:scale-[1.02] transition-transform duration-200"
                          />
                          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2">
                            <p className="text-white text-xs font-medium truncate">{label}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="text-center py-16 sm:py-20">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                    <ImageOff className="w-8 h-8 sm:w-10 sm:h-10 text-slate-400" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">Screenshots Not Available</h3>
                  <p className="text-slate-600 text-base sm:text-lg">No visual captures are available for this page analysis.</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
        </div>
      </div>
    </div>

      {/* Floating Bug Report Button */}
      <button
        onClick={() => setBugReportOpen(true)}
        className="print-hide fixed bottom-6 right-6 z-40 flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium px-4 py-3 rounded-full shadow-lg transition-colors duration-200"
        aria-label="Report an issue"
      >
        <Bug className="w-4 h-4" />
        Report Issue
      </button>

      {/* Bug Report Modal */}
      {bugReportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Bug className="w-5 h-5 text-slate-600" />
                Report an Issue
              </h2>
              <button
                onClick={() => { setBugReportOpen(false); setBugMessage(""); }}
                className="text-slate-400 hover:text-slate-600 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 mb-4">
              Describe the issue with this report and we&apos;ll look into it.
            </p>
            <textarea
              className="w-full border border-slate-200 rounded-lg p-3 text-sm text-slate-800 resize-none focus:outline-none focus:ring-2 focus:ring-teal-300 mb-4"
              rows={5}
              placeholder="Describe the issue..."
              value={bugMessage}
              onChange={(e) => setBugMessage(e.target.value)}
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => { setBugReportOpen(false); setBugMessage(""); }}
                className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSendIssue}
                disabled={bugSending || bugSent || !bugMessage.trim()}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {bugSent ? 'Sent!' : bugSending ? 'Sending…' : 'Send Report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}