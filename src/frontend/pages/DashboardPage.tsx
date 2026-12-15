import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Info,
  RefreshCw,
  Target,
  Upload,
} from 'lucide-react';
import {
  getSubjectCode,
  getSubjectShortLabel,
  inferPaperMetadata,
  matchCanonicalChapter,
  type DashboardAnalytics,
  type GradedPaper,
  type MathSubject,
} from '../../backend';

interface DashboardPageProps {
  userName: string;
  analytics: DashboardAnalytics;
  loadingPapers: boolean;
  loadingFeedback: boolean;
  feedbackError: string | null;
  onRefreshFeedback: () => void;
  onSelectPaper: (paper: GradedPaper) => void;
  onNavigateUpload: () => void;
  onOpenMaterialChapter: (chapterKey: string) => void;
}

function getScoreBadgeClasses(percentage: number): string {
  if (percentage >= 75) {
    return 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]';
  }
  if (percentage >= 50) {
    return 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]';
  }
  return 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]';
}

interface PriorityChapterItem {
  code: 'K310' | 'K341';
  name: string;
  key: string;
}

function resolvePriorityChapters(analytics: DashboardAnalytics): PriorityChapterItem[] {
  const seen = new Set<string>();
  const items: PriorityChapterItem[] = [];

  const tryAdd = (rawTopic: string, preferredSubject?: MathSubject) => {
    const subjectsToTry: MathSubject[] = preferredSubject
      ? [preferredSubject, preferredSubject === 'A Maths' ? 'E Maths' : 'A Maths']
      : ['A Maths', 'E Maths'];

    for (const subj of subjectsToTry) {
      const matched = matchCanonicalChapter(rawTopic, subj);
      if (matched) {
        const key = `${matched.code}::${matched.name}`;
        if (!seen.has(key)) {
          seen.add(key);
          items.push({ code: matched.code, name: matched.name, key });
        }
        return true;
      }
    }
    return false;
  };

  // First use overallFeedback.topWeakChapters
  for (const item of analytics.overallFeedback?.topWeakChapters || []) {
    if (!tryAdd(item.chapter, item.subject)) {
      const code = getSubjectCode(item.subject);
      const key = `${code}::${item.chapter}`;
      if (!seen.has(key)) {
        seen.add(key);
        items.push({ code, name: item.chapter, key });
      }
    }
  }

  // Fill from logged papers weakChapters if needed
  if (items.length < 4) {
    for (const paper of analytics.papers) {
      for (const weak of paper.weakChapters) {
        if (items.length >= 4) break;
        tryAdd(weak, paper.subject);
      }
    }
  }

  return items.slice(0, 4);
}

