import React, { useState } from 'react';
import {
  ArrowUpRight,
  Info,
  RefreshCw,
  Upload,
} from 'lucide-react';
import {
  SUBJECT_FILTERS,
  type DashboardAnalytics,
  type GradedPaper,
  type SubjectFilter,
} from '../../backend';

type DashboardSubView = 'overall' | 'history';

interface DashboardPageProps {
  userName?: string | null;
  analytics: DashboardAnalytics;
  loadingPapers: boolean;
  loadingFeedback: boolean;
  feedbackError: string | null;
  onChangeFilter: (filter: SubjectFilter) => void;
  onRefreshFeedback: () => void;
  onSelectPaper: (paper: GradedPaper) => void;
  onNavigateUpload: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-SG', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  userName,
  analytics,
  loadingPapers,
  loadingFeedback,
  feedbackError,
  onChangeFilter,
  onRefreshFeedback,
  onSelectPaper,
  onNavigateUpload,
}) => {
  const [subView, setSubView] = useState<DashboardSubView>('overall');
  const [tooltipHover, setTooltipHover] = useState(false);
  const [tooltipPinned, setTooltipPinned] = useState(false);
  const showTooltip = tooltipHover || tooltipPinned;

  const { filter, metrics, papers, overallFeedback } = analytics;
  const maxChapterCount = metrics.topChapters[0]?.mistakeCount || 1;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
      {/* HERO: Personalized Greeting + Subject Filter + Dashboard View Switcher */}
      <section className="pb-8 border-b border-[#DCE3EE] dark:border-[#1B2C4A] space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            {userName && (
              <p
                data-testid="hero-greeting"
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A] dark:text-white mb-2"
              >
                Welcome back,{' '}
                <span className="inline-block border-b-[3px] border-[#FACC15] pb-0.5 leading-tight">
                  {userName}
                </span>
                .
              </p>
            )}
            <p className="text-sm text-[#4B6382] dark:text-slate-400">
              E Maths &amp; A Maths exam readiness, recurring mistake memory, and paper-by-paper audit.
            </p>
          </div>

          {/* Subject Filter: Combined | E Maths | A Maths */}
          <div
            role="group"
            aria-label="Filter analytics by mathematics subject"
            className="inline-flex border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-1 self-start md:self-auto"
          >
            {SUBJECT_FILTERS.map((option) => {
              const active = filter === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeFilter(option)}
                  className={`px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0B1F3A] text-[#FACC15] dark:bg-[#FACC15] dark:text-[#0B1F3A]'
                      : 'text-[#4B6382] dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-white'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        {/* Two Main Dashboard Views Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div
            role="tablist"
            aria-label="Dashboard views"
            className="inline-flex items-center gap-6 border-b border-transparent"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'overall'}
              onClick={() => setSubView('overall')}
              className={`pb-2 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subView === 'overall'
                  ? 'border-[#EAB308] dark:border-[#FACC15] text-[#0B1F3A] dark:text-white'
                  : 'border-transparent text-[#5B7290] dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-slate-200'
              }`}
            >
              Overall Performance
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'history'}
              onClick={() => setSubView('history')}
              className={`pb-2 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subView === 'history'
                  ? 'border-[#EAB308] dark:border-[#FACC15] text-[#0B1F3A] dark:text-white'
                  : 'border-transparent text-[#5B7290] dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-slate-200'
              }`}
            >
              Paper History ({papers.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onNavigateUpload}
            className="inline-flex items-center gap-2 px-4 h-9 text-xs font-semibold bg-[#FACC15] text-[#0B1F3A] hover:bg-[#FDE047] border border-[#EAB308] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Upload Math PDF</span>
          </button>
        </div>
      </section>

      {/* VIEW 1: OVERALL PERFORMANCE VIEW */}
      {subView === 'overall' && (
        <div className="space-y-10">
          {/* Overall Readiness Score Band */}
          <section aria-labelledby="readiness-heading">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6 pb-8 border-b border-[#DCE3EE] dark:border-[#1B2C4A]">
              <div>
                <div className="flex items-center gap-2 mb-2 relative">
                  <h1
                    id="readiness-heading"
                    className="text-sm font-medium text-[#4B6382] dark:text-slate-400"
                  >
                    {filter === 'Combined'
                      ? 'Combined E Maths & A Maths Readiness Score'
                      : `${filter} Readiness Score`}
                  </h1>

                  <div
                    className="relative inline-flex"
                    onMouseEnter={() => setTooltipHover(true)}
                    onMouseLeave={() => setTooltipHover(false)}
                  >
                    <button
                      type="button"
                      onClick={() => setTooltipPinned((v) => !v)}
                      onBlur={() => setTooltipPinned(false)}
                      aria-label="How the Overall Readiness Score is calculated"
                      aria-expanded={showTooltip}
                      className="w-5 h-5 inline-flex items-center justify-center text-[#5B7290] dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>

                    {showTooltip && (
                      <div
                        role="tooltip"
                        className="absolute left-0 sm:left-6 top-6 sm:top-0 z-20 w-72 sm:w-80 p-4 border border-[#0B1F3A]/20 dark:border-[#243B61] bg-white dark:bg-[#0B1628] text-xs text-[#3D5575] dark:text-slate-300 leading-relaxed"
                      >
                        <p className="font-semibold text-[#0B1F3A] dark:text-[#FACC15] mb-2">
                          Readiness Score Formula
                        </p>
                        <p className="mb-2">
                          Combines exponentially recency-weighted paper accuracy, recent-vs-earlier mark trend momentum, and a severity penalty when the same conceptual or algebraic mistakes repeat across papers—tempered by volume confidence.
                        </p>
                        <div className="space-y-1 font-mono text-[11px] tabular-nums pt-2 border-t border-[#DCE3EE] dark:border-[#1B2C4A] text-[#0B1F3A] dark:text-slate-200">
                          <div className="flex justify-between">
                            <span>Recent weighted accuracy</span>
                            <span>{metrics.recentAccuracy !== null ? `${metrics.recentAccuracy.toFixed(1)}%` : '—'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Mark trend delta</span>
                            <span>
                              {metrics.markTrendDelta !== null
                                ? `${metrics.markTrendDelta >= 0 ? '+' : ''}${metrics.markTrendDelta.toFixed(1)}%`
                                : '—'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Recurring mistake penalty</span>
                            <span className="text-rose-700 dark:text-rose-400">
                              -{metrics.mistakeSeverityPenalty.toFixed(1)} pts
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Volume confidence</span>
                            <span>{metrics.volumeConfidence}%</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {loadingPapers ? (
                  <div className="h-16 w-48 bg-[#DCE3EE]/70 dark:bg-[#1B2C4A]/70 animate-pulse my-2" />
                ) : (
                  <div className="flex items-baseline gap-4 flex-wrap">
                    <span
                      data-testid="readiness-percentage"
                      className="text-6xl sm:text-7xl font-bold tracking-tight tabular-nums text-[#0B1F3A] dark:text-white leading-none"
                    >
                      {metrics.readinessScore !== null
                        ? `${metrics.readinessScore.toFixed(1)}%`
                        : '—'}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-1 border border-[#EAB308]/60 dark:border-[#FACC15]/40 bg-[#FEF9C3] dark:bg-[#FACC15]/15 text-[#713F12] dark:text-[#FACC15]">
                      {metrics.bandLabel}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-col items-start sm:items-end gap-x-6 gap-y-2 text-xs text-[#4B6382] dark:text-slate-400">
                <div className="flex items-baseline gap-2">
                  <span>Papers logged</span>
                  <span className="font-mono font-semibold tabular-nums text-[#0B1F3A] dark:text-white">
                    {metrics.paperCount}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span>Recent accuracy</span>
                  <span className="font-mono font-semibold tabular-nums text-[#0B1F3A] dark:text-white">
                    {metrics.recentAccuracy !== null ? `${metrics.recentAccuracy.toFixed(1)}%` : '—'}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span>Mark trend</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      metrics.markTrendDelta === null
                        ? 'text-[#0B1F3A] dark:text-white'
                        : metrics.markTrendDelta >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {metrics.markTrendDelta !== null
                      ? `${metrics.markTrendDelta >= 0 ? '+' : ''}${metrics.markTrendDelta.toFixed(1)}%`
                      : 'Need 2+ papers'}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span>Questions correct</span>
                  <span className="font-mono font-semibold tabular-nums text-[#0B1F3A] dark:text-white">
                    {metrics.totalQuestionsCorrect} / {metrics.totalQuestionsAttempted}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* All-Around Total Feedback Panel */}
          <section aria-labelledby="all-around-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h2
                  id="all-around-heading"
                  className="text-sm font-bold text-[#0B1F3A] dark:text-white"
                >
                  All-Around Total Feedback
                </h2>
                <span className="text-xs text-[#5B7290] dark:text-slate-400">
                  Synthesized across {metrics.paperCount}{' '}
                  {metrics.paperCount === 1 ? 'paper' : 'papers'} ({filter})
                </span>
              </div>

              {papers.length > 0 && (
                <button
                  type="button"
                  onClick={onRefreshFeedback}
                  disabled={loadingFeedback}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#334E73] dark:text-[#FACC15] hover:text-[#0B1F3A] dark:hover:text-[#FDE047] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingFeedback ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{loadingFeedback ? 'Synthesizing…' : 'Refresh Synthesis'}</span>
                </button>
              )}
            </div>

            {papers.length === 0 && !loadingPapers ? (
              <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-1.5 max-w-lg">
                  <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                    No {filter === 'Combined' ? 'E Maths or A Maths' : filter} papers logged yet.
                  </p>
                  <p className="text-sm text-[#4B6382] dark:text-slate-400 leading-relaxed">
                    Upload a completed PDF exam paper to generate your readiness score, mistake categorization, and longitudinal study plan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onNavigateUpload}
                  className="px-4 h-10 text-xs font-semibold bg-[#FACC15] text-[#0B1F3A] hover:bg-[#FDE047] border border-[#EAB308] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Upload First Paper
                </button>
              </div>
            ) : loadingFeedback && !overallFeedback ? (
              <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-6 space-y-4">
                <div className="h-5 w-3/4 bg-[#DCE3EE]/70 dark:bg-[#1B2C4A]/70 animate-pulse" />
                <div className="h-4 w-full bg-[#EEF3FA] dark:bg-[#13233F] animate-pulse" />
                <div className="h-4 w-5/6 bg-[#EEF3FA] dark:bg-[#13233F] animate-pulse" />
              </div>
            ) : feedbackError && !overallFeedback ? (
              <div
                role="alert"
                className="border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-5 text-xs text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-4"
              >
                <span>{feedbackError}</span>
                <button
                  type="button"
                  onClick={onRefreshFeedback}
                  className="font-semibold underline cursor-pointer"
                >
                  Retry synthesis
                </button>
              </div>
            ) : overallFeedback ? (
              <div className="border border-[#0B1F3A]/15 dark:border-[#243B61] bg-white dark:bg-[#0B1628] overflow-hidden">
                {/* Navy Directive Header */}
                <div className="p-6 bg-[#0B1F3A] dark:bg-[#0D1E38] text-white">
                  <p className="text-base sm:text-lg font-bold tracking-tight text-white leading-snug mb-2">
                    {overallFeedback.headline}
                  </p>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                    {overallFeedback.allAroundSummary}
                  </p>
                </div>

                {/* Top Weak Chapters + Longitudinal Trends & Study Plan */}
                <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE3EE] dark:divide-[#1B2C4A]">
                  <div className="lg:col-span-7 p-6 space-y-4">
                    <h3 className="text-xs font-bold text-[#0B1F3A] dark:text-[#FACC15]">
                      Top Chapters Where Mistakes Occur Most
                    </h3>
                    <div className="divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A]">
                      {overallFeedback.topWeakChapters.map((item, idx) => (
                        <div key={`${item.chapter}-${idx}`} className="py-3.5 first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                            <span className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                              {item.chapter}
                              <span className="ml-2 text-xs font-normal text-[#5B7290] dark:text-slate-400">
                                {item.subject} · {item.primaryMistakeType}
                              </span>
                            </span>
                            <span className="font-mono text-xs tabular-nums font-semibold text-[#854D0E] dark:text-[#FACC15]">
                              {item.mistakeCount} {item.mistakeCount === 1 ? 'mistake' : 'mistakes'}
                            </span>
                          </div>
                          <p className="text-xs text-[#4B6382] dark:text-slate-300 leading-relaxed">
                            {item.actionableAdvice}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-5 p-6 space-y-6">
                    <div>
                      <h3 className="text-xs font-bold text-[#0B1F3A] dark:text-[#FACC15] mb-3">
                        Longitudinal Trends
                      </h3>
                      <ul className="space-y-2.5 text-xs text-[#3D5575] dark:text-slate-300 leading-relaxed">
                        {overallFeedback.longitudinalTrends.map((trend, idx) => (
                          <li key={idx} className="flex items-baseline gap-2.5">
                            <span className="font-mono text-[#854D0E] dark:text-[#FACC15] shrink-0">
                              —
                            </span>
                            <span>{trend}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-5 border-t border-[#DCE3EE] dark:border-[#1B2C4A]">
                      <h3 className="text-xs font-bold text-[#0B1F3A] dark:text-[#FACC15] mb-3">
                        Actionable Study Plan
                      </h3>
                      <ol className="space-y-2.5 text-xs text-[#3D5575] dark:text-slate-300 leading-relaxed">
                        {overallFeedback.studyPlan.map((step, idx) => (
                          <li key={idx} className="flex items-baseline gap-2.5">
                            <span className="font-mono text-[11px] font-semibold text-[#854D0E] dark:text-[#FACC15] tabular-nums shrink-0">
                              0{idx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          {/* Deterministic Mistake Pattern Breakdown */}
          {papers.length > 0 && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-6">
                <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white mb-4">
                  Mistake Frequency by Chapter
                </h2>
                {metrics.topChapters.length === 0 ? (
                  <p className="text-xs text-[#5B7290] dark:text-slate-400">
                    No chapter mistakes recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    {metrics.topChapters.map((stat) => (
                      <div key={`${stat.subject}-${stat.chapter}`} className="space-y-1">
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#0B1F3A] dark:text-slate-100 truncate">
                            {stat.chapter}
                            <span className="font-normal text-[#5B7290] dark:text-slate-400 ml-1.5">
                              ({stat.subject})
                            </span>
                          </span>
                          <span className="font-mono tabular-nums text-[#4B6382] dark:text-slate-300 shrink-0">
                            {stat.mistakeCount} · {stat.primaryMistakeType}
                          </span>
                        </div>
                        <div className="h-2 bg-[#EEF3FA] dark:bg-[#13233F] overflow-hidden">
                          <div
                            className="h-full bg-[#0B1F3A] dark:bg-[#FACC15]"
                            style={{
                              width: `${Math.max(12, Math.round((stat.mistakeCount / maxChapterCount) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-6">
                <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white mb-4">
                  Mistake Type Distribution
                </h2>
                {metrics.mistakeTypeBreakdown.length === 0 ? (
                  <p className="text-xs text-[#5B7290] dark:text-slate-400">
                    No categorized mistakes recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    {metrics.mistakeTypeBreakdown.map((item) => (
                      <div key={item.type} className="space-y-1">
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#0B1F3A] dark:text-slate-100">
                            {item.type}
                          </span>
                          <span className="font-mono tabular-nums text-[#4B6382] dark:text-slate-300">
                            {item.count} ({item.sharePercent}%)
                          </span>
                        </div>
                        <div className="h-2 bg-[#EEF3FA] dark:bg-[#13233F] overflow-hidden">
                          <div
                            className="h-full bg-[#EAB308] dark:bg-[#FACC15]"
                            style={{ width: `${Math.max(8, item.sharePercent)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Quick Paper History Preview right below Overall Performance */}
          {papers.length > 0 && (
            <section aria-labelledby="recent-papers-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="recent-papers-heading"
                  className="text-sm font-bold text-[#0B1F3A] dark:text-white"
                >
                  Recent Completed Papers
                </h2>
                <button
                  type="button"
                  onClick={() => setSubView('history')}
                  className="text-xs font-semibold text-[#334E73] dark:text-[#FACC15] hover:underline cursor-pointer"
                >
                  Open full Paper History ({papers.length}) →
                </button>
              </div>
              <PapersTable papers={papers} onSelectPaper={onSelectPaper} />
            </section>
          )}
        </div>
      )}

      {/* VIEW 2: PAPER HISTORY & DRILL-DOWN VIEW */}
      {subView === 'history' && (
        <section aria-labelledby="paper-history-heading" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1
                id="paper-history-heading"
                className="text-lg font-bold text-[#0B1F3A] dark:text-white"
              >
                Completed Papers ({filter})
              </h1>
              <p className="text-xs text-[#5B7290] dark:text-slate-400 mt-0.5">
                Click any paper to open its Specialized Feedback View with question-by-question corrections and longitudinal trends.
              </p>
            </div>
          </div>

          {papers.length === 0 ? (
            <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-10 text-center space-y-4">
              <p className="text-sm text-[#4B6382] dark:text-slate-400">
                No {filter === 'Combined' ? 'E Maths or A Maths' : filter} papers logged yet.
              </p>
              <button
                type="button"
                onClick={onNavigateUpload}
                className="px-4 h-10 text-xs font-semibold bg-[#FACC15] text-[#0B1F3A] hover:bg-[#FDE047] border border-[#EAB308] transition-colors cursor-pointer"
              >
                Upload &amp; Grade a Paper
              </button>
            </div>
          ) : (
            <PapersTable papers={papers} onSelectPaper={onSelectPaper} />
          )}
        </section>
      )}
    </div>
  );
};

interface PapersTableProps {
  papers: GradedPaper[];
  onSelectPaper: (paper: GradedPaper) => void;
}

const PapersTable: React.FC<PapersTableProps> = ({ papers, onSelectPaper }) => {
  return (
    <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#081223] text-xs font-semibold text-[#4B6382] dark:text-slate-400">
            <th scope="col" className="py-3 px-4">Paper Title</th>
            <th scope="col" className="py-3 px-3 whitespace-nowrap">Subject</th>
            <th scope="col" className="py-3 px-3 whitespace-nowrap">Date</th>
            <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">Correct / Wrong</th>
            <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">Marks</th>
            <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">Score</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A] text-sm">
          {papers.map((paper) => (
            <tr
              key={paper.id}
              className="group hover:bg-[#F7F9FC] dark:hover:bg-[#0D1E38] transition-colors"
            >
              <td className="py-3.5 px-4">
                <button
                  type="button"
                  onClick={() => onSelectPaper(paper)}
                  className="text-left inline-flex items-center gap-1.5 font-semibold text-[#0B1F3A] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-[#FACC15] transition-colors cursor-pointer"
                >
                  <span>{paper.title}</span>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    aria-hidden="true"
                  />
                </button>
              </td>
              <td className="py-3.5 px-3 whitespace-nowrap text-xs font-mono font-semibold text-[#334E73] dark:text-[#FACC15]">
                {paper.subject}
              </td>
              <td className="py-3.5 px-3 whitespace-nowrap text-xs text-[#5B7290] dark:text-slate-400 tabular-nums">
                {formatDate(paper.createdAt)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  {paper.questionsCorrect}
                </span>
                <span className="text-[#94A3B8] mx-1">/</span>
                <span className="text-rose-700 dark:text-rose-400 font-semibold">
                  {paper.questionsWrong}
                </span>
              </td>
              <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-[#3D5575] dark:text-slate-300 whitespace-nowrap">
                {paper.marksAwarded} / {paper.maxMarks}
              </td>
              <td className="py-3.5 px-4 text-right font-mono text-sm font-bold tabular-nums text-[#0B1F3A] dark:text-white whitespace-nowrap">
                {paper.percentage.toFixed(1)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
