import { AnalysisData, AnalysisJob, CaptureJob, Screenshot } from '@/types';

// Re-export common types that are used across features
export type {
  AnalysisData,
  Screenshot,
  ScreenshotData,
  CaptureJob,
  AnalysisJob,
  SaveCaptureRequest,
  SaveCaptureResponse
} from '@/types';

// Analysis-specific types
export interface WizardStep {
  id: number;
  title: string;
  icon: React.ComponentType<any>;
}

export interface WizardState {
  currentStep: number;
  analysisData: AnalysisData;
  captureJob: CaptureJob | null;
  analysisJob: AnalysisJob | null;
  isLoading: boolean;
  error: string | null;
  captureStarted: boolean;
  isAnalyzing: boolean;
}

export interface StepProps {
  onNext: () => void;
  onBack: () => void;
  isLoading?: boolean;
  error?: string | null;
}

/** Kept apart from AnalysisData, which is saved in the browser and the database. */
export interface SiteLogin {
  loginUrl: string;
  username: string;
  password: string;
}

export interface UrlStepProps extends StepProps {
  /** null when the scan needs no login */
  login: SiteLogin | null;
  onLoginChange: (login: SiteLogin | null) => void;
  websiteUrl: string;
  onUrlChange: (url: string) => void;
}

export interface OrganizationStepProps extends StepProps {
  organizationName: string;
  onOrgChange: (name: string) => void;
  captureJob: CaptureJob | null;
  captureStarted: boolean;
}

export interface PurposeStepProps extends StepProps {
  targetAudience: string;
  primaryGoal: string;
  industry: string;
  onTargetAudienceChange: (audience: string) => void;
  onPrimaryGoalChange: (goal: string) => void;
  onIndustryChange: (industry: string) => void;
  captureJob: CaptureJob | null;
  captureStarted: boolean;
}

export interface ScreenshotReviewProps {
  screenshots: Screenshot[];
  failedPages: string[];
  captureJobId: string;
  organizationName: string;
  primaryGoal: string;
  onStartAnalysis: () => void;
  onBack: () => void;
  isAnalyzing: boolean;
  updateAnalysisData: (updates: Partial<AnalysisData>) => void;
  error?: string | null;
}