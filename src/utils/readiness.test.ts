import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateReadinessMetrics,
  chapterMatchesWeakness,
  getVolumeConfidenceFactor,
  normalizeSubject,
  sanitizeMarkedPaperPayload,
} from './readiness';
import type { MarkedPaper, SyllabusChapter } from '../types/exam';

function makePaper(overrides: Partial<MarkedPaper>): MarkedPaper {
  return {
    id: 'paper-1',
    userId: 'user-1',
    title: 'ACS(I) Prelim 2025 Pure Physics Paper 2',
    subject: 'Pure Physics',
    paperType: 'Top-School Prelim',
    difficultyWeight: 1.2,
    questionsCorrect: 8,
    questionsWrong: 4,
    marksAwarded: 60,
    maxMarks: 80,
    percentage: 75,
    weakChapters: ['Electromagnetic Induction'],
    strictFeedback: 'Missing Faraday law keyword.',
    questionBreakdown: [],
    contextNotes: '',
    createdAt: '2026-11-10T10:00:00.000Z',
    ...overrides,
  };
}

test('returns null readiness when no papers are logged', () => {
  const metrics = calculateReadinessMetrics([]);
  assert.equal(metrics.readinessPercentage, null);
  assert.equal(metrics.paperCount, 0);
  assert.equal(metrics.confidenceFactor, 0);
});

test('dampens readiness for 1-2 papers via volume confidence factor', () => {
  const single = calculateReadinessMetrics([
    makePaper({ percentage: 80, difficultyWeight: 1.0 }),
  ]);
  assert.ok(single.readinessPercentage !== null);
  assert.ok(single.readinessPercentage < 70, 'Single paper should not report inflated 80% readiness');
  assert.ok(getVolumeConfidenceFactor(1) < getVolumeConfidenceFactor(5));
  assert.equal(getVolumeConfidenceFactor(10), 1);
});

test('applies difficulty weight boost and caps individual adjusted scores at 100%', () => {
  const topPrelim = calculateReadinessMetrics([
    makePaper({ id: '1', percentage: 75, difficultyWeight: 1.2, createdAt: '2026-11-10T10:00:00.000Z' }),
    makePaper({ id: '2', percentage: 75, difficultyWeight: 1.2, createdAt: '2026-11-11T10:00:00.000Z' }),
    makePaper({ id: '3', percentage: 75, difficultyWeight: 1.2, createdAt: '2026-11-12T10:00:00.000Z' }),
  ]);
  const worksheet = calculateReadinessMetrics([
    makePaper({ id: '1', percentage: 75, difficultyWeight: 0.85, createdAt: '2026-11-10T10:00:00.000Z' }),
    makePaper({ id: '2', percentage: 75, difficultyWeight: 0.85, createdAt: '2026-11-11T10:00:00.000Z' }),
    makePaper({ id: '3', percentage: 75, difficultyWeight: 0.85, createdAt: '2026-11-12T10:00:00.000Z' }),
  ]);
  assert.ok((topPrelim.readinessPercentage ?? 0) > (worksheet.readinessPercentage ?? 0));

  const tenPerfect = Array.from({ length: 10 }, (_, idx) =>
    makePaper({
      id: `p-${idx}`,
      percentage: 95,
      difficultyWeight: 1.25,
      createdAt: new Date(2026, 10, idx + 1).toISOString(),
    })
  );
  const capped = calculateReadinessMetrics(tenPerfect);
  assert.equal(capped.readinessPercentage, 100);
});

test('recency weighting favors more recent papers', () => {
  const improving = calculateReadinessMetrics([
    makePaper({ id: 'old', percentage: 50, difficultyWeight: 1.0, createdAt: '2026-10-01T00:00:00.000Z' }),
    makePaper({ id: 'new', percentage: 90, difficultyWeight: 1.0, createdAt: '2026-11-19T00:00:00.000Z' }),
  ]);
  const declining = calculateReadinessMetrics([
    makePaper({ id: 'old', percentage: 90, difficultyWeight: 1.0, createdAt: '2026-10-01T00:00:00.000Z' }),
    makePaper({ id: 'new', percentage: 50, difficultyWeight: 1.0, createdAt: '2026-11-19T00:00:00.000Z' }),
  ]);
  assert.ok((improving.rawWeightedAverage ?? 0) > (declining.rawWeightedAverage ?? 0));
});

test('matches syllabus chapters against logged weak_chapters flexibly without false positives', () => {
  const emInduction: SyllabusChapter = {
    id: 'phy-17',
    number: '17',
    title: 'Electromagnetic Induction',
    subject: 'Pure Physics',
    coreConcepts: [],
    keyFormulas: [],
    matchKeywords: ['faraday', 'lenz', 'transformer', 'a.c. generator'],
  };
  const staticElec: SyllabusChapter = {
    id: 'phy-13',
    number: '13',
    title: 'Static Electricity',
    subject: 'Pure Physics',
    coreConcepts: [],
    keyFormulas: [],
    matchKeywords: ['static electricity', 'electrostatics', 'charging by induction', 'electrostatic induction', 'electric field', 'earthing'],
  };
  assert.equal(chapterMatchesWeakness(emInduction, ['Electromagnetic Induction']), true);
  assert.equal(chapterMatchesWeakness(emInduction, ['Lenz Law & Transformers']), true);
  assert.equal(chapterMatchesWeakness(emInduction, ['Kinematics']), false);
  assert.equal(chapterMatchesWeakness(staticElec, ['Electromagnetic Induction']), false);
});

test('normalizes subject names and enforces Firestore blueprint payload bounds', () => {
  assert.equal(normalizeSubject('Additional Mathematics 4049'), 'A-Math');
  assert.equal(normalizeSubject('4052 Elementary Math'), 'E-Math');
  assert.equal(normalizeSubject('6092 Chemistry'), 'Pure Chemistry');

  const sanitized = sanitizeMarkedPaperPayload(
    {
      title: 'A'.repeat(260),
      subject: 'Pure Physics',
      difficultyWeight: 4.5,
      marksAwarded: 90,
      maxMarks: 80,
      weakChapters: Array.from({ length: 40 }, (_, i) => `Chapter ${i}`),
    },
    'uid_123'
  );
  assert.equal(sanitized.title.length, 200);
  assert.equal(sanitized.difficultyWeight, 1.5);
  assert.equal(sanitized.marksAwarded, 80);
  assert.equal(sanitized.weakChapters.length, 25);
});
