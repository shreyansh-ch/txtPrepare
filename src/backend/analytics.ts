import type {
  ChapterMistakeStat,
  GradedPaper,
  LongitudinalMemorySummary,
  MathSubject,
  MistakeSummaryEntry,
  MistakeType,
  MistakeTypeStat,
  OverallFeedback,
  PaperType,
  QuestionFeedback,
  ReadinessMetrics,
  SubjectFilter,
} from './types.ts';

const MISTAKE_SEVERITY_WEIGHTS: Record<MistakeType, number> = {
  None: 0,
  'Conceptual Error': 1.5,
  'Incomplete Working': 1.15,
  'Algebraic Slip': 1.0,
  'Misread Question': 0.9,
  'Careless Calculation': 0.75,
  'Rounding / Units Error': 0.65,
};

export interface InferredPaperMeta {
  subjectCode: 'K310' | 'K341';
  subjectShort: 'E-Math' | 'A-Math';
  paperType: PaperType;
  difficultyMultiplier: number;
  paperNumber: string | null;
}

export function inferPaperMetadata(paper: Pick<GradedPaper, 'title' | 'subject' | 'paperType' | 'difficultyMultiplier' | 'paperNumber'>): InferredPaperMeta {
  const normalizedSubject = normalizeMathSubject(paper.subject);
  const subjectCode: 'K310' | 'K341' = normalizedSubject === 'A Maths' ? 'K341' : 'K310';
  const subjectShort: 'E-Math' | 'A-Math' = normalizedSubject === 'A Maths' ? 'A-Math' : 'E-Math';

  const lowerTitle = (paper.title || '').toLowerCase();

  let paperType: PaperType = paper.paperType ?? 'School exam';
  if (!paper.paperType) {
    if (lowerTitle.includes('prelim')) {
      paperType = 'Prelim';
    } else if (
      lowerTitle.includes('specimen') ||
      lowerTitle.includes('seab') ||
      lowerTitle.includes('o-level') ||
      lowerTitle.includes('sec 202')
    ) {
      paperType = 'Specimen';
    } else if (
      lowerTitle.includes('worksheet') ||
      lowerTitle.includes('topical') ||
      lowerTitle.includes('practice') ||
      lowerTitle.includes('drill')
    ) {
      paperType = 'Worksheet';
    } else {
      paperType = 'School exam';
    }
  }

  let difficultyMultiplier = paper.difficultyMultiplier;
  if (typeof difficultyMultiplier !== 'number' || !Number.isFinite(difficultyMultiplier)) {
    switch (paperType) {
      case 'Prelim':
        difficultyMultiplier = 1.2;
        break;
      case 'Specimen':
        difficultyMultiplier = 1.1;
        break;
      case 'Worksheet':
        difficultyMultiplier = 0.85;
        break;
      case 'School exam':
      default:
        difficultyMultiplier = 1.0;
        break;
    }
  }

  let paperNumber = paper.paperNumber ?? null;
  if (!paperNumber) {
    const match = paper.title?.match(/paper\s*(\d+)/i) || paper.title?.match(/\bP([12])\b/);
    if (match) {
      paperNumber = `Paper ${match[1]}`;
    }
  }

  return {
    subjectCode,
    subjectShort,
    paperType,
    difficultyMultiplier,
    paperNumber,
  };
}

export function normalizeMathSubject(raw: unknown): MathSubject {
  const s = String(raw || '')
    .trim()
    .toLowerCase();
  if (
    s === 'a maths' ||
    s === 'a-math' ||
    s === 'a math' ||
    s === 'additional mathematics' ||
    s === 'amath' ||
    s === 'amaths' ||
    s === 'k341'
  ) {
    return 'A Maths';
  }
  return 'E Maths';
}

export function isSupportedMathSubject(raw: unknown): boolean {
  const s = String(raw || '')
    .trim()
    .toLowerCase();
  return (
    s === 'e maths' ||
    s === 'a maths' ||
    s === 'e-math' ||
    s === 'a-math' ||
    s === 'e math' ||
    s === 'a math' ||
    s === 'elementary mathematics' ||
    s === 'additional mathematics' ||
    s === 'k310' ||
    s === 'k341'
  );
}

