import type { MathSubject, Paper, PaperQuestion, PaperType, SubjectFilter } from './types';

export interface InferredPaperMeta {
  subjectCode: 'K310' | 'K341';
  subjectShort: 'E-Math' | 'A-Math';
  paperType: PaperType;
  paperNumber: string | null;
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

export function inferPaperMetadata(paper: Pick<Paper, 'title' | 'subject'>): InferredPaperMeta {
  const normalizedSubject = normalizeMathSubject(paper.subject);
  const subjectCode: 'K310' | 'K341' = normalizedSubject === 'A Maths' ? 'K341' : 'K310';
  const subjectShort: 'E-Math' | 'A-Math' = normalizedSubject === 'A Maths' ? 'A-Math' : 'E-Math';

  const lowerTitle = (paper.title || '').toLowerCase();

  let paperType: PaperType = 'School exam';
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
  }

  let paperNumber: string | null = null;
  const match = paper.title?.match(/paper\s*(\d+)/i) || paper.title?.match(/\bP([12])\b/);
  if (match) {
    paperNumber = `Paper ${match[1]}`;
  }

  return {
    subjectCode,
    subjectShort,
    paperType,
    paperNumber,
  };
}

export function filterPapersBySubject(papers: Paper[], filter: SubjectFilter): Paper[] {
  const mathOnly = papers.filter((p) => isSupportedMathSubject(p.subject));
  if (filter === 'Combined') return mathOnly;
  return mathOnly.filter((p) => normalizeMathSubject(p.subject) === filter);
}

export function getReadinessBandLabel(score: number | null): string {
  if (score === null) return 'Not yet calculated';
  if (score >= 82) return 'A1 Distinction track';
  if (score >= 74) return 'A2 Strong track';
  if (score >= 65) return 'B3–B4 Consolidating';
  if (score >= 52) return 'C5–C6 Developing';
  return 'Needs focus';
}

export function getPaperPercentage(paper: Pick<Paper, 'marks' | 'max'>): number | null {
  if (paper.marks === null || paper.max === null || paper.max <= 0) {
    return null;
  }
  return Math.max(0, Math.min(100, Math.round((paper.marks / paper.max) * 1000) / 10));
}

export function formatMarksFraction(marks: number | null, max: number | null): string {
  if (marks === null) return '?';
  if (max === null) return `${marks} / ?`;
  return `${marks} / ${max}`;
}

export function paperNeedsChecking(paper: Pick<Paper, 'marks' | 'max' | 'unscored'>): boolean {
  return paper.marks === null || paper.unscored > 0;
}

export function questionNeedsChecking(q: Pick<PaperQuestion, 'marks' | 'max'>): boolean {
  return q.marks === null;
}

export function countQuestionsForReview(papers: Paper[]): number {
  let count = 0;
  for (const paper of papers) {
    for (const q of paper.questions) {
      if (q.review || q.marks === null || q.max === null) {
        count += 1;
      }
    }
  }
  return count;
}

export function calculateAveragePaperPercentage(papers: Paper[]): number | null {
  const validPcts = papers
    .map((paper) => getPaperPercentage(paper))
    .filter((pct): pct is number => pct !== null);

  if (validPcts.length === 0) return null;
  const sum = validPcts.reduce((acc, pct) => acc + pct, 0);
  return Math.round((sum / validPcts.length) * 10) / 10;
}

export function deriveWeakChaptersFromPaper(paper: Paper): string[] {
  const chapters = new Set<string>();
  for (const q of paper.questions) {
    const trimmed = q.chapter.trim();
    if (!trimmed) continue;
    const lostMarks =
      q.marks !== null && q.max !== null && q.max > 0 ? q.marks < q.max : q.stepChecks.includes('wrong');
    if (lostMarks) {
      chapters.add(trimmed);
    }
  }
  return Array.from(chapters);
}
