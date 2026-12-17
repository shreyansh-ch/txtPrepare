import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Info, Loader2, Plus, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT, SPRING_GENTLE, SPRING_SNAPPY } from '../components/motionPresets';
import {
  calculateAveragePaperPercentage,
  countQuestionsForReview,
  formatMarksFraction,
  getPaperPercentage,
  getReadinessBandLabel,
  getSubjectShortLabel,
  inferPaperMetadata,
  matchCanonicalChapter,
  type MathSubject,
  type Paper,
  type StatsResponse,
  type SubjectFilter,
} from '../../backend';

interface DashboardPageProps {
  userName: string;
  papers: Paper[];
  totalPapersCount: number;
  stats: StatsResponse | null;
  subjectFilter: SubjectFilter;
  onChangeSubjectFilter: (filter: SubjectFilter) => void;
  loadingPapers: boolean;
  loadingStats: boolean;
  loadError?: string | null;
  onRetry?: () => void;
  onSelectPaper: (paper: Paper) => void;
  onNavigateUpload: () => void;
  onNavigateMaterial: () => void;
  onOpenMaterialChapter: (chapterKey: string) => void;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Morning';
  if (hour < 18) return 'Afternoon';
  return 'Evening';
}

function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Recently';
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

interface WeakChapterItem {
  chapter: string;
  marksLost: number;
  code: 'K310' | 'K341' | null;
  materialKey: string | null;
}

function resolveWeakChapters(
  stats: StatsResponse | null,
  subjectFilter: SubjectFilter
): WeakChapterItem[] {
  const list = stats?.weakChapters ?? [];
  const preferredSubjects: MathSubject[] =
    subjectFilter === 'E Maths'
      ? ['E Maths', 'A Maths']
      : subjectFilter === 'A Maths'
        ? ['A Maths', 'E Maths']
        : ['A Maths', 'E Maths'];

  return list.slice(0, 4).map((item) => {
    for (const subj of preferredSubjects) {
      const matched = matchCanonicalChapter(item.chapter, subj);
      if (matched) {
        return {
          chapter: item.chapter,
          marksLost: item.marksLost,
          code: matched.code,
          materialKey: `${matched.code}::${matched.name}`,
        };
      }
    }
    return {
      chapter: item.chapter,
      marksLost: item.marksLost,
      code: null,
      materialKey: null,
    };
  });
}

interface PaperCardTag {
  label: string;
  tone: 'well' | 'coral' | 'taupe' | 'red';
}

function buildPaperCardTags(paper: Paper): PaperCardTag[] {
  const tags: PaperCardTag[] = [];
  const meta = inferPaperMetadata(paper);
  const unscoredCount = paper.unscored ?? 0;
  const totalQ = paper.questions.length;

  if (unscoredCount > 0 && totalQ > 0) {
    tags.push({
      label: `${unscoredCount} of ${totalQ} need checking`,
      tone: 'coral',
    });
  }

  // Group chapter stats for factual strong / weak tags
  const chapterMap = new Map<
    string,
    { earned: number; max: number; lost: number; wrongSteps: number }
  >();
  for (const q of paper.questions) {
    const ch = q.chapter.trim();
    if (!ch) continue;
    const entry = chapterMap.get(ch) ?? { earned: 0, max: 0, lost: 0, wrongSteps: 0 };
    if (q.marks !== null && q.max !== null && q.max > 0) {
      entry.earned += q.marks;
      entry.max += q.max;
      entry.lost += Math.max(0, q.max - q.marks);
    }
    entry.wrongSteps += q.stepChecks.filter((c) => c === 'wrong').length;
    chapterMap.set(ch, entry);
  }

  const shortenChapter = (raw: string): string => {
    const firstPart = raw.split(',')[0].trim();
    return firstPart.length > 22 ? `${firstPart.slice(0, 20).trim()}…` : firstPart;
  };

  // Strong chapter tag (only if no unscored warning taking the lead slot)
  if (unscoredCount === 0) {
    for (const [ch, st] of chapterMap.entries()) {
      if (st.max > 0 && st.lost === 0 && st.wrongSteps === 0) {
        tags.push({ label: `${shortenChapter(ch)} strong`, tone: 'well' });
        break;
      }
    }
  }

  // Weakest chapter tag
  let worstChapter: { name: string; lost: number } | null = null;
  for (const [ch, st] of chapterMap.entries()) {
    if (st.lost > 0 && (!worstChapter || st.lost > worstChapter.lost)) {
      worstChapter = { name: ch, lost: st.lost };
    }
  }
  if (worstChapter) {
    tags.push({
      label: `${shortenChapter(worstChapter.name)}: ${worstChapter.lost} ${
        worstChapter.lost === 1 ? 'mark' : 'marks'
      }`,
      tone: unscoredCount > 0 ? 'red' : 'coral',
    });
  }

  tags.push({ label: meta.paperType, tone: 'taupe' });

  const firstReviewQ = paper.questions.find((q) => q.review);
  if (firstReviewQ) {
    tags.push({
      label: `${firstReviewQ.q}: check this mark`,
      tone: 'red',
    });
  }

  return tags;
}

