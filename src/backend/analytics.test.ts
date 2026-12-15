import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLongitudinalMemory,
  buildPaperSignature,
  calculateReadinessMetrics,
  filterPapersBySubject,
  isSupportedMathSubject,
  normalizeMathSubject,
  normalizeMistakeType,
  sanitizeGradedPaperPayload,
} from './analytics';
import { SEED_PAPERS } from './seedData';
import type { GradedPaper } from './types';

function makePaper(overrides: Partial<GradedPaper>): GradedPaper {
  return {
    id: 'p_1',
    userId: 'user_1',
    title: 'Sample A Maths Paper',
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
    createdAt: '2026-12-10T10:00:00.000Z',
    ...overrides,
  };
}

test('strictly allows only E Maths and A Maths subjects', () => {
  assert.equal(isSupportedMathSubject('E Maths'), true);
  assert.equal(isSupportedMathSubject('A Maths'), true);
  assert.equal(isSupportedMathSubject('Pure Physics'), false);
  assert.equal(isSupportedMathSubject('Pure Chemistry'), false);
  assert.equal(isSupportedMathSubject('Pure Biology'), false);

  assert.equal(normalizeMathSubject('A Maths'), 'A Maths');
  assert.equal(normalizeMathSubject('a-math'), 'A Maths');
  assert.equal(normalizeMathSubject('E Maths'), 'E Maths');
  assert.equal(normalizeMathSubject('e-math'), 'E Maths');
});

test('returns empty readiness state when no papers match filter', () => {
  const empty = calculateReadinessMetrics([], 'Combined');
  assert.equal(empty.readinessScore, null);
  assert.equal(empty.paperCount, 0);
  assert.equal(empty.topChapters.length, 0);

  const aMathOnly = calculateReadinessMetrics(
    [makePaper({ subject: 'E Maths' })],
    'A Maths'
  );
  assert.equal(aMathOnly.readinessScore, null);
  assert.equal(aMathOnly.paperCount, 0);
});

test('filters papers cleanly across Combined, E Maths, and A Maths', () => {
  assert.equal(filterPapersBySubject(SEED_PAPERS, 'Combined').length, 4);
  assert.equal(filterPapersBySubject(SEED_PAPERS, 'E Maths').length, 2);
  assert.equal(filterPapersBySubject(SEED_PAPERS, 'A Maths').length, 2);
});

test('readiness score reflects positive mark trend and recurring mistake severity penalty', () => {
  const improvingPapers = [
    makePaper({
      id: 'p_new',
      percentage: 88,
      createdAt: '2026-12-12T10:00:00.000Z',
      questionBreakdown: [],
      mistakeSummary: [],
    }),
    makePaper({
      id: 'p_old',
      percentage: 72,
      createdAt: '2026-12-01T10:00:00.000Z',
      questionBreakdown: [],
      mistakeSummary: [],
    }),
  ];

  const recurringConceptualPapers = [
    makePaper({
      id: 'p_new',
      percentage: 88,
      createdAt: '2026-12-12T10:00:00.000Z',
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
      percentage: 72,
      createdAt: '2026-12-01T10:00:00.000Z',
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

  assert.equal(cleanMetrics.markTrendDelta, 16);
  assert.equal(cleanMetrics.mistakeSeverityPenalty, 0);
  assert.ok(penalizedMetrics.mistakeSeverityPenalty > 0);
  assert.ok(
    (cleanMetrics.readinessScore ?? 0) > (penalizedMetrics.readinessScore ?? 0),
    'Recurring conceptual errors across papers must lower readiness score'
  );
});

test('builds longitudinal memory summary scoped strictly to subject and ordered by frequency', () => {
  const memory = buildLongitudinalMemory(SEED_PAPERS, 'A Maths');
  assert.equal(memory.subjectScope, 'A Maths');
  assert.equal(memory.totalPapersGraded, 2);
  assert.equal(memory.recentScores.length, 2);
  assert.ok(memory.recurringWeaknesses.length >= 2);
  assert.equal(memory.recurringWeaknesses[0].occurrences, 2);
  assert.ok(
    memory.recurringWeaknesses.every(
      (w) => w.chapter !== 'Vectors' && w.chapter !== 'Circle Properties'
    ),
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
  assert.equal(sanitized.questionBreakdown[0].marksAwarded, 10);
  assert.equal(sanitized.questionBreakdown[0].topic.length, 160);
  assert.equal(sanitized.questionBreakdown[0].handwritingObservation.length, 600);
  assert.equal(sanitized.questionBreakdown[0].whyItHappened.length, 1000);
  assert.equal(buildPaperSignature(SEED_PAPERS, 'E Maths'), 'E Maths:2:seed_emath_01:79');
});
