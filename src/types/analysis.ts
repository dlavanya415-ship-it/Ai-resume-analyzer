export type SectionId = 'summary' | 'experience' | 'skills' | 'education';

export interface SubScores {
  formatting: number;
  keywords: number;
  impact: number;
  clarity: number;
}

export interface MissingKeyword {
  keyword: string;
  sectionHint: string;
  reason: string;
}

export interface BulletRewrite {
  before: string;
  after: string;
  rationale: string;
}

export interface SectionFeedbackItem {
  id: SectionId;
  title: string;
  score: number;
  worksWell: string[];
  rewrites: BulletRewrite[];
}

export interface DocumentDiagnostics {
  wordCount: number;
  bulletCount: number;
  actionVerbCount: number;
  detectedActionVerbs: string[];
  quantifiedMetricCount: number;
  detectedMetrics: string[];
  detectedSections: string[];
  hasEmail: boolean;
  hasPhone: boolean;
  hasLinks: boolean;
}

export interface ResumeAnalysisResult {
  overallScore: number;
  readinessLabel: 'Strong Match' | 'Good Foundation' | 'Needs Optimization' | 'Significant Gaps';
  summary: string;
  subScores: SubScores;
  matchedKeywords: string[];
  missingKeywords: MissingKeyword[];
  sectionFeedback: SectionFeedbackItem[];
  diagnostics: DocumentDiagnostics;
  source: 'ai' | 'local';
  targetRoleUsed?: string;
  analyzedAt: string;
}
