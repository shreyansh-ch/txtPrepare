import type {
  MarkedPaper,
  QuestionBreakdownItem,
  ReadinessMetrics,
  Subject,
  SyllabusChapter,
  TacticalPrescription,
} from '../types/exam';
import { ALL_SUBJECTS } from '../types/exam';

const RECENCY_DECAY = 0.86;

export function getVolumeConfidenceFactor(paperCount: number): number {
  if (paperCount <= 0) return 0;
  if (paperCount >= 10) return 1;
  // Smooth confidence ramp: 1 paper ~ 0.81, 2 papers ~ 0.88, 3 ~ 0.92, 5 ~ 0.97, 8 ~ 0.99
  const raw = 1 - 0.3 * Math.exp(-0.45 * paperCount);
  return Math.min(1, Math.round(raw * 1000) / 1000);
}

export function getConfidenceLabel(paperCount: number): string {
  if (paperCount === 0) return 'No data yet';
  if (paperCount <= 2) return 'Low volume — log 3+ papers to stabilize';
  if (paperCount <= 5) return 'Moderate volume — building reliability';
  return 'High volume — statistically grounded';
}

export function getReadinessBand(percentage: number | null): string {
  if (percentage === null) return 'Awaiting first marked paper';
  if (percentage >= 80) return 'A1 Distinction Track';
  if (percentage >= 70) return 'A2 Strong Standing';
  if (percentage >= 60) return 'B3–B4 Developing';
  if (percentage >= 50) return 'C5–C6 Borderline Pass';
  return 'Foundation Intervention Required';
}

export function getDifficultyTierLabel(weight: number): string {
  if (weight >= 1.18) return 'Top-School Prelim';
  if (weight >= 1.06) return 'Standard Prelim / O-Level';
  if (weight >= 0.95) return 'Weighted Assessment';
  return 'Topical Worksheet';
}

export function calculateReadinessMetrics(papers: MarkedPaper[]): ReadinessMetrics {
  if (papers.length === 0) {
    return {
      readinessPercentage: null,
      rawWeightedAverage: null,
      averageRawScore: null,
      averageDifficultyWeight: null,
      confidenceFactor: 0,
      confidenceLabel: getConfidenceLabel(0),
      bandLabel: getReadinessBand(null),
      paperCount: 0,
      weakChapterFrequency: [],
      subjectAverages: [],
    };
  }

  // Sort reverse chronologically so index 0 is the most recent paper
  const sorted = [...papers].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  let weightedScoreSum = 0;
  let recencyWeightSum = 0;
  let rawScoreSum = 0;
  let difficultySum = 0;

  const weakMap = new Map<string, number>();
  const subjectStats = new Map<Subject, { total: number; count: number }>();

  sorted.forEach((paper, index) => {
    const clampedPct = Math.max(0, Math.min(100, Number(paper.percentage) || 0));
    const clampedWeight = Math.max(0.5, Math.min(1.5, Number(paper.difficultyWeight) || 1));

    // Difficulty-adjusted score capped at 100%
    const difficultyAdjusted = Math.min(100, clampedPct * clampedWeight);
    const recencyWeight = Math.pow(RECENCY_DECAY, index);

    weightedScoreSum += difficultyAdjusted * recencyWeight;
    recencyWeightSum += recencyWeight;
    rawScoreSum += clampedPct;
    difficultySum += clampedWeight;

    for (const ch of paper.weakChapters || []) {
      const normalized = ch.trim();
      if (!normalized) continue;
      weakMap.set(normalized, (weakMap.get(normalized) ?? 0) + 1);
    }

    const existingSubj = subjectStats.get(paper.subject) ?? { total: 0, count: 0 };
    subjectStats.set(paper.subject, {
      total: existingSubj.total + clampedPct,
      count: existingSubj.count + 1,
    });
  });

  const rawWeightedAverage = recencyWeightSum > 0 ? weightedScoreSum / recencyWeightSum : 0;
  const confidenceFactor = getVolumeConfidenceFactor(sorted.length);
  const readinessPercentage = Math.round(
    Math.max(0, Math.min(100, rawWeightedAverage * confidenceFactor)) * 10
  ) / 10;

  const weakChapterFrequency = Array.from(weakMap.entries())
    .map(([chapter, count]) => ({ chapter, count }))
    .sort((a, b) => b.count - a.count || a.chapter.localeCompare(b.chapter));

  const subjectAverages = ALL_SUBJECTS.filter((s) => subjectStats.has(s)).map((subject) => {
    const stat = subjectStats.get(subject)!;
    return {
      subject,
      count: stat.count,
      avgPercentage: Math.round((stat.total / stat.count) * 10) / 10,
    };
  });

  return {
    readinessPercentage,
    rawWeightedAverage: Math.round(rawWeightedAverage * 10) / 10,
    averageRawScore: Math.round((rawScoreSum / sorted.length) * 10) / 10,
    averageDifficultyWeight: Math.round((difficultySum / sorted.length) * 100) / 100,
    confidenceFactor,
    confidenceLabel: getConfidenceLabel(sorted.length),
    bandLabel: getReadinessBand(readinessPercentage),
    paperCount: sorted.length,
    weakChapterFrequency,
    subjectAverages,
  };
}

export function buildPaperSignature(papers: MarkedPaper[]): string {
  if (papers.length === 0) return 'empty';
  const sorted = [...papers].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const topIds = sorted
    .slice(0, 5)
    .map((p) => `${p.id}:${Math.round(p.percentage)}`)
    .join('|');
  return `${papers.length}#${topIds}`.slice(0, 190);
}

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function chapterMatchesWeakness(
  chapter: SyllabusChapter,
  weakChapters: string[]
): boolean {
  if (!weakChapters || weakChapters.length === 0) return false;
  const normalizedTitle = normalizeToken(chapter.title);
  const keywords = [normalizedTitle, ...chapter.matchKeywords.map(normalizeToken)].filter(
    (k) => k.length >= 3
  );

  return weakChapters.some((weak) => {
    const normWeak = normalizeToken(weak);
    if (!normWeak) return false;
    return keywords.some((kw) => normWeak.includes(kw) || kw.includes(normWeak));
  });
}

