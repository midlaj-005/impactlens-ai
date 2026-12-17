export interface ProgrammeRecord {
  childId: string;
  centre: string;
  month: string; // e.g. "Month 1 (Jul)"
  monthIndex: number; // 1..6
  enrolled: boolean;
  attendanceRate: number | null; // 0..100
  sessionsPlanned: number;
  sessionsCompleted: number;
  baselineReadingScore: number | null; // 1..5
  followupReadingScore: number | null; // 1..5
  fieldObservation?: string;
}

export interface ProgrammeMetadata {
  organisation: string;
  programme: string;
  location: string;
  duration: string;
  targetEnrolment: number;
  centres: string[];
}

export interface CentreSummary {
  centre: string;
  enrolledChildren: number;
  targetShare: number;
  avgAttendance: number;
  sessionsPlanned: number;
  sessionsCompleted: number;
  sessionCompletionRate: number;
  avgBaselineReading: number | null;
  avgFollowupReading: number | null;
  readingGain: number | null;
  missingFollowupCount: number;
  missingAttendanceCount: number;
  observations: string[];
}

export interface MonthlyMetric {
  month: string;
  monthIndex: number;
  enrolledChildren: number;
  avgAttendance: number;
  sessionsPlanned: number;
  sessionsCompleted: number;
  sessionCompletionRate: number;
  avgReadingScore: number | null;
}

export interface ProgrammeMetrics {
  metadata: ProgrammeMetadata;
  totalEnrolled: number;
  enrolmentVsTargetPct: number;
  overallAttendancePct: number;
  totalSessionsPlanned: number;
  totalSessionsCompleted: number;
  sessionCompletionPct: number;
  avgBaselineReading: number | null;
  avgFollowupReading: number | null;
  readingScoreChange: number | null;
  missingFollowupPct: number;
  missingAttendancePct: number;
  centreSummaries: CentreSummary[];
  monthlyTrends: MonthlyMetric[];
  dataCompletenessPct: number;
}

export type ValidationSeverity = "error" | "warning" | "info";

export interface ValidationIssue {
  id: string;
  row: number;
  column: string;
  severity: ValidationSeverity;
  message: string;
  value?: string;
}

export interface DataQualityReport {
  totalRows: number;
  validRows: number;
  duplicateChildMonthCount: number;
  missingValuesCount: number;
  invalidValuesCount: number;
  completenessScore: number;
  issues: ValidationIssue[];
  columnCoverage: {
    column: string;
    presentCount: number;
    missingCount: number;
    completenessPct: number;
  }[];
}

export interface AIInsight {
  id: string;
  title: string;
  category: "attendance" | "centre_gap" | "reading_progress" | "data_gap" | "trend";
  severity: "high" | "medium" | "low";
  finding: string;
  supportingData: string[];
  whyItMatters: string;
  hypotheses: string[];
  recommendedNextSteps: string[];
  missingInformation: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  source?: "ai" | "deterministic-fallback";
  referencedMetrics?: string[];
}
