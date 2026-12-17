import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Info,
  Loader2,
  RefreshCw,
  Target,
  Upload,
} from 'lucide-react';
import {
  calculateAveragePaperPercentage,
  countQuestionsForReview,
  formatMarksFraction,
  getPaperPercentage,
  getReadinessBandLabel,
  getSubjectCode,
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
  onOpenMaterialChapter: (chapterKey: string) => void;
}

function getScoreBadgeClasses(percentage: number | null): string {
  if (percentage === null) {
    return 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]';
  }
  if (percentage >= 75) {
    return 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]';
  }
  if (percentage >= 50) {
    return 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]';
  }
  return 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]';
}

function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '—';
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

  return list.slice(0, 6).map((item) => {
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
      className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16 space-y-8"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      {/* Cold-start friendly status banner */}
      <div
        role="status"
        aria-live="polite"
        className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3.5 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Loader2
            className="w-4 h-4 animate-spin text-[var(--color-accent-ink)] shrink-0"
            aria-hidden="true"
          />
          <p className="text-[13px] text-[var(--color-fg)] leading-snug">
            {isWakingUp
              ? 'Waking up the marking server — the first request after sleep can take up to 60 seconds.'
              : 'Loading your papers and readiness…'}
          </p>
        </div>
        {elapsedSeconds >= 3 && (
          <span className="shrink-0 font-mono text-[12px] text-[var(--color-muted)] tabular-nums">
            {formatElapsed(elapsedSeconds)}
          </span>
        )}
      </div>

      {/* Hero skeleton (static blocks, no shimmer per design system) */}
      <div className="space-y-4">
        <div className="h-5 w-48 rounded-[6px] bg-[var(--color-skeleton)]" />
        <div className="h-3.5 w-32 rounded-[6px] bg-[var(--color-skeleton)]" />
        <div className="h-16 w-52 rounded-[10px] bg-[var(--color-skeleton)]" />
        <div className="h-2 w-full rounded-full bg-[var(--color-skeleton)] mt-5" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-[88px] rounded-[12px] bg-[var(--color-skeleton)]"
            />
          ))}
        </div>
      </div>

      {/* Weak chapters skeleton */}
      <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-7 space-y-4">
        <div className="h-5 w-36 rounded-[6px] bg-[var(--color-skeleton)]" />
        <div className="space-y-3 pt-1">
          <div className="h-4 w-2/3 rounded-[6px] bg-[var(--color-skeleton)]" />
          <div className="h-4 w-1/2 rounded-[6px] bg-[var(--color-skeleton)]" />
          <div className="h-4 w-3/5 rounded-[6px] bg-[var(--color-skeleton)]" />
        </div>
      </div>

      {/* Logged papers skeleton */}
      <div className="space-y-4">
        <div className="h-6 w-36 rounded-[6px] bg-[var(--color-skeleton)]" />
        <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 space-y-5">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="grid grid-cols-12 gap-4 items-center">
              <div className="col-span-6 h-3.5 rounded-[6px] bg-[var(--color-skeleton)]" />
              <div className="col-span-2 h-3.5 rounded-[6px] bg-[var(--color-skeleton)]" />
              <div className="col-span-2 h-3.5 rounded-[6px] bg-[var(--color-skeleton)]" />
              <div className="col-span-2 h-3.5 rounded-[6px] bg-[var(--color-skeleton)]" />
            </div>
          ))}
        </div>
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

  if (loadingPapers) {
    return <DashboardLoadingSkeletons />;
  }

  // Connection recovery state when initial papers fetch failed
  if (totalPapersCount === 0 && loadError) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
        <div className="mb-8">
          <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[var(--color-fg)]">
            Welcome, {userName}
          </h1>
          <p className="text-[14px] text-[var(--color-muted)] mt-1">
            We couldn&apos;t load your papers from the marking server yet.
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] px-6 py-14 sm:py-16 text-center">
          <span
            className="mx-auto w-11 h-11 rounded-full bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)] inline-flex items-center justify-center mb-5"
            aria-hidden="true"
          >
            <AlertCircle className="w-5 h-5" strokeWidth={1.7} />
          </span>

          <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--color-fg)]">
            Couldn&apos;t reach the marking server
          </h2>
          <p className="text-[14px] text-[var(--color-muted)] mt-2 max-w-[420px] mx-auto leading-relaxed">
            {loadError}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] px-6 min-h-[44px] text-[14px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" strokeWidth={1.7} />
                Try again
              </button>
            )}
            <button
              type="button"
              onClick={onNavigateUpload}
              className="inline-flex items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] px-5 min-h-[44px] text-[14px] font-medium text-[var(--color-fg)] transition-colors cursor-pointer"
            >
              Upload a paper
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Empty state when no papers have been logged yet across all subjects
  if (totalPapersCount === 0) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
        <div className="mb-8">
          <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[var(--color-fg)]">
            Welcome, {userName}
          </h1>
          <p className="text-[14px] text-[var(--color-muted)] mt-1">
            Mark a full paper to see your readiness for the 2027 SEC.
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] px-6 py-16 sm:py-20 text-center">
          <div className="inline-flex items-center gap-2.5 mb-6" aria-hidden="true">
            <span className="w-10 h-10 rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] flex items-center justify-center">
              <Upload className="w-4 h-4" strokeWidth={1.6} />
            </span>
            <span className="w-10 h-10 rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] flex items-center justify-center">
              <Check className="w-4 h-4" strokeWidth={1.8} />
            </span>
            <span className="w-10 h-10 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] flex items-center justify-center">
              <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
            </span>
          </div>

          <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--color-fg)]">
            No papers yet
          </h2>
          <p className="text-[14px] text-[var(--color-muted)] mt-2 max-w-[380px] mx-auto leading-relaxed">
            Upload an E-Math or A-Math paper you&apos;ve finished. We&apos;ll mark it and track your readiness.
          </p>

          <div className="mt-7">
            <button
              type="button"
              onClick={onNavigateUpload}
              className="inline-flex items-center justify-center rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] px-6 min-h-[44px] text-[14px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              Upload your first paper
            </button>
          </div>

          <p className="text-[12px] text-[var(--color-muted)] mt-4">
            PDFs and photos up to 14 MB total. Handwritten scans and iPad exports both work.
          </p>
        </div>
      </div>
    );
  }

  const readiness = stats?.readiness ?? null;
  const paperCount = stats?.paperCount ?? papers.length;
  const readinessBarWidth =
    readiness === null ? 0 : Math.max(4, Math.min(100, readiness));

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16 space-y-8 sm:space-y-9">
      {/* Hero Readiness Block */}
      <section aria-label="Exam readiness summary">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[20px] font-medium tracking-[-0.015em] text-[var(--color-fg)]">
              Welcome back, {userName}
            </p>
            <p className="text-[13px] text-[var(--color-muted)] mt-0.5">
              Readiness for the 2027 SEC
            </p>

            {/* Subject Filter Chips */}
            <div
              className="mt-3 flex flex-wrap items-center gap-2"
              role="tablist"
              aria-label="Filter readiness by subject"
            >
              {(
                [
                  { id: 'Combined', label: 'All subjects' },
                  { id: 'E Maths', label: 'K310 E-Math' },
                  { id: 'A Maths', label: 'K341 A-Math' },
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
                    className={`inline-flex items-center rounded-full px-3.5 min-h-[34px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]'
                        : 'bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-col items-start sm:flex-row sm:items-center gap-2.5 sm:gap-3">
              {loadingStats && stats === null ? (
                <div className="h-14 w-48 rounded-[10px] bg-[var(--color-skeleton)]" />
              ) : readiness !== null ? (
                <>
                  <span className="text-[48px] sm:text-[68px] font-semibold tracking-[-0.03em] leading-none text-[var(--color-fg)] tabular-nums">
                    {readiness.toFixed(1)}%
                  </span>

                  <div className="flex items-center gap-2 relative" ref={tooltipRef}>
                    <span className="inline-flex items-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] px-3 py-1 text-[12px] font-medium">
                      {getReadinessBandLabel(readiness)}
                    </span>

                    <button
                      type="button"
                      onClick={() => setTooltipOpen((prev) => !prev)}
                      aria-label="How readiness is calculated"
                      aria-expanded={tooltipOpen}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
                    >
                      <Info className="w-4 h-4" strokeWidth={1.6} />
                    </button>

                    {tooltipOpen && (
                      <div
                        role="tooltip"
                        className="tp-animate-fade absolute left-0 top-9 z-30 w-[290px] sm:w-[320px] rounded-[12px] bg-[var(--color-fg)] text-[var(--color-on-fg)] px-4 py-3 text-[13px] leading-relaxed tp-shadow-soft"
                      >
                        Readiness is calculated from your completed full papers for the selected subject scope.
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2 relative" ref={tooltipRef}>
                  <p className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] leading-snug text-[var(--color-fg)]">
                    Mark a full paper to see your readiness
                  </p>
                  <button
                    type="button"
                    onClick={() => setTooltipOpen((prev) => !prev)}
                    aria-label="How readiness is calculated"
                    aria-expanded={tooltipOpen}
                    className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
                  >
                    <Info className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                  {tooltipOpen && (
                    <div
                      role="tooltip"
                      className="tp-animate-fade absolute left-0 top-9 z-30 w-[290px] sm:w-[320px] rounded-[12px] bg-[var(--color-fg)] text-[var(--color-on-fg)] px-4 py-3 text-[13px] leading-relaxed tp-shadow-soft"
                    >
                      Readiness appears once at least one full paper has confirmed marks in this subject.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateUpload}
            className="self-start inline-flex items-center justify-center gap-2 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] px-4 min-h-[42px] sm:min-h-[38px] text-[13px] font-medium text-[var(--color-fg)] transition-colors cursor-pointer shrink-0"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.6} />
            Upload a paper
          </button>
        </div>

        {/* Full-width mint readiness progress track */}
        <div
          className="mt-5 h-2 w-full rounded-full bg-[var(--color-sand-soft)] overflow-hidden"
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
          <div
            className="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-300"
            style={{ width: `${readinessBarWidth}%` }}
          />
        </div>

        {/* 4 Stat Tiles (Surface fill, no border per Cream & Mint spec) */}
        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-[12px] bg-[var(--color-surface)] px-4 py-4">
            <div className="flex items-center gap-2 text-[12px] text-[var(--color-muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-sand)]" aria-hidden="true" />
              Papers logged
            </div>
            <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums">
              {paperCount}
            </p>
          </div>

          <div className="rounded-[12px] bg-[var(--color-surface)] px-4 py-4">
            <div className="flex items-center gap-2 text-[12px] text-[var(--color-muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)]" aria-hidden="true" />
              Average
            </div>
            <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums">
              {averagePct !== null ? `${averagePct.toFixed(1)}%` : '—'}
            </p>
          </div>

          <div className="rounded-[12px] bg-[var(--color-surface)] px-4 py-4">
            <div className="flex items-center gap-2 text-[12px] text-[var(--color-muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-warning)]" aria-hidden="true" />
              Weak chapters
            </div>
            <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums">
              {weakChapterItems.length}
            </p>
          </div>

          <div className="rounded-[12px] bg-[var(--color-surface)] px-4 py-4">
            <div className="flex items-center gap-2 text-[12px] text-[var(--color-muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-ink)]" aria-hidden="true" />
              Marks to check
            </div>
            <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums">
              {reviewCount}
            </p>
          </div>
        </div>
      </section>

      {/* Weak Chapters Card (from /api/stats) */}
      <section
        aria-label="Weak chapters"
        className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 sm:p-7"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="w-7 h-7 rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Target className="w-3.5 h-3.5" strokeWidth={1.75} />
            </span>
            <h2 className="text-[14px] font-medium text-[var(--color-fg)]">Weak chapters</h2>
          </div>

          {loadingStats && (
            <Loader2
              className="w-4 h-4 animate-spin text-[var(--color-muted)]"
              aria-label="Updating stats"
            />
          )}
        </div>

        {weakChapterItems.length > 0 ? (
          <ul className="mt-4 divide-y divide-[var(--color-line)]">
            {weakChapterItems.map((item) => {
              const rowContent = (
                <div className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.code && (
                      <span className="shrink-0 rounded-[5px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-1.5 py-0.5 text-[11px] font-mono leading-none">
                        {item.code}
                      </span>
                    )}
                    <span className="text-[14px] text-[var(--color-fg)] group-hover:text-[var(--color-accent-ink)] transition-colors leading-snug truncate">
                      {item.chapter}
                    </span>
                  </div>
                  <span className="shrink-0 inline-flex items-center rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] px-2.5 py-0.5 text-[12px] font-medium tabular-nums">
                    {item.marksLost} {item.marksLost === 1 ? 'mark lost' : 'marks lost'}
                  </span>
                </div>
              );

              return (
                <li key={item.chapter}>
                  {item.materialKey ? (
                    <button
                      type="button"
                      onClick={() => onOpenMaterialChapter(item.materialKey!)}
                      className="group w-full text-left rounded-[8px] -mx-2 px-2 hover:bg-[var(--color-hover)]/50 transition-colors cursor-pointer"
                    >
                      {rowContent}
                    </button>
                  ) : (
                    <div>{rowContent}</div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 text-[14px] text-[var(--color-muted)]">
            No weak chapters flagged for this subject yet.
          </p>
        )}
      </section>

      {/* Logged Papers Section */}
      <section aria-label="Logged papers">
        <div className="flex items-baseline justify-between gap-3 mb-4">
          <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--color-fg)]">
            Logged papers
          </h2>
          <span className="text-[13px] text-[var(--color-muted)] tabular-nums">
            {papers.length} {papers.length === 1 ? 'paper' : 'papers'}
          </span>
        </div>

        {papers.length === 0 ? (
          <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] px-5 py-10 text-center">
            <p className="text-[14px] text-[var(--color-muted)]">
              No {subjectFilter === 'Combined' ? '' : `${getSubjectShortLabel(subjectFilter)} `}papers logged yet.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden sm:block rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-line)] text-[12px] font-medium text-[var(--color-muted)]">
                      <th scope="col" className="py-3.5 pl-5 pr-4 font-medium">
                        Paper
                      </th>
                      <th scope="col" className="py-3.5 px-3 font-medium">
                        Subject
                      </th>
                      <th scope="col" className="py-3.5 px-3 font-medium">
                        Type
                      </th>
                      <th scope="col" className="py-3.5 px-3 font-medium">
                        Date
                      </th>
                      <th scope="col" className="py-3.5 px-3 font-medium text-right">
                        Marks
                      </th>
                      <th scope="col" className="py-3.5 pl-3 pr-5 font-medium text-right">
                        Score
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-line)]">
                    {papers.map((paper) => {
                      const meta = inferPaperMetadata(paper);
                      const subjectCode = getSubjectCode(paper.subject);
                      const subjectShort = getSubjectShortLabel(paper.subject);
                      const pct = getPaperPercentage(paper);
                      const unscoredCount = paper.unscored ?? 0;
                      const questionCount = paper.questions.length;
                      const hasReviewFlag = paper.questions.some((q) => q.review);

                      return (
                        <tr
                          key={paper.id}
                          onClick={() => onSelectPaper(paper)}
                          className="group hover:bg-[var(--color-hover)]/45 transition-colors cursor-pointer"
                        >
                          <td className="py-4 pl-5 pr-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectPaper(paper);
                                }}
                                className="text-left text-[14px] font-medium text-[var(--color-fg)] group-hover:text-[var(--color-accent-ink)] transition-colors cursor-pointer"
                              >
                                {paper.title}
                              </button>
                              {unscoredCount === 0 && hasReviewFlag && (
                                <span className="inline-flex items-center rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] px-2 py-0.5 text-[11px] font-medium">
                                  Check marks
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-2 text-[13px] text-[var(--color-fg)]">
                              <span className="rounded-[5px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-1.5 py-0.5 text-[11px] font-mono leading-none">
                                {subjectCode}
                              </span>
                              <span>{subjectShort}</span>
                            </span>
                          </td>
                          <td className="py-4 px-3 whitespace-nowrap">
                            <span className="inline-flex items-center rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-2.5 py-0.5 text-[12px] font-medium">
                              {meta.paperType}
                            </span>
                          </td>
                          <td className="py-4 px-3 whitespace-nowrap text-[13px] text-[var(--color-muted)] tabular-nums">
                            {formatShortDate(paper.createdAt)}
                          </td>
                          <td className="py-4 px-3 whitespace-nowrap text-right text-[13px] text-[var(--color-muted)] tabular-nums">
                            {formatMarksFraction(paper.marks, paper.max)}
                          </td>
                          <td className="py-4 pl-3 pr-5 whitespace-nowrap text-right">
                            <div className="inline-flex flex-col items-end">
                              <span
                                className={`inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums ${getScoreBadgeClasses(
                                  pct
                                )}`}
                              >
                                {pct !== null
                                  ? `${pct.toFixed(1)}%`
                                  : paper.marks === null
                                    ? '?'
                                    : formatMarksFraction(paper.marks, paper.max)}
                              </span>
                              {unscoredCount > 0 && (
                                <span className="text-[11px] text-[var(--color-warning-ink)] mt-0.5">
                                  {unscoredCount} of {questionCount} questions need checking
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Stacked Paper Cards */}
            <div className="sm:hidden space-y-3">
              {papers.map((paper) => {
                const meta = inferPaperMetadata(paper);
                const subjectCode = getSubjectCode(paper.subject);
                const pct = getPaperPercentage(paper);
                const unscoredCount = paper.unscored ?? 0;
                const questionCount = paper.questions.length;
                const hasReviewFlag = paper.questions.some((q) => q.review);

                return (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => onSelectPaper(paper)}
                    className="w-full text-left rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 hover:bg-[var(--color-hover)]/45 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-[15px] font-medium text-[var(--color-fg)] leading-snug">
                        {paper.title}
                      </span>
                      <div className="shrink-0 flex flex-col items-end">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums ${getScoreBadgeClasses(
                            pct
                          )}`}
                        >
                          {pct !== null
                            ? `${pct.toFixed(1)}%`
                            : paper.marks === null
                              ? '?'
                              : formatMarksFraction(paper.marks, paper.max)}
                        </span>
                        {unscoredCount > 0 && (
                          <span className="text-[11px] text-[var(--color-warning-ink)] mt-0.5 text-right">
                            {unscoredCount} of {questionCount} questions need checking
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 text-[12px] text-[var(--color-muted)]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="rounded-[5px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-1.5 py-0.5 text-[11px] font-mono leading-none">
                          {subjectCode}
                        </span>
                        <span>
                          {meta.paperType} · {formatShortDate(paper.createdAt)}
                        </span>
                        {unscoredCount === 0 && hasReviewFlag && (
                          <span className="rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] px-2 py-0.5 text-[11px] font-medium">
                            Check marks
                          </span>
                        )}
                      </div>
                      <span className="tabular-nums shrink-0">
                        {formatMarksFraction(paper.marks, paper.max)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