export function normalizeSubject(raw: string): Subject {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('a-math') || lower.includes('additional math') || lower.includes('4049') || lower.includes('k341')) {
    return 'A-Math';
  }
  if (lower.includes('e-math') || lower.includes('elementary math') || lower.includes('mathematics') || lower.includes('4052') || lower.includes('k310')) {
    return 'E-Math';
  }
  if (lower.includes('phys') || lower.includes('6091') || lower.includes('k323')) {
    return 'Pure Physics';
  }
  if (lower.includes('chem') || lower.includes('6092') || lower.includes('k324')) {
    return 'Pure Chemistry';
  }
  if (lower.includes('bio') || lower.includes('6093') || lower.includes('k325')) {
    return 'Pure Biology';
  }
  return 'Pure Physics';
}

export function sanitizeMarkedPaperPayload(
  input: Partial<MarkedPaper>,
  userId: string
): Omit<MarkedPaper, 'id' | 'createdAt'> {
  const safeMaxMarks = Math.max(1, Math.min(500, Number(input.maxMarks) || 100));
  const safeMarksAwarded = Math.max(0, Math.min(safeMaxMarks, Number(input.marksAwarded) || 0));
  const computedPct =
    typeof input.percentage === 'number' && Number.isFinite(input.percentage)
      ? Math.max(0, Math.min(100, Math.round(input.percentage * 10) / 10))
      : Math.round((safeMarksAwarded / safeMaxMarks) * 1000) / 10;

  const breakdown: QuestionBreakdownItem[] = Array.isArray(input.questionBreakdown)
    ? input.questionBreakdown.slice(0, 60).map((item, idx) => {
        const qMax = Math.max(1, Math.min(50, Number(item.maxMarks) || 1));
        const qAward = Math.max(0, Math.min(qMax, Number(item.marksAwarded) || 0));
        return {
          qNumber: String(item.qNumber || `Q${idx + 1}`).slice(0, 40),
          topic: String(item.topic || 'General').slice(0, 160),
          marksAwarded: qAward,
          maxMarks: qMax,
          isCorrect: typeof item.isCorrect === 'boolean' ? item.isCorrect : qAward >= qMax,
          diagnosis: String(item.diagnosis || 'No examiner remarks recorded.').slice(0, 1000),
        };
      })
    : [];

  const derivedCorrect =
    typeof input.questionsCorrect === 'number' && Number.isFinite(input.questionsCorrect)
      ? Math.max(0, Math.min(200, Math.round(input.questionsCorrect)))
      : breakdown.filter((b) => b.isCorrect).length;
  const derivedWrong =
    typeof input.questionsWrong === 'number' && Number.isFinite(input.questionsWrong)
      ? Math.max(0, Math.min(200, Math.round(input.questionsWrong)))
      : breakdown.filter((b) => !b.isCorrect).length;

  const weakChapters = Array.isArray(input.weakChapters)
    ? Array.from(
        new Set(
          input.weakChapters
            .map((c) => String(c || '').trim().slice(0, 200))
            .filter(Boolean)
        )
      ).slice(0, 25)
    : [];

  return {
    userId: String(userId).slice(0, 128),
    title: String(input.title || 'Untitled Practice Paper').trim().slice(0, 200) || 'Untitled Practice Paper',
    subject: normalizeSubject(String(input.subject || '')),
    paperType: String(input.paperType || 'Standard Prelim').trim().slice(0, 80) || 'Standard Prelim',
    difficultyWeight: Math.max(0.5, Math.min(1.5, Math.round((Number(input.difficultyWeight) || 1.0) * 100) / 100)),
    questionsCorrect: derivedCorrect,
    questionsWrong: derivedWrong,
    marksAwarded: Math.round(safeMarksAwarded * 10) / 10,
    maxMarks: Math.round(safeMaxMarks * 10) / 10,
    percentage: computedPct,
    weakChapters,
    strictFeedback: String(input.strictFeedback || '').trim().slice(0, 4000),
    questionBreakdown: breakdown,
    contextNotes: String(input.contextNotes || '').trim().slice(0, 1000),
  };
}

export function sanitizePrescriptionPayload(
  input: Partial<TacticalPrescription>,
  paperCountSignature: string
): Omit<TacticalPrescription, 'updatedAt'> {
  return {
    paperCountSignature: String(paperCountSignature).slice(0, 200),
    headline:
      String(input.headline || 'Prioritize timed full-paper drills on your lowest-scoring chapters.')
        .trim()
        .slice(0, 240) || 'Prioritize timed full-paper drills on your lowest-scoring chapters.',
    nextPaperStrategy:
      String(
        input.nextPaperStrategy ||
          'Attempt a full timed Paper 2 under strict exam conditions before revisiting topical drills.'
      )
        .trim()
        .slice(0, 1200) ||
      'Attempt a full timed Paper 2 under strict exam conditions before revisiting topical drills.',
    priorityChapters: Array.isArray(input.priorityChapters)
      ? input.priorityChapters
          .map((c) => String(c || '').trim().slice(0, 200))
          .filter(Boolean)
          .slice(0, 15)
      : [],
    recurringHabits: Array.isArray(input.recurringHabits)
      ? input.recurringHabits
          .map((h) => String(h || '').trim().slice(0, 200))
          .filter(Boolean)
          .slice(0, 15)
      : [],
  };
}
