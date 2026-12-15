import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLongitudinalMemory,
  buildPaperSignature,
  calculateReadinessMetrics,
  filterPapersBySubject,
  inferPaperMetadata,
  isSupportedMathSubject,
  normalizeMathSubject,
  normalizeMistakeType,
  sanitizeGradedPaperPayload,
} from './analytics';
import { getFocusChapterNames, matchCanonicalChapter, SEC_SYLLABUS } from './syllabus';
import { SEED_PAPERS } from './seedData';
import type { GradedPaper } from './types';

function makePaper(overrides: Partial<GradedPaper>): GradedPaper {
  return {
    id: 'p_1',
    userId: 'user_1',
    title: 'Sample A-Math School Exam Paper 1',
    subject: 'A Maths',
    fileName: 'sample.pdf',
    totalQuestionsAttempted: 10,
    questionsCorrect: 8,
    questionsWrong: 2,
    marksAwarded: 80,
    maxMarks: 100,
    percentage: 80,
    weakChapters: ['Differentiation'],
    mistakeSummary: [
      {
        chapter: 'Differentiation',
        mistakeType: 'Algebraic Slip',
        count: 1,
        explanation: 'Sign flip in quotient rule.',
      },
    ],
    longitudinalTrendNote: 'Baseline',
    overallPaperFeedback: 'Solid execution.',
    questionBreakdown: [
      {
        qNumber: 'Q1',
        topic: 'Differentiation',
        marksAwarded: 4,
        maxMarks: 6,
        isCorrect: false,
        mistakeType: 'Algebraic Slip',
        handwritingObservation: 'Dropped minus sign.',
        whyItHappened: 'Expanded without brackets.',
        targetedCorrection: 'Keep brackets around product.',
      },
    ],
    contextNotes: '',
    createdAt: '2025-12-10T10:00:00.000Z',
    ...overrides,
  };
}

test('strictly allows only E Maths and A Maths subjects including K310/K341 codes', () => {
  assert.equal(isSupportedMathSubject('E Maths'), true);
  assert.equal(isSupportedMathSubject('A Maths'), true);
  assert.equal(isSupportedMathSubject('K310'), true);
  assert.equal(isSupportedMathSubject('K341'), true);
  assert.equal(isSupportedMathSubject('Pure Physics'), false);
  assert.equal(isSupportedMathSubject('Pure Chemistry'), false);

  assert.equal(normalizeMathSubject('A Maths'), 'A Maths');
  assert.equal(normalizeMathSubject('a-math'), 'A Maths');
  assert.equal(normalizeMathSubject('K341'), 'A Maths');
  assert.equal(normalizeMathSubject('E Maths'), 'E Maths');
  assert.equal(normalizeMathSubject('e-math'), 'E Maths');
  assert.equal(normalizeMathSubject('K310'), 'E Maths');
});

test('infers paper difficulty multiplier, type, and subject code accurately', () => {
  const prelim = inferPaperMetadata({ title: 'ACS(I) Prelim 2025 A-Math Paper 2', subject: 'A Maths' });
  assert.equal(prelim.subjectCode, 'K341');
  assert.equal(prelim.subjectShort, 'A-Math');
  assert.equal(prelim.paperType, 'Prelim');
  assert.equal(prelim.difficultyMultiplier, 1.2);
  assert.equal(prelim.paperNumber, 'Paper 2');

  const specimen = inferPaperMetadata({ title: 'SEAB Specimen Paper 2027 E-Math Paper 2', subject: 'E Maths' });
  assert.equal(specimen.subjectCode, 'K310');
  assert.equal(specimen.paperType, 'Specimen');
  assert.equal(specimen.difficultyMultiplier, 1.1);

  const exam = inferPaperMetadata({ title: 'Mid-Year Exam 2025 E-Math Paper 2', subject: 'E Maths' });
  assert.equal(exam.paperType, 'School exam');
  assert.equal(exam.difficultyMultiplier, 1.0);

  const worksheet = inferPaperMetadata({ title: 'Topical Worksheet Differentiation', subject: 'A Maths' });
  assert.equal(worksheet.paperType, 'Worksheet');
  assert.equal(worksheet.difficultyMultiplier, 0.85);
});

