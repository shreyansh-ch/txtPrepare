export type Subject =
  | 'E-Math'
  | 'A-Math'
  | 'Pure Physics'
  | 'Pure Chemistry'
  | 'Pure Biology';

export const ALL_SUBJECTS: Subject[] = [
  'E-Math',
  'A-Math',
  'Pure Physics',
  'Pure Chemistry',
  'Pure Biology',
];

export interface QuestionBreakdownItem {
  qNumber: string;
  topic: string;
  marksAwarded: number;
  maxMarks: number;
  isCorrect: boolean;
  diagnosis: string;
}

export interface MarkedPaper {
  id: string;
  userId: string;
  title: string;
  subject: Subject;
  paperType: string;
  difficultyWeight: number;
  questionsCorrect: number;
  questionsWrong: number;
  marksAwarded: number;
  maxMarks: number;
  percentage: number;
  weakChapters: string[];
  strictFeedback: string;
  questionBreakdown: QuestionBreakdownItem[];
  contextNotes: string;
  createdAt: string; // ISO string on client; Firestore Timestamp when persisted
}

export interface TacticalPrescription {
  paperCountSignature: string;
  headline: string;
  nextPaperStrategy: string;
  priorityChapters: string[];
  recurringHabits: string[];
  updatedAt: string;
}

export interface ReadinessMetrics {
  readinessPercentage: number | null;
  rawWeightedAverage: number | null;
  averageRawScore: number | null;
  averageDifficultyWeight: number | null;
  confidenceFactor: number;
  confidenceLabel: string;
  bandLabel: string;
  paperCount: number;
  weakChapterFrequency: Array<{ chapter: string; count: number }>;
  subjectAverages: Array<{ subject: Subject; count: number; avgPercentage: number }>;
}

export interface SyllabusChapter {
  id: string;
  number: string;
  title: string;
  subject: Subject;
  coreConcepts: string[];
  keyFormulas: string[];
  matchKeywords: string[];
}

export interface SyllabusSubjectGroup {
  subject: Subject;
  fullName: string;
  oLevelCode: string;
  secCode: string;
  chapters: SyllabusChapter[];
}

export type ActiveTab = 'dashboard' | 'upload' | 'material';
