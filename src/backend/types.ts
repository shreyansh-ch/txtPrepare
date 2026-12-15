export type MathSubject = 'E Maths' | 'A Maths';

export type SubjectFilter = 'Combined' | MathSubject;

export type PaperType = 'Prelim' | 'Specimen' | 'School exam' | 'Worksheet';

export type MistakeType =
  | 'None'
  | 'Conceptual Error'
  | 'Algebraic Slip'
  | 'Careless Calculation'
  | 'Misread Question'
  | 'Incomplete Working'
  | 'Rounding / Units Error';

export const MATH_SUBJECTS: readonly MathSubject[] = ['E Maths', 'A Maths'] as const;

export const SUBJECT_FILTERS: readonly SubjectFilter[] = [
  'Combined',
  'E Maths',
  'A Maths',
] as const;

export const MISTAKE_TYPES: readonly MistakeType[] = [
  'Conceptual Error',
  'Algebraic Slip',
  'Careless Calculation',
  'Misread Question',
  'Incomplete Working',
  'Rounding / Units Error',
] as const;

export interface QuestionFeedback {
  qNumber: string;
  topic: string;
  marksAwarded: number;
  maxMarks: number;
  isCorrect: boolean;
  mistakeType: MistakeType;
  handwritingObservation: string;
  whyItHappened: string;
  targetedCorrection: string;
}

export interface MistakeSummaryEntry {
  chapter: string;
  mistakeType: MistakeType;
  count: number;
  explanation: string;
}

export interface GradedPaper {
  id: string;
  userId: string;
  title: string;
  subject: MathSubject;
  fileName: string;
  paperType?: PaperType;
  difficultyMultiplier?: number;
  paperNumber?: string;
  totalQuestionsAttempted: number;
  questionsCorrect: number;
  questionsWrong: number;
  marksAwarded: number;
  maxMarks: number;
  percentage: number;
  weakChapters: string[];
  mistakeSummary: MistakeSummaryEntry[];
  longitudinalTrendNote: string;
  overallPaperFeedback: string;
  questionBreakdown: QuestionFeedback[];
  contextNotes: string;
  createdAt: string;
}

export interface RecurringWeaknessPattern {
  chapter: string;
  mistakeType: MistakeType;
  occurrences: number;
  latestExample: string;
}

export interface LongitudinalMemorySummary {
  subjectScope: SubjectFilter;
  totalPapersGraded: number;
  recurringWeaknesses: RecurringWeaknessPattern[];
  recentScores: Array<{
    title: string;
    subject: MathSubject;
    percentage: number;
    date: string;
  }>;
}

export interface TopWeakChapterAdvice {
  chapter: string;
  subject: MathSubject;
  mistakeCount: number;
  primaryMistakeType: string;
  actionableAdvice: string;
}

export interface OverallFeedback {
  filter: SubjectFilter;
  paperCountSignature: string;
  headline: string;
  allAroundSummary: string;
  topWeakChapters: TopWeakChapterAdvice[];
  longitudinalTrends: string[];
  studyPlan: string[];
  updatedAt: string;
}

export interface ChapterMistakeStat {
  chapter: string;
  subject: MathSubject;
  mistakeCount: number;
  marksLost: number;
  primaryMistakeType: MistakeType;
}

export interface MistakeTypeStat {
  type: MistakeType;
  count: number;
  sharePercent: number;
}

export interface ReadinessMetrics {
  readinessScore: number | null;
  bandLabel: string;
  averageScore: number | null;
  averageDifficulty: number | null;
  recentAccuracy: number | null;
  markTrendDelta: number | null;
  mistakeSeverityPenalty: number;
  volumeConfidence: number;
  paperCount: number;
  totalQuestionsAttempted: number;
  totalQuestionsCorrect: number;
  totalQuestionsWrong: number;
  topChapters: ChapterMistakeStat[];
  mistakeTypeBreakdown: MistakeTypeStat[];
}

export interface DashboardAnalytics {
  filter: SubjectFilter;
  metrics: ReadinessMetrics;
  papers: GradedPaper[];
  memorySummary: LongitudinalMemorySummary;
  overallFeedback: OverallFeedback | null;
}

export interface AuthUserSession {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
}