test('returns empty readiness state when no papers match filter', () => {
  const empty = calculateReadinessMetrics([], 'Combined');
  assert.equal(empty.readinessScore, null);
  assert.equal(empty.averageScore, null);
  assert.equal(empty.averageDifficulty, null);
  assert.equal(empty.paperCount, 0);

  const aMathOnly = calculateReadinessMetrics([makePaper({ subject: 'E Maths' })], 'A Maths');
  assert.equal(aMathOnly.readinessScore, null);
  assert.equal(aMathOnly.paperCount, 0);
});

test('filters seed papers cleanly and computes average score, difficulty, and confidence', () => {
  assert.equal(filterPapersBySubject(SEED_PAPERS, 'Combined').length, 5);
  assert.equal(filterPapersBySubject(SEED_PAPERS, 'E Maths').length, 3);
  assert.equal(filterPapersBySubject(SEED_PAPERS, 'A Maths').length, 2);

  const metrics = calculateReadinessMetrics(SEED_PAPERS, 'Combined');
  assert.equal(metrics.paperCount, 5);
  assert.equal(metrics.averageScore, 75.8);
  assert.equal(metrics.averageDifficulty, 1.14);
  assert.equal(metrics.volumeConfidence, 97);
  assert.ok((metrics.readinessScore ?? 0) >= 82, 'Combined seed readiness should be on A1 Distinction track');
  assert.equal(metrics.bandLabel, 'A1 Distinction track');
});

test('readiness score reflects positive mark trend and recurring mistake severity penalty', () => {
  const improvingPapers = [
    makePaper({
      id: 'p_new',
      percentage: 82,
      createdAt: '2025-12-12T10:00:00.000Z',
      questionBreakdown: [],
      mistakeSummary: [],
    }),
    makePaper({
      id: 'p_old',
      percentage: 70,
      createdAt: '2025-12-01T10:00:00.000Z',
      questionBreakdown: [],
      mistakeSummary: [],
    }),
  ];

  const recurringConceptualPapers = [
    makePaper({
      id: 'p_new',
      percentage: 82,
      createdAt: '2025-12-12T10:00:00.000Z',
      questionBreakdown: [
        {
          qNumber: 'Q5',
          topic: 'Trigonometry',
          marksAwarded: 2,
          maxMarks: 8,
          isCorrect: false,
          mistakeType: 'Conceptual Error',
          handwritingObservation: 'Missed shifted domain.',
          whyItHappened: 'Did not transform interval.',
          targetedCorrection: 'Transform interval first.',
        },
      ],
    }),
    makePaper({
      id: 'p_old',
      percentage: 70,
      createdAt: '2025-12-01T10:00:00.000Z',
      questionBreakdown: [
        {
          qNumber: 'Q6',
          topic: 'Trigonometry',
          marksAwarded: 2,
          maxMarks: 8,
          isCorrect: false,
          mistakeType: 'Conceptual Error',
          handwritingObservation: 'Missed shifted domain again.',
          whyItHappened: 'Did not transform interval.',
          targetedCorrection: 'Transform interval first.',
        },
      ],
    }),
  ];

  const cleanMetrics = calculateReadinessMetrics(improvingPapers, 'A Maths');
  const penalizedMetrics = calculateReadinessMetrics(recurringConceptualPapers, 'A Maths');

  assert.equal(cleanMetrics.markTrendDelta, 12);
  assert.equal(cleanMetrics.mistakeSeverityPenalty, 0);
  assert.ok(penalizedMetrics.mistakeSeverityPenalty > 0);
  assert.ok(
    (cleanMetrics.readinessScore ?? 0) > (penalizedMetrics.readinessScore ?? 0),
    'Recurring conceptual errors across papers must lower readiness score'
  );
});

