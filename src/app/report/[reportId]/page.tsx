/**
 * Report Overview Page - Analysis Results Dashboard
 * 
 * Dynamic page component that displays comprehensive UX analysis
 * results for a specific report. Shows executive summary, page analyses,
 * and detailed insights with interactive visualizations.
 * 
 * @responsibilities
 * - Fetches and displays report data by ID
 * - Renders executive summary and overall scores
 * - Shows paginated list of analyzed pages
 * - Provides navigation to individual page analyses
 * - Handles data loading states and error conditions
 * - Displays screenshots and performance metrics
 */

"use client";

import { useState, useEffect } from "react";
import { useCurrentUser } from "@/hooks/use-current-user";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FormattedDate, PageError, PageLoading, ReportIssue, Section } from "@/components/common";
import { Header } from "@/components/layout/header";
import { ReportShareButton, ScanChanges, ScoreComparison, TopProblems, VisitorTasks } from "@/features/reports";
import type { ScanChangesData, ScoreComparisonProps, TopProblem, VisitorTask, Walkthrough } from "@/features/reports";

// --- Interfaces from original Index.tsx ---
interface PageIssue {
  issue: string;
  how_to_fix?: string;
}
interface PageRecommendation {
  recommendation: string;
  benefit?: string;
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
  sections?: Array<{ name: string; title: string; score: number; summary: string; points: string[]; evidence: string; score_explanation: string; }>;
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
  failed_pages?: string[];
  organization_name?: string;
  generated_at?: string;
  total_pages?: number;
  industry?: string;
  primary_goal?: string;
  target_audience?: string;
}
interface ReportData {
  organization: string;
  analysis_date: string;
  timestamp?: string;
  overall_summary: OverallSummary;
  page_analyses: PageAnalysisDetail[];
  metadata?: ReportMetadata;
  isOwner?: boolean;
  shareToken?: string | null;
  comparison?: ScoreComparisonProps | null;
  screenshots?: Record<string, string>;
  screenshotsByUrl?: Record<string, string[]>;
  // Missing from reports made before these existed
  top_problems?: TopProblem[];
  visitor_tasks?: VisitorTask[];
  logged_in?: boolean;
  changes?: ScanChangesData;
  project?: {
    id?: number;
    baseUrl?: string;
    industry?: string;
    primaryGoal?: string;
    targetAudience?: string;
    [key: string]: unknown;
  };
}

// --- Helper Functions from original Index.tsx ---
const fetchReportData = async (reportId: string | undefined, shareQuery: string): Promise<ReportData & { captureJobId?: string }> => {
    if (!reportId) {
        throw new Error("Report ID is undefined. Cannot fetch report data.");
    }
    const response = await fetch(`/api/reports/${reportId}${shareQuery}`);

    if (!response.ok) {
        throw new Error(`Report not found (${response.status})`);
    }
    const { reportData: data, captureJobId, project, isOwner, shareToken, comparison, screenshots, screenshotsByUrl } = await response.json();
    if (!data.overall_summary) {
        data.overall_summary = {
            executive_summary: "Executive summary not available.",
            overall_score: 0,
            most_critical_issues: [],
            top_recommendations: [],
            key_strengths: [],
            detailed_markdown_content: "# Overview Not Available"
        };
    }
    if (!data.page_analyses) {
        data.page_analyses = [];
    }
    data.captureJobId = captureJobId;
    data.project = project;
    data.isOwner = isOwner;
    data.shareToken = shareToken;
    data.comparison = comparison;
    // The page analysis reads these from the same cached query
    data.screenshots = screenshots;
    data.screenshotsByUrl = screenshotsByUrl;
    return data;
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
  return "Needs work";
};

const getProgressColorClass = (score: number): string => {
  if (score >= 8) return "bg-teal-400";
  if (score >= 6) return "bg-teal-300";
  if (score >= 4) return "bg-amber-300";
  return "bg-rose-300";
};

/** Matches how the API keys screenshotsByUrl. */
const normalizeUrl = (url: string) => {
  try {
    const parsed = new URL(url);
    parsed.hostname = parsed.hostname.replace(/^www\./, '');
    if (parsed.pathname === '/') parsed.pathname = '';
    return parsed.href.replace(/\/$/, '');
  } catch {
    return url.replace(/\/$/, '');
  }
};