function DashboardLoadingSkeletons() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const isWakingUp = elapsedSeconds >= 4;

  return (
    <div
      className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16 space-y-7"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      <div
        role="status"
        aria-live="polite"
        className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Loader2
            className="w-4 h-4 animate-spin text-[var(--color-muted)] shrink-0"
            aria-hidden="true"
          />
          <p className="text-[13px] text-[var(--color-fg)] leading-snug">
            {isWakingUp
              ? 'Waking up the marking server — the first request after sleep can take up to 60 seconds.'
              : 'Loading your papers and readiness…'}
          </p>
        </div>
        {elapsedSeconds >= 3 && (
          <span className="shrink-0 text-[12px] text-[var(--color-muted)] tabular-nums">
            {formatElapsed(elapsedSeconds)}
          </span>
        )}
      </div>

      {/* Greeting skeleton */}
      <div className="space-y-2">
        <div className="h-7 w-52 rounded-[8px] bg-[var(--color-sunk)]" />
        <div className="h-4 w-72 rounded-[6px] bg-[var(--color-sunk)]" />
      </div>

      {/* Top 2-col skeleton (static blocks, no shimmer) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 space-y-5">
          <div className="h-3.5 w-20 rounded-[6px] bg-[var(--color-sunk)]" />
          <div className="h-12 w-40 rounded-[8px] bg-[var(--color-sunk)]" />
          <div className="h-2 w-full rounded-full bg-[var(--color-sunk)]" />
          <div className="flex gap-6 pt-1">
            <div className="h-3.5 w-20 rounded-[6px] bg-[var(--color-sunk)]" />
            <div className="h-3.5 w-24 rounded-[6px] bg-[var(--color-sunk)]" />
            <div className="h-3.5 w-24 rounded-[6px] bg-[var(--color-sunk)]" />
          </div>
        </div>
        <div className="lg:col-span-4 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 space-y-3.5">
          <div className="h-4 w-32 rounded-[6px] bg-[var(--color-sunk)]" />
          <div className="h-3.5 w-full rounded-[6px] bg-[var(--color-sunk)]" />
          <div className="h-3.5 w-5/6 rounded-[6px] bg-[var(--color-sunk)]" />
          <div className="h-3.5 w-2/3 rounded-[6px] bg-[var(--color-sunk)]" />
        </div>
      </div>

      {/* 2-col paper card skeletons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 space-y-4"
          >
            <div className="flex justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-2/3 rounded-[6px] bg-[var(--color-sunk)]" />
                <div className="h-3 w-1/2 rounded-[6px] bg-[var(--color-sunk)]" />
              </div>
              <div className="h-7 w-20 rounded-[6px] bg-[var(--color-sunk)]" />
            </div>
            <div className="flex gap-2">
              <div className="h-6 w-28 rounded-[8px] bg-[var(--color-sunk)]" />
              <div className="h-6 w-24 rounded-[8px] bg-[var(--color-sunk)]" />
            </div>
            <div className="h-9 w-28 rounded-[8px] bg-[var(--color-sunk)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  userName,
  papers,
  totalPapersCount,
  stats,
  subjectFilter,
  onChangeSubjectFilter,
  loadingPapers,
  loadingStats,
  loadError = null,
  onRetry,
  onSelectPaper,
  onNavigateUpload,
  onNavigateMaterial,
  onOpenMaterialChapter,
}) => {
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tooltipOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (tooltipRef.current && !tooltipRef.current.contains(event.target as Node)) {
        setTooltipOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTooltipOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [tooltipOpen]);

  const weakChapterItems = useMemo(
    () => resolveWeakChapters(stats, subjectFilter),
    [stats, subjectFilter]
  );

  const averagePct = useMemo(() => calculateAveragePaperPercentage(papers), [papers]);
  const reviewCount = useMemo(() => countQuestionsForReview(papers), [papers]);
  const greeting = getTimeGreeting();

  if (loadingPapers) {
    return <DashboardLoadingSkeletons />;
  }

  // Connection recovery state when initial papers fetch failed
  if (totalPapersCount === 0 && loadError) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16 space-y-7">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] leading-tight">
            Welcome, {userName}.
          </h1>
          <p className="text-[15px] text-[var(--color-muted)] mt-1">
            We couldn&apos;t load your papers from the marking server yet.
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-7 sm:p-9 space-y-5">
          <div className="flex items-start gap-3.5">
            <span
              className="w-10 h-10 rounded-[8px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <AlertCircle className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <div className="space-y-1">
              <h2 className="text-[18px] font-semibold text-[var(--color-fg)]">
                Couldn&apos;t reach the marking server
              </h2>
              <p className="text-[14px] text-[var(--color-muted)] max-w-[520px] leading-relaxed">
                {loadError}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] px-5 h-[44px] text-[14px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" strokeWidth={1.7} />
                Try again
              </button>
            )}
            <button
              type="button"
              onClick={onNavigateUpload}
              className="inline-flex items-center justify-center rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] px-5 h-[44px] text-[14px] font-medium text-[var(--color-fg)] transition-colors cursor-pointer"
            >
              Upload a paper
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Empty state when no papers have been logged yet
  if (totalPapersCount === 0) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16 space-y-7">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] leading-tight">
            Welcome, {userName}.
          </h1>
          <p className="text-[15px] text-[var(--color-muted)] mt-1">
            Let&apos;s find out where you stand.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: EASE_OUT }}
          className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-9 grid grid-cols-1 md:grid-cols-12 gap-8 items-center"
        >
          <div className="md:col-span-6 space-y-4">
            <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.015em] text-[var(--color-fg)]">
              Your first paper is the hardest part
            </h2>
            <p className="text-[14.5px] text-[var(--color-muted)] leading-[1.65]">
              Pick any E Maths or A Maths paper you&apos;ve finished, even one you&apos;re not proud
              of. We&apos;ll mark it and give you a readiness score to start from.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onNavigateUpload}
                className="tm-press inline-flex items-center justify-center rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] px-5 h-[44px] text-[14px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                Upload your first paper
              </button>
            </div>
            <p className="text-[12.5px] text-[var(--color-muted)]">
              PDFs and photos up to 14 MB total. Handwritten scans and iPad exports both work.
            </p>
          </div>

          <div className="md:col-span-6" aria-hidden="true">
            <div className="rounded-[12px] border border-dashed border-[var(--color-line)] bg-[var(--color-sunk)] p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2.5 flex-1">
                  <div className="h-3.5 w-36 rounded-[6px] bg-[var(--color-line)]" />
                  <div className="h-3 w-24 rounded-[6px] bg-[var(--color-line)]/70" />
                </div>
                <span className="text-[24px] font-semibold text-[var(--color-muted)] tabular-nums leading-none">
                  — / —
                </span>
              </div>
              <div className="flex gap-2">
                <div className="h-7 w-24 rounded-[8px] bg-[var(--color-line)]/75" />
                <div className="h-7 w-20 rounded-[8px] bg-[var(--color-line)]/75" />
              </div>
              <p className="text-[13px] text-[var(--color-muted)]">
                Your first marked paper shows up here.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  const readiness = stats?.readiness ?? null;
  const paperCount = stats?.paperCount ?? papers.length;
  const readinessBarWidth =
    readiness === null ? 0 : Math.max(4, Math.min(100, readiness));

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16 space-y-8">
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
      >
        <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] leading-tight">
          {greeting}, {userName}.
        </h1>
        <p className="text-[15px] text-[var(--color-muted)] mt-1">
          Here&apos;s where you stand for the 2027 SEC.
        </p>
      </motion.div>

      {/* Top 2-col Readiness + Weak Chapters */}
      <section aria-label="Exam readiness summary" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Readiness Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.04, ease: EASE_OUT }}
          className="lg:col-span-8 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-medium text-[var(--color-muted)]">Readiness</span>

            <div className="relative" ref={tooltipRef}>
              <button
                type="button"
                onClick={() => setTooltipOpen((prev) => !prev)}
                aria-label="How readiness is calculated"
                aria-expanded={tooltipOpen}
                className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
              >
                <Info className="w-4 h-4" strokeWidth={1.7} />
              </button>

              <AnimatePresence>
                {tooltipOpen && (
                  <motion.div
                    role="tooltip"
                    initial={{ opacity: 0, scale: 0.94, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={SPRING_GENTLE}
                    className="origin-top-right tm-shadow-menu absolute right-0 top-9 z-30 w-[270px] sm:w-[300px] rounded-[10px] bg-[#2B4570] text-white px-4 py-3 text-[13px] leading-relaxed"
                  >
                    Readiness is calculated from your completed full papers for the selected subject
                    scope.
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3 flex-wrap">
              {loadingStats && stats === null ? (
                <div className="h-12 w-40 rounded-[8px] bg-[var(--color-sunk)]" />
              ) : readiness !== null ? (
                <>
                  <motion.span
                    key={readiness.toFixed(1)}
                    initial={{ opacity: 0.65, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, ease: EASE_OUT }}
                    className="text-[44px] sm:text-[54px] font-semibold tracking-[-0.03em] leading-none text-[var(--color-fg)] tabular-nums"
                  >
                    {readiness.toFixed(1)}%
                  </motion.span>
                  <span className="inline-flex items-center rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] px-3 py-1 text-[12.5px] font-medium">
                    {getReadinessBandLabel(readiness)}
                  </span>
                </>
              ) : (
                <p className="text-[20px] sm:text-[24px] font-semibold tracking-[-0.015em] leading-snug text-[var(--color-fg)]">
                  Mark a full paper to see your readiness
                </p>
              )}
            </div>

            <div
              className="h-2 w-full rounded-full bg-[var(--color-sunk)] overflow-hidden"
              role="progressbar"
              aria-valuenow={readiness !== null ? Math.round(readiness) : 0}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={
                readiness !== null
                  ? `${readiness.toFixed(1)}%`
                  : 'Mark a full paper to see your readiness'
              }
              aria-label="2027 SEC readiness score"
            >
              <motion.div
                className="h-full rounded-full bg-[var(--color-primary)] origin-left"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: readinessBarWidth / 100 }}
                transition={{ duration: 0.65, ease: EASE_OUT }}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[var(--color-muted)] pt-1">
            <span>
              Papers{' '}
              <strong className="font-semibold text-[var(--color-fg)] tabular-nums ml-1">
                {paperCount}
              </strong>
            </span>
            <span>
              Average{' '}
              <strong className="font-semibold text-[var(--color-fg)] tabular-nums ml-1">
                {averagePct !== null ? `${averagePct.toFixed(1)}%` : '—'}
              </strong>
            </span>
            <span>
              Marks to check{' '}
              <strong className="font-semibold text-[var(--color-fg)] tabular-nums ml-1">
                {reviewCount}
              </strong>
            </span>
          </div>
        </motion.div>

        {/* Weak Chapters Coral Panel */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.1, ease: EASE_OUT }}
          className="lg:col-span-4 rounded-[12px] bg-[var(--color-weak-panel)] border border-[var(--color-weak-panel-border)] p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-[var(--color-coral-ink)]">
                Weak chapters
              </h2>
              {loadingStats && (
                <Loader2
                  className="w-3.5 h-3.5 animate-spin text-[var(--color-coral-ink)]"
                  aria-label="Updating stats"
                />
              )}
            </div>

            <p className="text-[13px] text-[var(--color-coral-ink)]/85 leading-snug">
              Where you lost the most marks across your {paperCount}{' '}
              {paperCount === 1 ? 'paper' : 'papers'}.
            </p>

            {weakChapterItems.length > 0 ? (
              <ul className="divide-y divide-[var(--color-coral-ink)]/15 pt-1">
                {weakChapterItems.map((item) => {
                  const row = (
                    <div className="py-2.5 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        {item.code && (
                          <span className="shrink-0 rounded-[6px] border border-[var(--color-line)] bg-[var(--color-surface)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-muted)] leading-none">
                            {item.code}
                          </span>
                        )}
                        <span className="text-[13.5px] font-medium text-[var(--color-fg)] truncate">
                          {item.chapter}
                        </span>
                      </div>
                      <span className="shrink-0 text-[13.5px] font-semibold text-[var(--color-red-ink)] tabular-nums">
                        −{item.marksLost}
                      </span>
                    </div>
                  );

                  return (
                    <li key={item.chapter}>
                      {item.materialKey ? (
                        <button
                          type="button"
                          onClick={() => onOpenMaterialChapter(item.materialKey!)}
                          className="w-full text-left hover:translate-x-0.5 hover:opacity-85 transition-[transform,opacity] duration-150 cursor-pointer"
                        >
                          {row}
                        </button>
                      ) : (
                        row
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-[13px] text-[var(--color-coral-ink)]/80 pt-1">
                No weak chapters flagged for this subject yet.
              </p>
            )}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={onNavigateMaterial}
              className="tm-press text-[13px] font-semibold text-[var(--color-coral-ink)] underline underline-offset-[4px] decoration-[var(--color-coral-ink)]/45 hover:decoration-[var(--color-coral-ink)] transition-colors cursor-pointer"
            >
              See these chapters in Material
            </button>
          </div>
        </motion.div>
      </section>

      {/* Your Papers Section */}
      <section aria-label="Your papers" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--color-fg)]">
              Your papers
            </h2>
            <span className="text-[13px] text-[var(--color-muted)] tabular-nums">
              {papers.length} {papers.length === 1 ? 'paper' : 'papers'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Subject Segmented Filter */}
            <div
              role="tablist"
              aria-label="Filter papers by subject"
              className="inline-flex p-1 rounded-[8px] bg-[var(--color-sunk)]"
            >
              {(
                [
                  { id: 'Combined', label: 'All' },
                  { id: 'E Maths', label: 'E Maths' },
                  { id: 'A Maths', label: 'A Maths' },
                ] as const
              ).map((tab) => {
                const active = subjectFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onChangeSubjectFilter(tab.id)}
                    className={`relative h-[34px] px-3 rounded-[6px] text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'text-[var(--color-fg)]'
                        : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="dashboard-subject-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-[6px] bg-[var(--color-surface)] shadow-[0_1px_2px_rgba(43,69,112,0.08)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onNavigateUpload}
              className="tm-press inline-flex items-center justify-center gap-1.5 h-[42px] px-4 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[13.5px] font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>Upload a paper</span>
            </button>
          </div>
        </div>

        {papers.length === 0 ? (
          <motion.div
            key="empty-filtered"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] px-5 py-10 text-center"
          >
            <p className="text-[14px] text-[var(--color-muted)]">
              No {subjectFilter === 'Combined' ? '' : `${getSubjectShortLabel(subjectFilter)} `}
              papers logged yet.
            </p>
          </motion.div>
        ) : (
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence mode="popLayout">
              {papers.map((paper, idx) => {
                const pct = getPaperPercentage(paper);
                const unscoredCount = paper.unscored ?? 0;
                const questionCount = paper.questions.length;
                const markedCount = Math.max(0, questionCount - unscoredCount);
                const tags = buildPaperCardTags(paper);

                return (
                  <motion.article
                    key={paper.id}
                    layout="position"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    whileHover={{ y: -2 }}
                    transition={{
                      opacity: { duration: 0.26, delay: Math.min(idx, 6) * 0.035, ease: EASE_OUT },
                      y: { duration: 0.26, delay: Math.min(idx, 6) * 0.035, ease: EASE_OUT },
                      layout: { duration: 0.26, ease: EASE_OUT },
                    }}
                    className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--color-muted)]/45 transition-colors"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="text-[15.5px] font-semibold text-[var(--color-fg)] leading-snug break-words">
                            {paper.title}
                          </h3>
                          <p className="text-[12.5px] text-[var(--color-muted)] mt-0.5 tabular-nums">
                            Marked {formatShortDate(paper.createdAt)}
                            {questionCount > 0 &&
                              (unscoredCount > 0
                                ? `, ${markedCount} of ${questionCount} questions marked`
                                : `, ${questionCount} ${questionCount === 1 ? 'question' : 'questions'}`)}
                          </p>
                        </div>

                        <span className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums shrink-0 leading-none">
                          {formatMarksFraction(paper.marks, paper.max)}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {tags.map((tag, tagIdx) => {
                          const cls =
                            tag.tone === 'well'
                              ? 'bg-[var(--color-well-soft)] text-[var(--color-well-ink)]'
                              : tag.tone === 'coral'
                                ? 'bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)]'
                                : tag.tone === 'red'
                                  ? 'bg-[var(--color-red-soft)] text-[var(--color-red-ink)]'
                                  : 'bg-[var(--color-taupe-soft)] text-[var(--color-taupe-ink)]';
                          return (
                            <span
                              key={`${tag.label}-${tagIdx}`}
                              className={`inline-flex items-center px-2.5 py-1 rounded-[8px] text-[12px] font-medium ${cls}`}
                            >
                              {tag.label}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => onSelectPaper(paper)}
                        className="tm-press inline-flex items-center justify-center h-[38px] px-4 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[13.5px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        View paper
                      </button>

                      <span className="text-[12.5px] text-[var(--color-muted)] tabular-nums">
                        {pct !== null
                          ? `${pct.toFixed(1)}%`
                          : paper.marks === null
                            ? 'Needs checking'
                            : ''}
                      </span>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </section>
    </div>
  );
};