test('syllabus matching identifies canonical K310 and K341 focus chapters accurately', () => {
  assert.equal(SEC_SYLLABUS[0].chapters.length, 13);
  assert.equal(SEC_SYLLABUS[1].chapters.length, 10);

  const matchedTrig = matchCanonicalChapter('Trigonometric Identities', 'A Maths');
  assert.equal(matchedTrig?.name, 'Trigonometric Functions, Identities and Equations');

  const matchedVec = matchCanonicalChapter('Vectors', 'E Maths');
  assert.equal(matchedVec?.name, 'Vectors in Two Dimensions');

  const focus = getFocusChapterNames(SEED_PAPERS);
  assert.equal(focus.has('K310::Vectors in Two Dimensions'), true);
  assert.equal(focus.has('K341::Trigonometric Functions, Identities and Equations'), true);
  assert.equal(focus.has('K341::Differentiation and Integration'), true);
  assert.equal(focus.has('K341::Polynomials and Partial Fractions'), true);
});

test('builds longitudinal memory summary scoped strictly to subject', () => {
  const memory = buildLongitudinalMemory(SEED_PAPERS, 'A Maths');
  assert.equal(memory.subjectScope, 'A Maths');
  assert.equal(memory.totalPapersGraded, 2);
  assert.equal(memory.recentScores.length, 2);
  assert.ok(
    memory.recurringWeaknesses.every((w) => w.chapter !== 'Vectors in Two Dimensions'),
    'A Maths longitudinal memory must not leak E Maths chapters'
  );
});

test('sanitizes graded paper payload to enforce Firestore blueprint bounds', () => {
  const hugeBreakdown = Array.from({ length: 75 }, (_, i) => ({
    qNumber: `Q${i + 1}`,
    topic: 'A'.repeat(200),
    marksAwarded: 999,
    maxMarks: 10,
    isCorrect: false,
    mistakeType: normalizeMistakeType('algebraic slip', false),
    handwritingObservation: 'B'.repeat(800),
    whyItHappened: 'C'.repeat(1500),
    targetedCorrection: 'D'.repeat(1500),
  }));

  const sanitized = sanitizeGradedPaperPayload(
    {
      title: 'T'.repeat(250),
      subject: 'A Maths',
      fileName: 'F'.repeat(250),
      marksAwarded: 120,
      maxMarks: 90,
      percentage: 133,
      questionBreakdown: hugeBreakdown,
    },
    'uid_123'
  );

  assert.equal(sanitized.title.length, 200);
  assert.equal(sanitized.fileName.length, 180);
  assert.equal(sanitized.marksAwarded, 90);
  assert.equal(sanitized.percentage, 100);
  assert.equal(sanitized.questionBreakdown.length, 60);
  assert.equal(buildPaperSignature(SEED_PAPERS, 'E Maths'), 'E Maths:3:seed_emath_01:78');
});

test('buildLocalOverallFeedback aggregates real weak chapters and habits from graded papers', async () => {
  const { buildLocalOverallFeedback } = await import('./analytics');
  const metrics = calculateReadinessMetrics(SEED_PAPERS, 'Combined');
  const memorySummary = buildLongitudinalMemory(SEED_PAPERS, 'Combined');
  const feedback = buildLocalOverallFeedback({
    filter: 'Combined',
    papers: SEED_PAPERS,
    metrics,
    memorySummary,
  });

  assert.ok(feedback.headline.length > 15);
  assert.ok(feedback.allAroundSummary.includes('5 marked papers'));
  assert.ok(feedback.topWeakChapters.length > 0);
  assert.ok(feedback.longitudinalTrends.length > 0);
  assert.ok(feedback.studyPlan.length > 0);
});