const describeScore = (score: number, previous?: number | null) => {
  const status = getOverallScoreStatusText(score);
  if (previous == null) return `${status}.`;
  const change = Math.round((score - previous) * 10) / 10;
  const words = change > 0 ? `up ${change} from` : change < 0 ? `down ${-change} from` : 'the same as';
  return `${status}, and ${words} your last report. The line marks your last score.`;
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

const parseDetailedAnalysisSections = (content: string | undefined, sectionScores: { [key: string]: number } = {}): Array<{ name: string; title: string; score: number; summary: string; points: string[]; evidence: string; score_explanation: string; rawContent?: string }> => {
  if (!content) return [];
  const lines = content.split('\n');
  const parsedSections: Array<{ name: string; title: string; score: number; summary: string; points: string[]; evidence: string; score_explanation: string; rawContent?: string }> = [];
  const titleToScoreKey: { [key: string]: string } = {
    'FIRST IMPRESSION & CLARITY': 'first_impression_clarity',
    'GOAL ALIGNMENT': 'goal_alignment',
    'VISUAL DESIGN': 'visual_design',
    'CONTENT QUALITY': 'content_quality',
    'USABILITY & ACCESSIBILITY': 'usability_accessibility',
    'CONVERSION OPTIMIZATION': 'conversion_optimization',
    'TECHNICAL EXECUTION': 'technical_execution'
  };
  let currentSectionData: { title?: string; name?: string; score?: number; summary?: string; points?: string[]; evidence?: string; score_explanation?: string; contentBuffer?: string[] } = {};
  let collectingEvidence = false;

  const finalizeSection = () => {
    if (currentSectionData.title) {
      const scoreKey = titleToScoreKey[currentSectionData.title.toUpperCase() as keyof typeof titleToScoreKey];
      const scoreValue = scoreKey ? sectionScores[scoreKey] : undefined;
      const sectionRawScoreMatch = currentSectionData.title.match(/\(Score:\s*(\d+)\/10\)/i);
      let finalScore = 5;
      if (typeof scoreValue === 'number') finalScore = scoreValue;
      else if (sectionRawScoreMatch?.[1]) finalScore = parseInt(sectionRawScoreMatch[1], 10);
      else if (typeof currentSectionData.score === 'number') finalScore = currentSectionData.score;
      const cleanTitle = currentSectionData.title.replace(/\s*\(Score:\s*\d+\/10\)/i, '').trim();
      parsedSections.push({
        name: currentSectionData.name || cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
        title: cleanTitle,
        score: finalScore,
        summary: currentSectionData.summary || "Summary not available.",
        points: currentSectionData.points || [],
        evidence: currentSectionData.evidence || "Evidence not specified.",
        score_explanation: currentSectionData.score_explanation || "Score explanation not provided.",
        rawContent: (currentSectionData.contentBuffer || []).join('\n').trim() || undefined,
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
      currentSectionData.title = sectionMatch[1].trim();
      currentSectionData.name = currentSectionData.title.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      currentSectionData.points = [];
      currentSectionData.contentBuffer = [];
      if (sectionMatch[2]) currentSectionData.score = parseInt(sectionMatch[2], 10);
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

const Markdown = ({ children }: { children: string }) => (
    <div className="prose max-w-[760px] text-slate-600">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
);

const MarkdownSectionRenderer: React.FC<{
    mainContent: string; subsections: Array<{ title: string; content: string }>;
    performanceSummary?: string; goalAchievementAssessment?: string; sectionKey: string;
}> = ({ mainContent, subsections, performanceSummary, goalAchievementAssessment, sectionKey }) => (
    <div className="space-y-8">
        {mainContent.trim() && <Markdown>{mainContent}</Markdown>}

        {goalAchievementAssessment && (
            <div>
                <h3 className="mb-2 text-lg font-semibold">Does the site meet its goal?</h3>
                <Markdown>{goalAchievementAssessment}</Markdown>
            </div>
        )}

        {subsections.length > 0 && (
            <div>
                {/* Screen: collapsible accordion */}
                <Accordion type="multiple" className="print-hide border-t">
                    {subsections.map((sub, idx) => (
                        <AccordionItem key={idx} value={`subsection-${sectionKey}-${idx}`}>
                            <AccordionTrigger className="py-5 text-left text-lg font-semibold">{sub.title}</AccordionTrigger>
                            <AccordionContent className="pb-6"><Markdown>{sub.content}</Markdown></AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
                {/* Print: always visible */}
                <div className="print-only">
                    {subsections.map((sub, idx) => (
                        <div key={idx} className="border-t py-4">
                            <h4 className="mb-2 text-lg font-semibold">{sub.title}</h4>
                            <Markdown>{sub.content}</Markdown>
                        </div>
                    ))}
                </div>
            </div>
        )}
        {performanceSummary && (
            <div>
                <h3 className="mb-2 text-lg font-semibold">Performance</h3>
                <p className="max-w-[760px] text-slate-600">{performanceSummary}</p>
            </div>
        )}
        {!mainContent.trim() && subsections.length === 0 && sectionKey !== 'key-findings' && (
            <p className="text-slate-600">There are no details for this section.</p>
        )}
    </div>
);

// --- The Main Page Component ---
export default function ReportOverviewPage({ params, searchParams }: { params: { reportId: string }; searchParams: { share?: string } }) {
    const { reportId } = params;
    const shareQuery = searchParams.share ? `?share=${encodeURIComponent(searchParams.share)}` : "";
    const [activeDetailedTab, setActiveDetailedTab] = useState("key-findings");
    const [showDetails, setShowDetails] = useState(false);
    const { user } = useCurrentUser();

    const { data: reportData, isLoading, error, isError } = useQuery<ReportData, Error>({
        queryKey: ["reportData", reportId],
        queryFn: () => fetchReportData(reportId, shareQuery),
        enabled: !!reportId,
    });

    // --- All state and effects from original Index.tsx ---
    const [organizationName, setOrganizationName] = useState("Analysis Report");
    const [analysisDate, setAnalysisDate] = useState<string | null>(null);
    const [overallScore, setOverallScore] = useState(0);
    const [siteScoreExplanation, setSiteScoreExplanation] = useState("Overall site score explanation not available.");
    const [totalPagesAnalyzed, setTotalPagesAnalyzed] = useState(0);
    const [pageAnalyses, setPageAnalyses] = useState<PageAnalysisDetail[]>([]);
    const [mainExecutiveSummary, setMainExecutiveSummary] = useState("");
    const [parsedDetailedSections, setParsedDetailedSections] = useState<{ [key: string]: { title: string; content: string; subsections: Array<{title:string; content:string}> } }>({});
    const [goalAchievement, setGoalAchievement] = useState<string>("");
    const [performanceSummary, setPerformanceSummary] = useState("No performance summary available.");
    const [analysisContext, setAnalysisContext] = useState<{ industry: string; primaryGoal: string; targetAudience: string; sitePurpose: string } | null>(null);

    useEffect(() => {
        if (reportData) {
            const { overall_summary, page_analyses = [], metadata, organization, timestamp, analysis_date, project } = reportData;
            setOrganizationName(metadata?.organization_name || organization || `Report ID: ${reportId}`);
            setAnalysisDate(metadata?.generated_at || timestamp || analysis_date || new Date().toISOString());
            setOverallScore(overall_summary.overall_score || 0);
            setSiteScoreExplanation(overall_summary.site_score_explanation || "Not available.");
            setTotalPagesAnalyzed(overall_summary.total_pages_analyzed || page_analyses.length);
            setPageAnalyses(page_analyses);
            setMainExecutiveSummary(overall_summary.executive_summary || "Not available.");
            setPerformanceSummary(overall_summary.performance_summary || "Not available.");

            // Build analysis context from project fields, falling back to metadata
            const industry = project?.industry || metadata?.industry || '';
            const primaryGoal = project?.primaryGoal || metadata?.primary_goal || '';
            const targetAudience = project?.targetAudience || metadata?.target_audience || '';
            const sitePurpose = (metadata as any)?.site_purpose || '';
            if (industry || primaryGoal || targetAudience || sitePurpose) {
                setAnalysisContext({ industry, primaryGoal, targetAudience, sitePurpose });
            }

            // --- All data parsing logic from original useEffect ---
            const dmc = overall_summary.detailed_markdown_content || "";
            
            const extractedGoalAssessment = (() => {
                if (!dmc) return "";
                const goalAssessmentMatch = dmc.match(/###?\s*Goal Achievement Assessment[:\s]*\n([\s\S]*?)(?=\n\n(?:###?|##|\*\*Performance Summary|\*\*Key Strengths|$))/i);
                if (goalAssessmentMatch && goalAssessmentMatch[1]) return goalAssessmentMatch[1].trim();
                const keyFindingsMatch = dmc.match(/## KEY FINDINGS([\s\S]*?)(?=\n\n## |$)/i);
                if (keyFindingsMatch && keyFindingsMatch[1]) {
                    const keyFindingsContent = keyFindingsMatch[1];
                    const goalInKeyFindings = keyFindingsContent.match(/Goal Achievement Assessment[:\s]*\n([\s\S]*?)(?=\n\n(?:###?|##|\*\*|$))/i);
                    if (goalInKeyFindings && goalInKeyFindings[1]) return goalInKeyFindings[1].trim();
                }
                return "";
            })();
            setGoalAchievement(extractedGoalAssessment);

            const parsedSectionsResult = (() => {
                if (!dmc) return {};
                const sections: { [key: string]: { title: string; content: string; subsections: Array<{title:string; content:string}> } } = {};
                const lines = dmc.split('\n');
                let currentSectionKey: string | null = null;
                let currentSectionTitle: string | null = null;
                let currentSubsectionTitle: string | null = null;
                let mainSectionContentAccumulator: string[] = [];
                let subSectionContentAccumulator: string[] = [];
                const normalizeKey = (title: string) => title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

                const commitSubSection = () => {
                    if (currentSubsectionTitle && currentSectionKey && sections[currentSectionKey]) {
                        if (!(currentSectionKey === 'executive-summary' && (currentSubsectionTitle.toLowerCase().includes('key strengths') || currentSubsectionTitle.toLowerCase().includes('critical weaknesses')))) {
                            sections[currentSectionKey].subsections.push({ title: currentSubsectionTitle, content: subSectionContentAccumulator.join('\n').trim() });
                        }
                    }
                    subSectionContentAccumulator = [];
                    currentSubsectionTitle = null;
                };

                const commitMainSection = () => {
                    commitSubSection();
                    if (currentSectionKey && sections[currentSectionKey]) {
                        let contentToAdd = mainSectionContentAccumulator.join('\n').trim();
                        if (currentSectionKey === 'executive-summary' && mainExecutiveSummary) {
                            const mainParaLines = mainExecutiveSummary.split('\n');
                            let tempContent = contentToAdd;
                            mainParaLines.forEach(line => {
                                const trimmedLine = line.trim();
                                const regex = new RegExp(`(^|\\n)${trimmedLine.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*')}(\\n|$)`, 'gi');
                                tempContent = tempContent.replace(regex, (match, p1, p2) => (p1 && p2) ? p1 : ''); 
                            });
                            contentToAdd = tempContent.replace(/\n\s*\n/g, '\n\n').trim();
                            contentToAdd = contentToAdd.replace(/(\n\n)?\*\*Goal Achievement Assessment:\*\*[\s\S]*?(?=\n\n##|$)/i, '').trim();
                            contentToAdd = contentToAdd.replace(/(\n\n)?###?\s*Goal Achievement Assessment[\s\S]*?(?=\n\n##|$)/i, '').trim();
                        }
                        sections[currentSectionKey].content = contentToAdd;
                    }
                    mainSectionContentAccumulator = [];
                };

                for (const line of lines) {
                    if (line.startsWith('## ')) {
                        commitMainSection();
                        currentSectionTitle = line.substring(3).trim();
                        currentSectionKey = normalizeKey(currentSectionTitle);
                        if (!currentSectionKey) continue;
                        sections[currentSectionKey] = { title: currentSectionTitle, content: '', subsections: [] };
                    } else if (line.startsWith('### ')) {
                        commitSubSection();
                        if (currentSectionKey) {
                            currentSubsectionTitle = line.substring(4).trim();
                            if (currentSectionKey === 'key-findings' && currentSubsectionTitle.toLowerCase().includes('goal achievement assessment')) {
                                currentSubsectionTitle = null;
                            }
                        }
                    } else if (currentSectionKey) {
                        if (currentSubsectionTitle) {
                            subSectionContentAccumulator.push(line);
                        } else {
                            mainSectionContentAccumulator.push(line);
                        }
                    }
                }
                commitMainSection();
                return sections;
            })();
            setParsedDetailedSections(parsedSectionsResult);
        }
    }, [reportData, reportId]);

    const sectionDetails: { [key: string]: { title: string } } = {
        'key-findings': { title: "Key findings" },
        'strategic-recommendations': { title: "Recommendations" },
        'overall-theme-assessment': { title: "Overall theme" },
        'implementation-roadmap': { title: "What to do when" },
    };

    useEffect(() => {
        const availableParsedKeys = Object.keys(parsedDetailedSections).filter(key => key !== 'executive-summary' && sectionDetails[key]);
        
        if (availableParsedKeys.length > 0) {
            if (!availableParsedKeys.includes(activeDetailedTab) || activeDetailedTab === 'executive-summary') {
                setActiveDetailedTab(availableParsedKeys[0]);
            }
        } else if (Object.keys(parsedDetailedSections).length === 0) {
            const firstKeyFromDetails = Object.keys(sectionDetails).find(key => key !== 'executive-summary');
            if (firstKeyFromDetails && activeDetailedTab !== firstKeyFromDetails && sectionDetails[activeDetailedTab] === undefined) {
                setActiveDetailedTab(firstKeyFromDetails);
            }
        }
    }, [parsedDetailedSections, activeDetailedTab, sectionDetails]);
    
    if (isLoading) return <PageLoading message="Loading your report…" />;
    if (isError || !reportData) return <PageError error={error} />;

    const pageHref = (pageId: string) => `/report/${reportId}/page/${pageId}${shareQuery}`;
    const { changes, comparison, project } = reportData;
    const hasWalkthroughs = pageAnalyses.some(page => page.walkthrough);
    const failedPages = reportData.metadata?.failed_pages ?? [];
    const host = project?.baseUrl?.replace(/^https?:\/\/|\/$/g, '');
    const previousScore = comparison?.previous.overall;
    const detailedKeys = Object.keys(sectionDetails).filter(key => parsedDetailedSections[key]);
    const context = [
        ['Industry', analysisContext?.industry],
        ['Audience', analysisContext?.targetAudience],
        ['Goal', analysisContext?.primaryGoal],
        ['Purpose', analysisContext?.sitePurpose],
    ].filter(([, value]) => value);

    return (
        <>
            <Header link={user ? { href: "/dashboard", label: "All projects" } : { href: "/", label: "Home" }}>
                {reportData.isOwner && project?.baseUrl && (
                    <Button asChild variant="outline">
                        <Link href={`/create-analysis?url=${encodeURIComponent(project.baseUrl)}&projectId=${project.id}&rescan=1`}>Scan again</Link>
                    </Button>
                )}
                <Button variant="outline" onClick={() => window.print()}>Export PDF</Button>
                {reportData.isOwner && <ReportShareButton reportId={reportId} initialToken={reportData.shareToken ?? null} />}
            </Header>
            <main>
                <div className="wrap">
                    <div className="border-b py-14">
                        <p className="mb-4 text-slate-600">
                            {host && `${host}, `}{totalPagesAnalyzed} page{totalPagesAnalyzed === 1 ? '' : 's'}
                            {analysisDate && <>, <FormattedDate dateString={analysisDate} /></>}
                        </p>
                        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
                            <div>
                                <h1 className="mb-5 break-words text-hero">{organizationName}</h1>
                                <p className="whitespace-pre-line text-lg">{mainExecutiveSummary}</p>
                                {failedPages.length > 0 && (
                                    <p className="mt-5 break-words text-amber-800">
                                        We could not analyse these pages, so they are not in the scores: {failedPages.join(", ")}
                                    </p>
                                )}
                            </div>
                            <div>
                                <p className="font-display font-semibold tracking-[-0.02em]">
                                    <span className="text-[88px] leading-none sm:text-[120px]">{overallScore.toFixed(1)}</span>
                                    <span className="text-2xl text-slate-600"> /10</span>
                                </p>
                                <div aria-hidden className="relative mb-6 mt-5 h-3 bg-slate-200">
                                    <div className="h-full bg-teal-700" style={{ width: `${overallScore * 10}%` }} />
                                    {previousScore != null && <div className="absolute -inset-y-1.5 w-0.5 bg-slate-900" style={{ left: `${previousScore * 10}%` }} />}
                                </div>
                                <p className="text-slate-600">{describeScore(overallScore, previousScore)}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {!!reportData.top_problems?.length && (
                    <TopProblems
                        problems={reportData.top_problems}
                        pages={reportData.page_analyses}
                        tasks={reportData.visitor_tasks ?? []}
                        pageHref={pageHref}
                    />
                )}
                {!!reportData.visitor_tasks?.length && <VisitorTasks tasks={reportData.visitor_tasks} loggedIn={reportData.logged_in} />}

                {(changes || comparison) && (
                    <Section>
                        <h2 className="mb-3 text-section">What changed since your last report</h2>
                        <div className="space-y-14">
                            {changes && <ScanChanges changes={changes} pages={reportData.page_analyses} />}
                            {comparison && <ScoreComparison {...comparison} />}
                        </div>
                    </Section>
                )}

                <Section muted className="print-hide">
                    <h2 className="mb-8 text-section">Every page</h2>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {pageAnalyses.map((page) => {
                            const image = page.walkthrough?.imageUrl ?? reportData.screenshotsByUrl?.[normalizeUrl(page.url)]?.[0];
                            const problemCount = page.walkthrough?.steps.length ?? page.key_issues?.length ?? 0;
                            return (
                                <Link key={page.id} href={pageHref(page.id)} title={page.url} className="flex flex-col border bg-white hover:border-slate-900">
                                    {image && <img src={image} alt="" loading="lazy" className="aspect-[16/10] w-full border-b object-cover object-top" />}
                                    <span className="mt-auto flex items-start justify-between gap-4 p-5">
                                        <span className="min-w-0">
                                            <span className="block break-words text-lg font-semibold">{page.title}</span>
                                            <span className="block text-[15px] text-slate-600">{problemCount} problem{problemCount === 1 ? '' : 's'}</span>
                                        </span>
                                        <span className="font-display text-2xl font-semibold">{page.overall_score}<span className="text-sm text-slate-600">/10</span></span>
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                    {/* Reports made before walkthroughs existed always show the findings */}
                    {hasWalkthroughs && (
                        <Button variant="outline" className="mt-9" onClick={() => setShowDetails(!showDetails)} aria-expanded={showDetails}>
                            {showDetails ? "Hide detailed findings" : "See detailed findings"}
                        </Button>
                    )}
                </Section>

                <Section className={hasWalkthroughs && !showDetails ? "screen-only-hidden" : undefined}>
                    <h2 className="mb-6 text-section">Detailed findings</h2>
                    <p className="mb-8 max-w-[760px] text-[17px] text-slate-600"><strong className="font-semibold text-slate-900">Why this score.</strong> {siteScoreExplanation}</p>
                    {context.length > 0 && (
                        <dl className="mb-10 max-w-[760px] border-t">
                            {context.map(([label, value]) => (
                                <div key={label} className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 border-b py-3">
                                    <dt className="text-slate-600">{label}</dt>
                                    <dd>{value}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    {detailedKeys.length > 0 ? (
                        <Tabs value={activeDetailedTab} onValueChange={setActiveDetailedTab}>
                            <TabsList>
                                {detailedKeys.map((key) => <TabsTrigger key={key} value={key}>{sectionDetails[key].title}</TabsTrigger>)}
                            </TabsList>
                            {detailedKeys.map((key) => (
                                <TabsContent key={key} value={key} className="mt-8">
                                    <h3 className="print-tab-heading">{sectionDetails[key].title}</h3>
                                    <MarkdownSectionRenderer
                                        mainContent={parsedDetailedSections[key].content}
                                        subsections={parsedDetailedSections[key].subsections}
                                        performanceSummary={key === 'key-findings' ? performanceSummary : undefined}
                                        goalAchievementAssessment={key === 'key-findings' ? goalAchievement : undefined}
                                        sectionKey={key}
                                    />
                                </TabsContent>
                            ))}
                        </Tabs>
                    ) : (
                        <p className="text-slate-600">There are no detailed findings for this report.</p>
                    )}
                </Section>

                {/* ── Print-only: full page analyses ── */}
                <section className="print-only wrap">
                    {pageAnalyses.map((page, pageIdx) => {
                        const sections = page.sections && page.sections.length > 0
                            ? page.sections.map(s => ({ ...s, score: typeof s.score === 'number' ? s.score : 5 }))
                            : parseDetailedAnalysisSections(page.detailed_analysis || page.raw_analysis, page.section_scores || {});
                        const pageRole = extractPageRoleAnalysis(page.detailed_analysis || page.raw_analysis);

                        return (
                            <div key={page.id} className="page-break-before mt-0">
                                {/* Page header */}
                                <div className="mb-6 pb-4 border-b-2 border-slate-200">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <h2 className="text-2xl font-bold text-slate-900">{page.title}</h2>
                                            <p className="text-sm text-slate-500 font-mono mt-1">{page.url}</p>
                                        </div>
                                        <div className={`flex-shrink-0 text-xl font-bold px-4 py-2 rounded-xl border-2 ${getScoreBoxClasses(page.overall_score)}`}>
                                            {page.overall_score}/10
                                        </div>
                                    </div>
                                    <p className="text-slate-700 mt-3 text-sm leading-relaxed">{page.summary}</p>
                                    {page.overall_explanation && (
                                        <p className="text-slate-600 mt-2 text-xs italic">{page.overall_explanation}</p>
                                    )}
                                </div>

                                {/* Page Role */}
                                {pageRole && (
                                    <div className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
                                        <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-2">Page Role & Purpose</h4>
                                        <div className="prose prose-sm max-w-none text-slate-700">
                                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{pageRole}</ReactMarkdown>
                                        </div>
                                    </div>
                                )}

                                {/* Analysis sections */}
                                {sections.length > 0 && (
                                    <div className="mb-6">
                                        <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-4">Analysis Sections</h4>
                                        <div className="space-y-5">
                                            {sections.map((section, idx) => (
                                                <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-white page-break-avoid">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <h5 className="font-bold text-slate-900 text-base">{idx + 1}. {section.title}</h5>
                                                        <span className={`text-sm font-bold px-3 py-1 rounded-lg border ${getScoreBoxClasses(section.score)}`}>{section.score}/10</span>
                                                    </div>
                                                    {section.summary && section.summary !== "Summary not available." && (
                                                        <p className="text-slate-700 text-sm leading-relaxed mb-3">{section.summary}</p>
                                                    )}
                                                    {section.points && section.points.length > 0 && (
                                                        <ul className="space-y-1.5 mb-3">
                                                            {section.points.map((point: string, i: number) => (
                                                                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                                                                    <div className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${getProgressColorClass(section.score)}`} />
                                                                    {point}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    )}
                                                    {section.evidence && section.evidence !== "Evidence not specified." && (
                                                        <p className="text-xs text-slate-500 italic bg-slate-50 p-2 rounded border border-slate-100">{section.evidence}</p>
                                                    )}
                                                    {section.score_explanation && section.score_explanation !== "Score explanation not provided." && (
                                                        <p className="text-xs text-slate-600 mt-2"><span className="font-semibold">Score rationale:</span> {section.score_explanation}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Key Issues */}
                                {page.key_issues && page.key_issues.length > 0 && (
                                    <div className="mb-6 page-break-avoid">
                                        <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-3">Key Issues</h4>
                                        <div className="space-y-3">
                                            {page.key_issues.map((issue, idx) => (
                                                <div key={idx} className="flex gap-3 p-3 bg-rose-50/50 border border-rose-100 rounded-xl">
                                                    <div className="flex-shrink-0 w-7 h-7 bg-slate-900 text-white rounded-lg flex items-center justify-center text-xs font-bold">{idx + 1}</div>
                                                    <div className="flex-1">
                                                        <p className="text-slate-900 font-semibold text-sm">{issue.issue}</p>
                                                        {issue.how_to_fix && (
                                                            <p className="text-slate-600 text-xs mt-1"><span className="font-semibold text-rose-700">Fix:</span> {issue.how_to_fix}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Recommendations */}
                                {page.recommendations && page.recommendations.length > 0 && (
                                    <div className="mb-2 page-break-avoid">
                                        <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-3">Recommendations</h4>
                                        <div className="space-y-3">
                                            {page.recommendations.map((rec, idx) => (
                                                <div key={idx} className="flex gap-3 p-3 bg-teal-50/50 border border-teal-100 rounded-xl">
                                                    <div className="flex-shrink-0 w-7 h-7 bg-teal-700 text-white rounded-lg flex items-center justify-center text-xs font-bold">{idx + 1}</div>
                                                    <div className="flex-1">
                                                        <p className="text-slate-900 font-semibold text-sm">{rec.recommendation}</p>
                                                        {rec.benefit && (
                                                            <p className="text-slate-600 text-xs mt-1"><span className="font-semibold text-teal-700">Benefit:</span> {rec.benefit}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </section>
            </main>
            <ReportIssue context={`Report ${reportId}`} />
        </>
    );
}