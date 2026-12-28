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
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { FormattedDate, PageError, PageLoading, ReportIssue } from "@/components/common";
import { Header } from "@/components/layout/header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CopyForDeveloper, IssueWalkthrough, type Walkthrough } from "@/features/reports";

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

const labelScreenshot = (filename: string) => filename
  .replace(/\.\w+$/, '')
  .replace(/^\d+_/, '')
  .replace(/_/g, ' ')
  .replace(/\b\w/g, c => c.toUpperCase());

const AnalysisPart = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <h4 className="mb-2 text-lg font-semibold">{title}</h4>
    <div className="max-w-[760px] text-slate-600">{children}</div>
  </div>
);

const NumberedList = ({ items, detailLabel }: { items: Array<{ text: string; detail?: string }>; detailLabel: string }) => (
  <ol className="border-t">
    {items.map(({ text, detail }, i) => (
      <li key={i} className="page-break-avoid border-b py-6">
        <p className="max-w-[760px] text-lg font-semibold">{i + 1}. {text}</p>
        {detail && <p className="mt-2 max-w-[760px] text-slate-600"><strong className="font-semibold text-slate-900">{detailLabel}</strong> {detail}</p>}
      </li>
    ))}
  </ol>
);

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

  if (isLoadingReport) return <PageLoading message="Loading this page…" />;
  if (isReportError || !reportData) return <PageError error={reportError} />;

  const reportLink = { href: `/report/${reportId}${shareQuery}`, label: 'Back to report' };

  if (!pageData) {
    return (
      <>
        <Header link={reportLink} />
        <main className="wrap py-14">
          <h1 className="text-title">Page not found</h1>
          <p className="mt-4 text-lg text-slate-600">This page is not in the report.</p>
        </main>
      </>
    );
  }

  // Reports made before walkthroughs existed open on the full analysis
  const walkthrough = pageData.walkthrough;
  const walkthroughImage = walkthrough && (walkthrough.imageUrl || reportData.screenshots?.[walkthrough.image]);

  const analysisDate = reportData.metadata?.generated_at || reportData.timestamp || reportData.analysis_date;
  const pageRole = extractPageRoleAnalysis(pageData.detailed_analysis || pageData.raw_analysis);

  return (
    <>
      <Header link={reportLink}>
        {walkthrough && walkthroughImage
          ? <CopyForDeveloper items={walkthrough.steps.map((step) => ({ ...step, url: pageData.url, imageUrl: walkthroughImage }))} />
          : undefined}
      </Header>
      <main className="wrap py-12">
        <div className="mb-8 flex items-end justify-between gap-6">
          <div className="min-w-0">
            <h1 className="break-words text-title">{pageData.title}</h1>
            <a href={pageData.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block break-all text-slate-600 hover:underline">
              {pageData.url.replace(/^https?:\/\/|\/$/g, '')}
            </a>
          </div>
          <p className="font-display text-[40px] font-semibold leading-none tracking-[-0.02em]">
            {pageData.overall_score}<span className="text-xl text-slate-600">/10</span>
          </p>
        </div>

        {walkthrough && walkthroughImage && (
          <>
            <IssueWalkthrough walkthrough={walkthrough} imageSrc={walkthroughImage} />
            <div className="print-hide mt-8 border-t pt-4">
              <button type="button" onClick={() => setShowFullAnalysis(!showFullAnalysis)} aria-expanded={showFullAnalysis} className="text-link">
                {showFullAnalysis ? 'Hide full analysis' : 'See full analysis of this page'}
              </button>
            </div>
          </>
        )}

        <div className={`mt-8 space-y-10 ${walkthroughImage && !showFullAnalysis ? 'screen-only-hidden' : ''}`}>
          <div className="max-w-[760px] space-y-4 text-[17px] text-slate-600">
            <p className="text-lg text-slate-900">{pageData.summary}</p>
            {pageData.overall_explanation && (
              <p><strong className="font-semibold text-slate-900">Why this score.</strong> {pageData.overall_explanation}</p>
            )}
            <p className="text-[15px]">{pageData.page_type}{analysisDate && <>, analysed <FormattedDate dateString={analysisDate} /></>}</p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              {[
                { id: 'tab-detailed', label: 'Analysis', count: 0 },
                { id: 'tab-issues', label: 'Issues', count: pageData.key_issues?.length || 0 },
                { id: 'tab-recommendations', label: 'Recommendations', count: pageData.recommendations?.length || 0 },
                { id: 'tab-screenshot', label: 'Screenshots', count: pageScreenshots.length },
              ].map(({ id, label, count }) => (
                <TabsTrigger key={id} value={id}>{label}{count > 0 && ` (${count})`}</TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="tab-detailed" className="mt-8 space-y-10">
              <h3 className="print-tab-heading">Analysis</h3>
              {pageRole && (
                <AnalysisPart title="What this page is for">
                  <div className="prose max-w-none text-slate-600"><ReactMarkdown remarkPlugins={[remarkGfm]}>{pageRole}</ReactMarkdown></div>
                </AnalysisPart>
              )}
              {analysisSections.length > 0 ? (
                <div className="grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-12">
                  <div className="print-hide self-start border-t">
                    {analysisSections.map((section, index) => {
                      const active = activeNestedTab === `section-${index}`;
                      return (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setActiveNestedTab(`section-${index}`)}
                          aria-pressed={active}
                          className={`flex min-h-[48px] w-full items-center justify-between gap-4 border-b px-3 py-2 text-left hover:bg-slate-100 ${active ? 'bg-slate-100 font-semibold' : ''}`}
                        >
                          {section.title}<span className="text-slate-600">{section.score}/10</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="print-section-content">
                      {analysisSections.map((section, index) => (
                        <div
                          key={`section-content-${index}`}
                          className={`space-y-6 ${activeNestedTab === `section-${index}` ? '' : 'screen-only-hidden'}`}
                        >
                          <h4 className="print-tab-heading">{index + 1}. {section.title} — {section.score}/10</h4>
                          {section.summary && section.summary !== "Summary not available." && (
                            <AnalysisPart title="Summary"><p>{section.summary}</p></AnalysisPart>
                          )}
                          {section.points && section.points.length > 0 && (
                            <AnalysisPart title="Key points">
                              <ul className="list-disc space-y-2 pl-5">
                                {section.points.map((point: string, idx: number) => <li key={idx}>{point}</li>)}
                              </ul>
                            </AnalysisPart>
                          )}
                          {section.evidence && section.evidence !== "Evidence not specified." && (
                            <AnalysisPart title="What we saw"><p>{section.evidence}</p></AnalysisPart>
                          )}
                          {section.score_explanation && section.score_explanation !== "Score explanation not provided." && (
                            <AnalysisPart title={`Why ${section.score}/10`}><p>{section.score_explanation}</p></AnalysisPart>
                          )}
                          {(!section.summary || section.summary === "Summary not available.") &&
                           (!section.points || section.points.length === 0) &&
                           (!section.evidence || section.evidence === "Evidence not specified.") &&
                           (!section.score_explanation || section.score_explanation === "Score explanation not provided.") &&
                           section.rawContent && (
                            <div className="prose max-w-[760px] text-slate-600">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>{section.rawContent}</ReactMarkdown>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <p className="text-slate-600">There is no detailed analysis for this page.</p>
              )}
            </TabsContent>

            <TabsContent value="tab-issues" className="mt-8">
              <h3 className="print-tab-heading">Issues</h3>
              {pageData.key_issues?.length ? (
                <NumberedList detailLabel="How to fix it." items={pageData.key_issues.map(({ issue, how_to_fix }) => ({ text: issue, detail: how_to_fix }))} />
              ) : (
                <p className="text-slate-600">We found no big problems on this page.</p>
              )}
            </TabsContent>

            <TabsContent value="tab-recommendations" className="mt-8">
              <h3 className="print-tab-heading">Recommendations</h3>
              {pageData.recommendations?.length ? (
                <NumberedList detailLabel="Why it helps." items={pageData.recommendations.map(({ recommendation, benefit }) => ({ text: recommendation, detail: benefit }))} />
              ) : (
                <p className="text-slate-600">We have no recommendations for this page.</p>
              )}
            </TabsContent>

            <TabsContent value="tab-screenshot" className="print-hide mt-8">
              {lightboxIndex !== null && pageScreenshots[lightboxIndex] && (
                <div className="mb-8 border">
                  <div className="flex items-center gap-2 border-b px-3">
                    <button type="button" aria-label="Previous screenshot" disabled={lightboxIndex === 0} onClick={() => setLightboxIndex(lightboxIndex - 1)} className="flex h-11 w-11 items-center justify-center disabled:opacity-30">
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button type="button" aria-label="Next screenshot" disabled={lightboxIndex === pageScreenshots.length - 1} onClick={() => setLightboxIndex(lightboxIndex + 1)} className="flex h-11 w-11 items-center justify-center disabled:opacity-30">
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <span className="min-w-0 flex-1 truncate text-slate-600">
                      {lightboxIndex + 1} of {pageScreenshots.length}: {labelScreenshot(pageScreenshots[lightboxIndex].filename)}
                    </span>
                    <button type="button" aria-label="Close" onClick={() => setLightboxIndex(null)} className="flex h-11 w-11 items-center justify-center">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <img src={pageScreenshots[lightboxIndex].src} alt={labelScreenshot(pageScreenshots[lightboxIndex].filename)} className="max-h-[75vh] w-full object-contain" />
                </div>
              )}
              {pageScreenshots.length > 0 ? (
                <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
                  {pageScreenshots.map((shot, i) => (
                    <button
                      key={shot.filename}
                      type="button"
                      aria-pressed={lightboxIndex === i}
                      onClick={() => setLightboxIndex(lightboxIndex === i ? null : i)}
                      className={`border text-left hover:border-slate-900 ${lightboxIndex === i ? 'border-slate-900' : ''}`}
                    >
                      <img src={shot.src} alt="" className="h-48 w-full object-cover object-top" />
                      <span className="block truncate border-t px-3 py-2 text-[15px]">{labelScreenshot(shot.filename)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-slate-600">There are no screenshots of this page.</p>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <ReportIssue context={`Report ${reportId}, page: ${pageData.title} (${pageData.url})`} />
    </>
  );
}