function DashboardLoadingSkeletons() {
  return (
    <div
      className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16 space-y-8"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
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

      {/* What to do next skeleton */}
      <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-7 space-y-5">
        <div className="h-5 w-32 rounded-[6px] bg-[var(--color-skeleton)]" />
        <div className="h-6 w-3/4 rounded-[6px] bg-[var(--color-skeleton)]" />
        <div className="h-4 w-3/5 rounded-[6px] bg-[var(--color-skeleton)]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          <div className="space-y-3">
            <div className="h-3.5 w-2/3 rounded-[6px] bg-[var(--color-skeleton)]" />
            <div className="h-3.5 w-1/2 rounded-[6px] bg-[var(--color-skeleton)]" />
            <div className="h-3.5 w-3/5 rounded-[6px] bg-[var(--color-skeleton)]" />
          </div>
          <div className="space-y-3">
            <div className="h-3.5 w-3/4 rounded-[6px] bg-[var(--color-skeleton)]" />
            <div className="h-3.5 w-1/2 rounded-[6px] bg-[var(--color-skeleton)]" />
            <div className="h-3.5 w-2/3 rounded-[6px] bg-[var(--color-skeleton)]" />
          </div>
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
  analytics,
  loadingPapers,
  loadingFeedback,
  feedbackError,
  onRefreshFeedback,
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

  const priorityChapters = useMemo(() => resolvePriorityChapters(analytics), [analytics]);

  const habits = useMemo(() => {
    const trends = analytics.overallFeedback?.longitudinalTrends ?? [];
    if (trends.length > 0) return trends.slice(0, 4);
    return analytics.memorySummary.recurringWeaknesses
      .slice(0, 4)
      .map((m) => `${m.mistakeType} in ${m.chapter}`);
  }, [analytics.overallFeedback, analytics.memorySummary.recurringWeaknesses]);

  if (loadingPapers) {
    return <DashboardLoadingSkeletons />;
  }

  // Empty state when no papers have been logged yet
  if (analytics.papers.length === 0) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
        <div className="mb-8">
          <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[var(--color-fg)]">
            Welcome, {userName}
          </h1>
          <p className="text-[14px] text-[var(--color-muted)] mt-1">
            Your readiness for the 2027 SEC appears after your first marked paper.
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
            Upload an E-Math or A-Math paper you&apos;ve finished. We&apos;ll mark it and give you your first readiness score.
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
            PDF up to 25 MB. Handwritten scans and iPad exports both work.
          </p>
        </div>
      </div>
    );
  }

  const { metrics, overallFeedback, papers } = analytics;
  const readinessScore = metrics.readinessScore ?? 0;
  const averageScore = metrics.averageScore ?? 0;
  const averageDifficulty = metrics.averageDifficulty ?? 1.0;
  const readinessBarWidth = Math.max(4, Math.min(100, readinessScore));

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16 space-y-8 sm:space-y-9">
      {/* Hero Readiness Block */}
      <section aria-label="Exam readiness summary">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <p className="text-[20px] font-medium tracking-[-0.015em] text-[var(--color-fg)]">
              Welcome back, {userName}
            </p>
            <p className="text-[13px] text-[var(--color-muted)] mt-0.5">
              Readiness for the 2027 SEC
            </p>

            <div className="mt-2 flex flex-col items-start sm:flex-row sm:items-center gap-2.5 sm:gap-3">
              <span className="text-[48px] sm:text-[68px] font-semibold tracking-[-0.03em] leading-none text-[var(--color-fg)] tabular-nums">
                {readinessScore.toFixed(1)}%
              </span>

              <div className="flex items-center gap-2 relative" ref={tooltipRef}>
                <span className="inline-flex items-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] px-3 py-1 text-[12px] font-medium">
                  {metrics.bandLabel}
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
                    Readiness averages your marked papers, weighted by difficulty: a top-school prelim counts ×1.20, an SEAB specimen paper ×1.10, a school exam ×1.00 and a worksheet ×0.85.
                  </div>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateUpload}
            className="self-start inline-flex items-center justify-center gap-2 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] px-4 min-h-[42px] sm:min-h-[38px] text-[13px] font-medium text-[var(--color-fg)] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.6} />
            Upload a paper
          </button>
        </div>

        {/* Full-width mint readiness progress track */}
        <div
          className="mt-5 h-2 w-full rounded-full bg-[var(--color-sand-soft)] overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(readinessScore)}
          aria-valuemin={0}
          aria-valuemax={100}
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
              {metrics.paperCount}
            </p>
          </div>

          <div className="rounded-[12px] bg-[var(--color-surface)] px-4 py-4">
            <div className="flex items-center gap-2 text-[12px] text-[var(--color-muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)]" aria-hidden="true" />
              Average
            </div>
            <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums">
              {averageScore.toFixed(1)}%
            </p>
          </div>

          <div className="rounded-[12px] bg-[var(--color-surface)] px-4 py-4">
            <div className="flex items-center gap-2 text-[12px] text-[var(--color-muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-warning)]" aria-hidden="true" />
              Avg difficulty
            </div>
            <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums">
              ×{averageDifficulty.toFixed(2)}
            </p>
          </div>

          <div className="rounded-[12px] bg-[var(--color-surface)] px-4 py-4">
            <div className="flex items-center gap-2 text-[12px] text-[var(--color-muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-ink)]" aria-hidden="true" />
              Confidence
            </div>
            <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums">
              {metrics.volumeConfidence}%
            </p>
          </div>
        </div>
      </section>

      {/* What to do next Card */}
      <section
        aria-label="What to do next"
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
            <h2 className="text-[14px] font-medium text-[var(--color-fg)]">What to do next</h2>
          </div>

          <button
            type="button"
            onClick={onRefreshFeedback}
            disabled={loadingFeedback}
            className="inline-flex items-center gap-1.5 rounded-full px-3 min-h-[34px] text-[13px] font-medium text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingFeedback ? 'animate-spin' : ''}`}
              strokeWidth={1.6}
            />
            {loadingFeedback ? 'Refreshing' : 'Refresh'}
          </button>
        </div>

        {feedbackError && (
          <p className="mt-3 text-[13px] text-[var(--color-danger-ink)] bg-[var(--color-danger-soft)] rounded-[8px] px-3 py-2">
            {feedbackError}
          </p>
        )}

        <div className="mt-4">
          <h3 className="text-[19px] sm:text-[21px] font-medium tracking-[-0.015em] leading-snug text-[var(--color-fg)] max-w-[760px]">
            {overallFeedback?.headline ||
              'Focus on tightening proof steps and method marks across your weakest chapters.'}
          </h3>
          <p className="mt-2 text-[14px] sm:text-[15px] text-[var(--color-muted)] leading-relaxed max-w-[740px]">
            {overallFeedback?.allAroundSummary ||
              'Your recent papers show solid algebra fundamentals. Review the priority chapters below before logging your next timed paper.'}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {/* Priority Chapters */}
          <div>
            <p className="text-[12px] font-medium text-[var(--color-muted)] mb-3">
              Priority chapters
            </p>
            {priorityChapters.length > 0 ? (
              <ul className="space-y-2.5">
                {priorityChapters.map((item) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => onOpenMaterialChapter(item.key)}
                      className="group w-full flex items-start gap-2.5 text-left rounded-[8px] -mx-1.5 px-1.5 py-1 hover:bg-[var(--color-hover)]/60 transition-colors cursor-pointer"
                    >
                      <span className="shrink-0 mt-0.5 rounded-[5px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-1.5 py-0.5 text-[11px] font-mono leading-none">
                        {item.code}
                      </span>
                      <span className="text-[14px] text-[var(--color-fg)] group-hover:text-[var(--color-accent-ink)] transition-colors leading-snug">
                        {item.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-[var(--color-muted)]">
                No priority chapters flagged yet.
              </p>
            )}
          </div>

          {/* Habits costing marks */}
          <div>
            <p className="text-[12px] font-medium text-[var(--color-muted)] mb-3">
              Habits costing marks
            </p>
            {habits.length > 0 ? (
              <ul className="space-y-2.5">
                {habits.map((habit, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 text-[14px] text-[var(--color-fg)] leading-snug"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[var(--color-danger)] mt-[7px] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{habit}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-[var(--color-muted)]">
                No recurring mistake habits detected across your logged papers.
              </p>
            )}
          </div>
        </div>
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
                    Difficulty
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

                  return (
                    <tr
                      key={paper.id}
                      onClick={() => onSelectPaper(paper)}
                      className="group hover:bg-[var(--color-hover)]/45 transition-colors cursor-pointer"
                    >
                      <td className="py-4 pl-5 pr-4">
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
                      <td className="py-4 px-3 whitespace-nowrap font-mono text-[13px] text-[var(--color-muted)] tabular-nums">
                        ×{meta.difficultyMultiplier.toFixed(2)}
                      </td>
                      <td className="py-4 px-3 whitespace-nowrap text-right text-[13px] text-[var(--color-muted)] tabular-nums">
                        {paper.marksAwarded} / {paper.maxMarks}
                      </td>
                      <td className="py-4 pl-3 pr-5 whitespace-nowrap text-right">
                        <span
                          className={`inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums ${getScoreBadgeClasses(
                            paper.percentage
                          )}`}
                        >
                          {paper.percentage.toFixed(1)}%
                        </span>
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
                  <span
                    className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums ${getScoreBadgeClasses(
                      paper.percentage
                    )}`}
                  >
                    {paper.percentage.toFixed(1)}%
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 text-[12px] text-[var(--color-muted)]">
                  <div className="flex items-center gap-2">
                    <span className="rounded-[5px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-1.5 py-0.5 text-[11px] font-mono leading-none">
                      {subjectCode}
                    </span>
                    <span className="tabular-nums">
                      {meta.paperType} · ×{meta.difficultyMultiplier.toFixed(2)}
                    </span>
                  </div>
                  <span className="tabular-nums">
                    {paper.marksAwarded} / {paper.maxMarks}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
