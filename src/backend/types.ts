export type MathSubject = 'E Maths' | 'A Maths';

export type SubjectFilter = 'Combined' | MathSubject;

export type PaperType = 'Prelim' | 'Specimen' | 'School exam' | 'Worksheet';

export type StepCheck = 'ok' | 'wrong' | 'skip';

export const MATH_SUBJECTS: readonly MathSubject[] = ['E Maths', 'A Maths'] as const;

export const SUBJECT_FILTERS: readonly SubjectFilter[] = [
  'Combined',
  'E Maths',
  'A Maths',
] as const;

export interface PaperQuestion {
  q: string;
  chapter: string;
  marks: number | null;
  max: number | null;
  steps: string[];
  stepChecks: StepCheck[];
  explanation: string;
  review: boolean;
}

export interface Paper {
  id: string;
  subject: MathSubject;
  title: string;
  createdAt: string;
  marks: number | null;
  max: number | null;
  unscored: number;
  warnings: string[];
  questions: PaperQuestion[];
}

export type GradeStage = 'preparing' | 'waking' | 'marking' | 'retrying';

export interface GradePaperPayload {
  worksheet: File[];
  working: File[];
  answers: File[];
  subject: MathSubject;
  title?: string;
  pageNotes: string;
  signal?: AbortSignal;
  onStageChange?: (stage: GradeStage) => void;
}

export interface WeakChapterStat {
  chapter: string;
  marksLost: number;
}

export interface StatsResponse {
  readiness: number | null;
  paperCount: number;
  weakChapters: WeakChapterStat[];
}

export interface AuthUserSession {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
}