export function normalizeMistakeType(raw: unknown, allowNone = true): MistakeType {
  const s = String(raw || '')
    .trim()
    .toLowerCase();
  if (allowNone && (s === 'none' || s === '' || s === 'correct')) {
    return 'None';
  }
  if (s.includes('concept')) return 'Conceptual Error';
  if (s.includes('algebra') || s.includes('sign') || s.includes('factor')) return 'Algebraic Slip';
  if (s.includes('misread') || s.includes('question')) return 'Misread Question';
  if (s.includes('incomplete') || s.includes('working') || s.includes('method') || s.includes('step')) {
    return 'Incomplete Working';
  }
  if (s.includes('round') || s.includes('unit') || s.includes('sf') || s.includes('s.f.')) {
    return 'Rounding / Units Error';
  }
  return 'Careless Calculation';
}

export function filterPapersBySubject(
  papers: GradedPaper[],
  filter: SubjectFilter
): GradedPaper[] {
  const mathOnly = papers.filter((p) => isSupportedMathSubject(p.subject));
  if (filter === 'Combined') return mathOnly;
  return mathOnly.filter((p) => normalizeMathSubject(p.subject) === filter);
}

export function getReadinessBandLabel(score: number | null): string {
  if (score === null) return 'No papers yet';
  if (score >= 82) return 'A1 Distinction track';
  if (score >= 74) return 'A2 Strong track';
  if (score >= 65) return 'B3–B4 Consolidating';
  if (score >= 52) return 'C5–C6 Developing';
  return 'Needs focus';
}

export function calculateReadinessMetrics(
  allPapers: GradedPaper[],
  filter: SubjectFilter = 'Combined'
): ReadinessMetrics {
  const papers = filterPapersBySubject(allPapers, filter);

  if (papers.length === 0) {
    return {
      readinessScore: null,
      bandLabel: 'No papers yet',
      averageScore: null,
      averageDifficulty: null,
      recentAccuracy: null,
      markTrendDelta: null,
      mistakeSeverityPenalty: 0,
      volumeConfidence: 0,
      paperCount: 0,
      totalQuestionsAttempted: 0,
      totalQuestionsCorrect: 0,
      totalQuestionsWrong: 0,
      topChapters: [],
      mistakeTypeBreakdown: [],
    };
  }

  // Sort reverse chronologically (latest paper first)
  const ordered = [...papers].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Simple mean score & average difficulty across logged papers
  let pctSum = 0;
  let diffSum = 0;
  let difficultyWeightedSum = 0;

  // Exponentially recency-weighted recent accuracy (latest paper carries highest weight)
  const DECAY = 0.84;
  let recencyWeightedSum = 0;
  let recencyWeightTotal = 0;

  ordered.forEach((paper, idx) => {
    const pct = Math.min(100, Math.max(0, Number(paper.percentage) || 0));
    const meta = inferPaperMetadata(paper);
    const diff = meta.difficultyMultiplier;

    pctSum += pct;
    diffSum += diff;
    difficultyWeightedSum += Math.min(100, pct * diff);

    const w = Math.pow(DECAY, idx);
    recencyWeightedSum += pct * w;
    recencyWeightTotal += w;
  });

  const averageScore = Math.round((pctSum / ordered.length) * 10) / 10;
  const averageDifficulty = Math.round((diffSum / ordered.length) * 100) / 100;
  const difficultyAdjustedMean = difficultyWeightedSum / ordered.length;
  const recentAccuracy = recencyWeightTotal > 0 ? recencyWeightedSum / recencyWeightTotal : 0;

  // Mark trend delta: compare latest half vs earlier half (requires >= 2 papers)
  let markTrendDelta: number | null = null;
  let trendAdjustment = 0;
  if (ordered.length >= 2) {
    const split = Math.max(1, Math.floor(ordered.length / 2));
    const recentSlice = ordered.slice(0, split);
    const earlierSlice = ordered.slice(split);
    const recentAvg =
      recentSlice.reduce((sum, p) => sum + p.percentage, 0) / recentSlice.length;
    const earlierAvg =
      earlierSlice.reduce((sum, p) => sum + p.percentage, 0) / earlierSlice.length;
    markTrendDelta = Math.round((recentAvg - earlierAvg) * 10) / 10;
    trendAdjustment = Math.max(-2.5, Math.min(2.5, markTrendDelta * 0.12));
  }

  // Aggregate chapter mistakes & mistake types across papers
  const chapterMap = new Map<
    string,
    {
      chapter: string;
      subject: MathSubject;
      mistakeCount: number;
      marksLost: number;
      typeCounts: Map<MistakeType, number>;
      paperIds: Set<string>;
    }
  >();
  const mistakeTypeCounts = new Map<MistakeType, number>();
  let totalMistakes = 0;

  let totalQuestionsAttempted = 0;
  let totalQuestionsCorrect = 0;
  let totalQuestionsWrong = 0;

  for (const paper of ordered) {
    totalQuestionsAttempted += Math.max(0, paper.totalQuestionsAttempted || 0);
    totalQuestionsCorrect += Math.max(0, paper.questionsCorrect || 0);
    totalQuestionsWrong += Math.max(0, paper.questionsWrong || 0);

    const wrongQuestions = (paper.questionBreakdown || []).filter((q) => !q.isCorrect);

    if (wrongQuestions.length > 0) {
      for (const q of wrongQuestions) {
        const chapterName = (q.topic || 'General Mathematics').trim();
        const mType = normalizeMistakeType(q.mistakeType, false);
        const key = `${paper.subject}::${chapterName.toLowerCase()}`;
        const marksLost = Math.max(0, (q.maxMarks || 0) - (q.marksAwarded || 0));

        const existing = chapterMap.get(key) ?? {
          chapter: chapterName,
          subject: paper.subject,
          mistakeCount: 0,
          marksLost: 0,
          typeCounts: new Map<MistakeType, number>(),
          paperIds: new Set<string>(),
        };

        existing.mistakeCount += 1;
        existing.marksLost += marksLost;
        existing.typeCounts.set(mType, (existing.typeCounts.get(mType) || 0) + 1);
        existing.paperIds.add(paper.id);
        chapterMap.set(key, existing);

        mistakeTypeCounts.set(mType, (mistakeTypeCounts.get(mType) || 0) + 1);
        totalMistakes += 1;
      }
    } else if (paper.mistakeSummary && paper.mistakeSummary.length > 0) {
      for (const entry of paper.mistakeSummary) {
        const chapterName = (entry.chapter || 'General Mathematics').trim();
        const mType = normalizeMistakeType(entry.mistakeType, false);
        const count = Math.max(1, entry.count || 1);
        const key = `${paper.subject}::${chapterName.toLowerCase()}`;

        const existing = chapterMap.get(key) ?? {
          chapter: chapterName,
          subject: paper.subject,
          mistakeCount: 0,
          marksLost: 0,
          typeCounts: new Map<MistakeType, number>(),
          paperIds: new Set<string>(),
        };

        existing.mistakeCount += count;
        existing.typeCounts.set(mType, (existing.typeCounts.get(mType) || 0) + count);
        existing.paperIds.add(paper.id);
        chapterMap.set(key, existing);

        mistakeTypeCounts.set(mType, (mistakeTypeCounts.get(mType) || 0) + count);
        totalMistakes += count;
      }
    }
  }

  // Recurring mistake severity penalty (0..5 pts)
  let severityAccumulator = 0;
  for (const item of chapterMap.values()) {
    const isRecurringAcrossPapers = item.paperIds.size >= 2;
    let dominantType: MistakeType = 'Careless Calculation';
    let highestCount = 0;
    for (const [mType, c] of item.typeCounts.entries()) {
      if (c > highestCount) {
        highestCount = c;
        dominantType = mType;
      }
    }
    const weight = MISTAKE_SEVERITY_WEIGHTS[dominantType] || 1.0;
    if (isRecurringAcrossPapers) {
      severityAccumulator += 0.65 * weight;
    } else if (dominantType === 'Conceptual Error' && item.mistakeCount >= 2) {
      severityAccumulator += 0.45 * weight;
    }
  }
  const mistakeSeverityPenalty = Math.min(5, Math.round(severityAccumulator * 10) / 10);

  // Volume confidence metric (reaches 97% at 5 papers)
  const volumeConfidence = Math.min(1, 0.86 + 0.14 * (1 - Math.exp(-ordered.length / 3.2)));

  // Readiness applies gentle confidence scaling so difficulty-weighted mastery stays transparent
  const confidenceScale = 0.92 + 0.08 * volumeConfidence;
  const rawReadiness =
    (difficultyAdjustedMean + trendAdjustment - mistakeSeverityPenalty) * confidenceScale;
  const readinessScore = Math.max(0, Math.min(100, Math.round(rawReadiness * 10) / 10));

  const topChapters: ChapterMistakeStat[] = Array.from(chapterMap.values())
    .map((entry) => {
      let primaryMistakeType: MistakeType = 'Careless Calculation';
      let maxTypeCount = 0;
      for (const [mType, c] of entry.typeCounts.entries()) {
        if (c > maxTypeCount) {
          maxTypeCount = c;
          primaryMistakeType = mType;
        }
      }
      return {
        chapter: entry.chapter,
        subject: entry.subject,
        mistakeCount: entry.mistakeCount,
        marksLost: Math.round(entry.marksLost * 10) / 10,
        primaryMistakeType,
      };
    })
    .sort((a, b) => b.mistakeCount - a.mistakeCount || b.marksLost - a.marksLost)
    .slice(0, 6);

  const mistakeTypeBreakdown: MistakeTypeStat[] = Array.from(mistakeTypeCounts.entries())
    .map(([type, count]) => ({
      type,
      count,
      sharePercent: totalMistakes > 0 ? Math.round((count / totalMistakes) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    readinessScore,
    bandLabel: getReadinessBandLabel(readinessScore),
    averageScore,
    averageDifficulty,
    recentAccuracy: Math.round(recentAccuracy * 10) / 10,
    markTrendDelta,
    mistakeSeverityPenalty,
    volumeConfidence: Math.round(volumeConfidence * 100),
    paperCount: ordered.length,
    totalQuestionsAttempted,
    totalQuestionsCorrect,
    totalQuestionsWrong,
    topChapters,
    mistakeTypeBreakdown,
  };
}

export function buildLongitudinalMemory(
  allPapers: GradedPaper[],
  scope: SubjectFilter
): LongitudinalMemorySummary {
  const scopedPapers = filterPapersBySubject(allPapers, scope).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const patternMap = new Map<
    string,
    { chapter: string; mistakeType: MistakeType; occurrences: number; latestExample: string }
  >();

  for (const paper of scopedPapers) {
    const wrongItems = (paper.questionBreakdown || []).filter((q) => !q.isCorrect);
    if (wrongItems.length > 0) {
      for (const q of wrongItems) {
        const chapter = (q.topic || 'General Mathematics').trim();
        const mistakeType = normalizeMistakeType(q.mistakeType, false);
        const key = `${chapter.toLowerCase()}::${mistakeType}`;
        const existing = patternMap.get(key);
        if (existing) {
          existing.occurrences += 1;
        } else {
          patternMap.set(key, {
            chapter,
            mistakeType,
            occurrences: 1,
            latestExample: `${paper.title} (${q.qNumber}): ${q.whyItHappened}`.slice(0, 220),
          });
        }
      }
    } else if (paper.mistakeSummary && paper.mistakeSummary.length > 0) {
      for (const entry of paper.mistakeSummary) {
        const chapter = (entry.chapter || 'General Mathematics').trim();
        const mistakeType = normalizeMistakeType(entry.mistakeType, false);
        const key = `${chapter.toLowerCase()}::${mistakeType}`;
        const existing = patternMap.get(key);
        if (existing) {
          existing.occurrences += Math.max(1, entry.count || 1);
        } else {
          patternMap.set(key, {
            chapter,
            mistakeType,
            occurrences: Math.max(1, entry.count || 1),
            latestExample: `${paper.title}: ${entry.explanation}`.slice(0, 220),
          });
        }
      }
    }
  }

  const recurringWeaknesses = Array.from(patternMap.values())
    .sort((a, b) => b.occurrences - a.occurrences)
    .slice(0, 10);

  const recentScores = scopedPapers.slice(0, 8).map((p) => ({
    title: p.title,
    subject: p.subject,
    percentage: p.percentage,
    date: p.createdAt.slice(0, 10),
  }));

  return {
    subjectScope: scope,
    totalPapersGraded: scopedPapers.length,
    recurringWeaknesses,
    recentScores,
  };
}

export function buildPaperSignature(papers: GradedPaper[], filter: SubjectFilter): string {
  const scoped = filterPapersBySubject(papers, filter);
  if (scoped.length === 0) return `${filter}:empty`;
  const latest = scoped[0];
  return `${filter}:${scoped.length}:${latest.id}:${latest.marksAwarded}`;
}

export function sanitizeGradedPaperPayload(
  raw: Partial<GradedPaper>,
  userId: string
): Omit<GradedPaper, 'id' | 'createdAt'> {
  const maxMarks = Math.min(500, Math.max(1, Number(raw.maxMarks) || 100));
  const marksAwarded = Math.min(maxMarks, Math.max(0, Number(raw.marksAwarded) || 0));
  const computedPct = Math.round((marksAwarded / maxMarks) * 1000) / 10;
  const percentage =
    typeof raw.percentage === 'number' && Number.isFinite(raw.percentage)
      ? Math.min(100, Math.max(0, Math.round(raw.percentage * 10) / 10))
      : computedPct;

  const questionBreakdown: QuestionFeedback[] = Array.isArray(raw.questionBreakdown)
    ? raw.questionBreakdown.slice(0, 60).map((item, idx) => {
        const qMax = Math.min(100, Math.max(1, Number(item.maxMarks) || 1));
        const qAwarded = Math.min(qMax, Math.max(0, Number(item.marksAwarded) || 0));
        const isCorrect =
          typeof item.isCorrect === 'boolean' ? item.isCorrect : qAwarded >= qMax;
        return {
          qNumber: String(item.qNumber || `Q${idx + 1}`).trim().slice(0, 40) || `Q${idx + 1}`,
          topic: String(item.topic || 'General Mathematics').trim().slice(0, 160) || 'General Mathematics',
          marksAwarded: qAwarded,
          maxMarks: qMax,
          isCorrect,
          mistakeType: isCorrect ? 'None' : normalizeMistakeType(item.mistakeType, false),
          handwritingObservation: String(item.handwritingObservation || '').trim().slice(0, 600),
          whyItHappened: String(item.whyItHappened || '').trim().slice(0, 1000),
          targetedCorrection: String(item.targetedCorrection || '').trim().slice(0, 1000),
        };
      })
    : [];

  const questionsCorrect = Math.min(
    200,
    Math.max(
      0,
      Math.round(
        Number(
          raw.questionsCorrect ??
            questionBreakdown.filter((q) => q.isCorrect).length
        )
      )
    )
  );
  const questionsWrong = Math.min(
    200,
    Math.max(
      0,
      Math.round(
        Number(
          raw.questionsWrong ??
            questionBreakdown.filter((q) => !q.isCorrect).length
        )
      )
    )
  );
  const totalQuestionsAttempted = Math.min(
    200,
    Math.max(
      questionsCorrect + questionsWrong,
      Math.round(Number(raw.totalQuestionsAttempted ?? questionBreakdown.length))
    )
  );

  const weakChapters = Array.isArray(raw.weakChapters)
    ? Array.from(
        new Set(
          raw.weakChapters
            .map((c) => String(c || '').trim().slice(0, 160))
            .filter(Boolean)
        )
      ).slice(0, 25)
    : [];

  const mistakeSummary: MistakeSummaryEntry[] = Array.isArray(raw.mistakeSummary)
    ? raw.mistakeSummary.slice(0, 25).map((m) => ({
        chapter: String(m.chapter || 'General Mathematics').trim().slice(0, 120) || 'General Mathematics',
        mistakeType: normalizeMistakeType(m.mistakeType, false),
        count: Math.min(100, Math.max(1, Math.round(Number(m.count) || 1))),
        explanation: String(m.explanation || '').trim().slice(0, 500),
      }))
    : [];

  return {
    userId: String(userId).slice(0, 128),
    title: String(raw.title || 'Graded Mathematics Paper').trim().slice(0, 200) || 'Graded Mathematics Paper',
    subject: normalizeMathSubject(raw.subject),
    fileName: String(raw.fileName || 'exam-paper.pdf').trim().slice(0, 180) || 'exam-paper.pdf',
    totalQuestionsAttempted,
    questionsCorrect,
    questionsWrong,
    marksAwarded,
    maxMarks,
    percentage,
    weakChapters,
    mistakeSummary,
    longitudinalTrendNote: String(raw.longitudinalTrendNote || '').trim().slice(0, 1200),
    overallPaperFeedback: String(raw.overallPaperFeedback || '').trim().slice(0, 4000),
    questionBreakdown,
    contextNotes: String(raw.contextNotes || '').trim().slice(0, 1000),
  };
}

export function sanitizeOverallFeedbackPayload(
  raw: Partial<OverallFeedback>,
  filter: SubjectFilter,
  paperCountSignature: string
): Omit<OverallFeedback, 'updatedAt'> {
  return {
    filter,
    paperCountSignature: String(paperCountSignature).slice(0, 200),
    headline:
      String(raw.headline || 'Focus on recurring high-weight chapters before your next full paper.')
        .trim()
        .slice(0, 240) || 'Focus on recurring high-weight chapters before your next full paper.',
    allAroundSummary:
      String(raw.allAroundSummary || 'Upload additional completed papers to deepen longitudinal trend analysis.')
        .trim()
        .slice(0, 2000) || 'Upload additional completed papers to deepen longitudinal trend analysis.',
    topWeakChapters: Array.isArray(raw.topWeakChapters)
      ? raw.topWeakChapters.slice(0, 10).map((item) => ({
          chapter: String(item.chapter || '').trim().slice(0, 120) || 'General Mathematics',
          subject: normalizeMathSubject(item.subject),
          mistakeCount: Math.min(500, Math.max(0, Math.round(Number(item.mistakeCount) || 0))),
          primaryMistakeType: String(item.primaryMistakeType || 'Conceptual Error').trim().slice(0, 80),
          actionableAdvice: String(item.actionableAdvice || '').trim().slice(0, 600),
        }))
      : [],
    longitudinalTrends: Array.isArray(raw.longitudinalTrends)
      ? raw.longitudinalTrends
          .map((t) => String(t || '').trim().slice(0, 400))
          .filter(Boolean)
          .slice(0, 10)
      : [],
    studyPlan: Array.isArray(raw.studyPlan)
      ? raw.studyPlan
          .map((s) => String(s || '').trim().slice(0, 400))
          .filter(Boolean)
          .slice(0, 10)
      : [],
  };
}

/**
 * Deterministic longitudinal study-summary synthesis built strictly from the
 * user's already-graded papers and computed metrics. Used as a graceful
 * fallback if Gemini experiences a transient 503 capacity outage.
 */
export function buildLocalOverallFeedback(params: {
  filter: SubjectFilter;
  papers: GradedPaper[];
  metrics: ReadinessMetrics;
  memorySummary: LongitudinalMemorySummary;
}): Omit<OverallFeedback, 'filter' | 'paperCountSignature' | 'updatedAt'> {
  const { papers, metrics, memorySummary } = params;

  const ordered = [...papers].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Map chapter -> concrete advice pulled from the user's graded mistake summaries & question breakdowns
  const adviceByChapter = new Map<string, string>();
  const subjectByChapter = new Map<string, MathSubject>();
  const habitCandidates: string[] = [];
  const seenHabits = new Set<string>();

  const pushHabit = (raw: string) => {
    const clean = raw.trim().replace(/\s+/g, ' ');
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seenHabits.has(key)) return;
    seenHabits.add(key);
    habitCandidates.push(clean.slice(0, 160));
  };

  for (const paper of ordered) {
    const subject = normalizeMathSubject(paper.subject);
    for (const m of paper.mistakeSummary ?? []) {
      const ch = m.chapter.trim();
      if (!ch) continue;
      if (!subjectByChapter.has(ch.toLowerCase())) {
        subjectByChapter.set(ch.toLowerCase(), subject);
      }
      if (m.explanation && !adviceByChapter.has(ch.toLowerCase())) {
        adviceByChapter.set(ch.toLowerCase(), m.explanation.trim());
      }
    }
    for (const q of paper.questionBreakdown ?? []) {
      if (q.isCorrect) continue;
      const ch = q.topic.trim();
      if (ch && !subjectByChapter.has(ch.toLowerCase())) {
        subjectByChapter.set(ch.toLowerCase(), subject);
      }
      if (ch && q.targetedCorrection && !adviceByChapter.has(ch.toLowerCase())) {
        adviceByChapter.set(ch.toLowerCase(), q.targetedCorrection.trim());
      }
    }
  }

  // Build ranked top weak chapters from computed metrics & longitudinal memory
  const topWeakChapters: OverallFeedback['topWeakChapters'] = [];
  const seenChapters = new Set<string>();

  for (const ch of metrics.topChapters.slice(0, 5)) {
    const key = ch.chapter.toLowerCase();
    if (seenChapters.has(key)) continue;
    seenChapters.add(key);
    topWeakChapters.push({
      chapter: ch.chapter,
      subject: normalizeMathSubject(ch.subject),
      mistakeCount: Math.max(1, ch.mistakeCount),
      primaryMistakeType: ch.primaryMistakeType,
      actionableAdvice:
        adviceByChapter.get(key) ||
        `Review worked examples in ${ch.chapter} to eliminate recurring ${ch.primaryMistakeType.toLowerCase()}s.`,
    });
  }

  if (topWeakChapters.length === 0) {
    for (const w of memorySummary.recurringWeaknesses.slice(0, 4)) {
      const key = w.chapter.toLowerCase();
      if (seenChapters.has(key)) continue;
      seenChapters.add(key);
      topWeakChapters.push({
        chapter: w.chapter,
        subject: subjectByChapter.get(key) ?? 'A Maths',
        mistakeCount: Math.max(1, w.occurrences),
        primaryMistakeType: w.mistakeType,
        actionableAdvice:
          adviceByChapter.get(key) ||
          `Practice targeted ${w.chapter} questions focusing on ${w.mistakeType.toLowerCase()} checks.`,
      });
    }
  }

  // Build concise, specific habits costing marks directly from real mistake patterns
  for (const item of topWeakChapters.slice(0, 3)) {
    const plural = item.mistakeCount === 1 ? 'time' : 'times';
    pushHabit(`${item.primaryMistakeType} in ${item.chapter} (${item.mistakeCount} ${plural})`);
  }
  for (const paper of ordered) {
    for (const q of paper.questionBreakdown ?? []) {
      if (habitCandidates.length >= 4) break;
      if (!q.isCorrect && q.whyItHappened && q.whyItHappened.length <= 130) {
        pushHabit(q.whyItHappened);
      }
    }
  }

  const primary = topWeakChapters[0];
  const secondary = topWeakChapters[1];
  const readiness = metrics.readinessScore ?? metrics.averageScore ?? 0;

  const headline = primary
    ? secondary
      ? `Tighten ${primary.chapter} and ${secondary.chapter} before your next timed paper.`
      : `Focus on ${primary.chapter} to convert lost method marks into a stronger grade.`
    : `Keep building consistency across full timed papers at your ${readiness.toFixed(1)}% readiness.`;

  const dominantMistake = metrics.mistakeTypeBreakdown[0]?.type;
  const avgScore = metrics.averageScore ?? readiness;
  const paperWord = metrics.paperCount === 1 ? 'paper' : 'papers';

  const summaryParts: string[] = [
    `Across ${metrics.paperCount} marked ${paperWord} (average ${avgScore.toFixed(1)}%, ${metrics.bandLabel}),`,
  ];
  if (primary && dominantMistake) {
    summaryParts.push(
      `most dropped marks come from ${dominantMistake.toLowerCase()}s—especially in ${primary.chapter}.`
    );
  } else if (primary) {
    summaryParts.push(`your biggest mark gains are waiting in ${primary.chapter}.`);
  } else {
    summaryParts.push('your execution is steady across logged topics.');
  }
  if (primary?.actionableAdvice) {
    summaryParts.push(primary.actionableAdvice);
  }

  const studyPlan: string[] = topWeakChapters.slice(0, 3).map((ch) => {
    return `${ch.chapter}: ${ch.actionableAdvice}`;
  });
  if (studyPlan.length === 0) {
    studyPlan.push('Complete one timed full paper and review any dropped method marks immediately.');
  }

  return {
    headline,
    allAroundSummary: summaryParts.join(' '),
    topWeakChapters,
    longitudinalTrends: habitCandidates.slice(0, 4),
    studyPlan,
  };
}

