import React, { useState } from 'react';
import { ArrowUpRight, Info, RefreshCw } from 'lucide-react';
import type { MarkedPaper, ReadinessMetrics, TacticalPrescription } from '../types/exam';
import { getDifficultyTierLabel } from '../utils/readiness';

interface DashboardTabProps {
  userName?: string | null;
  papers: MarkedPaper[];
  loadingPapers: boolean;
  metrics: ReadinessMetrics;
  prescription: TacticalPrescription | null;
  loadingPrescription: boolean;
  prescriptionError: string | null;
  onRefreshPrescription: () => void;
  onSelectPaper: (paper: MarkedPaper) => void;
  onNavigateUpload: () => void;
}

function getDifficultyBadgeClasses(weight: number): string {
  if (weight >= 1.18) {
    return 'border-[#EAB308] dark:border-[#FACC15]/50 text-[#713F12] dark:text-[#FACC15] bg-[#FEF9C3] dark:bg-[#FACC15]/10';
  }
  if (weight >= 1.06) {
    return 'border-[#CBD5E4] dark:border-[#243B61] text-[#0B1F3A] dark:text-slate-200 bg-[#EEF3FA] dark:bg-[#13233F]';
  }
  return 'border-[#DCE3EE] dark:border-[#1B2C4A] text-[#4B6382] dark:text-slate-400 bg-transparent';
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  userName,
  papers,
  loadingPapers,
  metrics,
  prescription,
  loadingPrescription,
  prescriptionError,
  onRefreshPrescription,
  onSelectPaper,
  onNavigateUpload,
}) => {
  const [tooltipHover, setTooltipHover] = useState(false);
  const [tooltipPinned, setTooltipPinned] = useState(false);
  const showTooltip = tooltipHover || tooltipPinned;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      {/* TOP HERO: Brand Identity + Personalized Greeting + O-Level / SEC Exam Readiness */}
      <section aria-labelledby="readiness-heading" className="pb-10 border-b border-[#DCE3EE] dark:border-[#1B2C4A]">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
          <div>
            {userName && (
              <p
                data-testid="hero-greeting"
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A] dark:text-white mb-4"
              >
                Welcome back,{' '}
                <span className="inline-block border-b-[3px] border-[#FACC15] pb-0.5 leading-tight">
                  {userName}
                </span>
                .
              </p>
            )}

            <div className="flex items-center gap-2 mb-2 relative">
              <h1
                id="readiness-heading"
                className="text-sm font-medium text-[#4B6382] dark:text-slate-400"
              >
                O-Level &amp; 2027 SEC (G3) Exam Readiness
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
                  aria-label="How difficulty-weighted readiness is calculated"
                  aria-expanded={showTooltip}
                  className="w-5 h-5 inline-flex items-center justify-center text-[#5B7290] dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15]"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>

                {showTooltip && (
                  <div
                    role="tooltip"
                    className="absolute left-0 sm:left-6 top-6 sm:top-0 z-20 w-72 sm:w-80 p-4 border border-[#0B1F3A]/20 dark:border-[#243B61] bg-white dark:bg-[#0B1628] text-xs text-[#3D5575] dark:text-slate-300 leading-relaxed"
                  >
                    <p className="font-semibold text-[#0B1F3A] dark:text-[#FACC15] mb-2">
                      Difficulty-Weighted Readiness Formula
                    </p>
                    <p className="mb-2">
                      Each score is multiplied by its paper difficulty weight (capped at 100%), weighted exponentially toward your latest papers, and tempered by a volume confidence factor so 1–2 papers cannot prematurely inflate readiness.
                    </p>
                    <div className="space-y-1 font-mono text-[11px] tabular-nums pt-2 border-t border-[#DCE3EE] dark:border-[#1B2C4A] text-[#0B1F3A] dark:text-slate-200">
                      <div className="flex justify-between">
                        <span>Top-School Prelims (ACS(I), RI, NYGH, Cedar, VS)</span>
                        <span className="font-semibold text-[#854D0E] dark:text-[#FACC15]">×1.20</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Standard Prelims / O-Level Papers</span>
                        <span className="font-semibold text-[#854D0E] dark:text-[#FACC15]">×1.10</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Weighted Assessments (WA)</span>
                        <span>×1.00</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Topical Worksheets</span>
                        <span>×0.85</span>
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
                  {metrics.readinessPercentage !== null
                    ? `${metrics.readinessPercentage.toFixed(1)}%`
                    : '—'}
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 border border-[#EAB308]/60 dark:border-[#FACC15]/40 bg-[#FEF9C3] dark:bg-[#FACC15]/15 text-[#713F12] dark:text-[#FACC15]">
                  {metrics.bandLabel}
                </span>
              </div>
            )}
          </div>

          <div className="sm:pt-10 flex flex-wrap sm:flex-col items-start sm:items-end gap-x-6 gap-y-2 text-xs text-[#4B6382] dark:text-slate-400">
            <div className="flex items-baseline gap-2">
              <span>Papers logged</span>
              <span className="font-mono font-semibold tabular-nums text-[#0B1F3A] dark:text-white">
                {metrics.paperCount}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span>Unweighted avg</span>
              <span className="font-mono font-semibold tabular-nums text-[#0B1F3A] dark:text-white">
                {metrics.averageRawScore !== null ? `${metrics.averageRawScore.toFixed(1)}%` : '—'}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span>Avg difficulty</span>
              <span className="font-mono font-semibold tabular-nums text-[#854D0E] dark:text-[#FACC15]">
                {metrics.averageDifficultyWeight !== null
                  ? `×${metrics.averageDifficultyWeight.toFixed(2)}`
                  : '—'}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span>Volume confidence</span>
              <span className="font-mono font-semibold tabular-nums text-[#0B1F3A] dark:text-white">
                {metrics.paperCount > 0 ? `${Math.round(metrics.confidenceFactor * 100)}%` : '—'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* AI TACTICAL PRESCRIPTION PANEL (Powered by gemini-4-hydrogen) */}
      <section aria-labelledby="prescription-heading">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-baseline gap-2.5">
            <h2
              id="prescription-heading"
              className="text-sm font-bold tracking-tight text-[#0B1F3A] dark:text-white"
            >
              Tactical Prescription
            </h2>
            <span className="text-xs text-[#4B6382] dark:text-slate-400">
              Synthesized from logged scripts &amp; weak chapters
            </span>
          </div>

          {papers.length > 0 && (
            <button
              type="button"
              onClick={onRefreshPrescription}
              disabled={loadingPrescription}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#334E73] dark:text-[#FACC15] hover:text-[#0B1F3A] dark:hover:text-[#FDE047] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingPrescription ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh Directive</span>
            </button>
          )}
        </div>

        <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628]">
          {papers.length === 0 ? (
            <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="max-w-xl">
                <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white mb-1">
                  No diagnostic history yet
                </p>
                <p className="text-sm text-[#4B6382] dark:text-slate-400 leading-relaxed">
                  Submit your first completed practice or prelim paper PDF to generate a concrete study prescription covering paper selection, priority STEM chapters, and recurring mark-losing habits.
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateUpload}
                className="px-4 py-2.5 text-sm font-semibold bg-[#FACC15] text-[#0B1F3A] hover:bg-[#FDE047] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Upload First Paper
              </button>
            </div>
          ) : loadingPrescription && !prescription ? (
            <div className="p-6 sm:p-8 space-y-4">
              <div className="h-5 w-3/4 bg-[#EEF3FA] dark:bg-[#13233F] animate-pulse" />
              <div className="h-4 w-full bg-[#EEF3FA] dark:bg-[#13233F] animate-pulse" />
              <div className="h-4 w-5/6 bg-[#EEF3FA] dark:bg-[#13233F] animate-pulse" />
            </div>
          ) : prescriptionError && !prescription ? (
            <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-rose-700 dark:text-rose-400">{prescriptionError}</p>
              <button
                type="button"
                onClick={onRefreshPrescription}
                className="px-3.5 py-1.5 text-xs font-semibold border border-[#0B1F3A] dark:border-[#FACC15] text-[#0B1F3A] dark:text-[#FACC15] hover:bg-[#FACC15] hover:text-[#0B1F3A] transition-colors shrink-0 cursor-pointer"
              >
                Retry Synthesis
              </button>
            </div>
          ) : prescription ? (
            <div className="divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A]">
              {/* Primary Directive Banner */}
              <div className="p-6 sm:p-8 bg-[#0B1F3A] text-white dark:bg-[#0E1E36]">
                <p className="text-base sm:text-lg font-semibold tracking-tight text-white leading-snug mb-3">
                  {prescription.headline}
                </p>
                <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                  {prescription.nextPaperStrategy}
                </p>
                {prescriptionError && (
                  <p className="mt-3 text-xs text-[#FACC15]">
                    Latest refresh note: {prescriptionError}
                  </p>
                )}
              </div>

              {/* Priority Chapters & Recurring Habits */}
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#DCE3EE] dark:divide-[#1B2C4A]">
                <div className="p-6">
                  <h3 className="text-xs font-semibold text-[#334E73] dark:text-[#FACC15] mb-3">
                    Priority STEM Chapters Right Now
                  </h3>
                  <ul className="space-y-2.5 text-sm text-[#1E3352] dark:text-slate-200 leading-relaxed">
                    {prescription.priorityChapters.map((item, idx) => (
                      <li key={idx} className="flex gap-3">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#854D0E] dark:text-[#FACC15] pt-0.5 shrink-0">
                          0{idx + 1}
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-6">
                  <h3 className="text-xs font-semibold text-[#334E73] dark:text-[#FACC15] mb-3">
                    Recurring Exam Habits Costing Marks
                  </h3>
                  <ul className="space-y-2.5 text-sm text-[#1E3352] dark:text-slate-200 leading-relaxed">
                    {prescription.recurringHabits.map((habit, idx) => (
                      <li key={idx} className="flex gap-3">
                        <span className="font-mono text-xs font-semibold text-[#CA8A04] dark:text-[#FACC15] pt-0.5 shrink-0">
                          —
                        </span>
                        <span>{habit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* BOTTOM SECTION (Visible on Scroll): Logged Papers Table */}
      <section aria-labelledby="logged-papers-heading" className="pt-2">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <div className="flex items-baseline gap-2.5">
            <h2
              id="logged-papers-heading"
              className="text-sm font-bold tracking-tight text-[#0B1F3A] dark:text-white"
            >
              Logged Papers
            </h2>
            <span className="text-xs text-[#4B6382] dark:text-slate-400">
              Click any row for question-by-question SEAB breakdown
            </span>
          </div>
          {papers.length > 0 && (
            <span className="text-xs font-mono tabular-nums text-[#4B6382] dark:text-slate-400">
              {papers.length} {papers.length === 1 ? 'script' : 'scripts'}
            </span>
          )}
        </div>

        {loadingPapers ? (
          <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A] bg-white dark:bg-[#0B1628]">
            {[0, 1, 2].map((i) => (
              <div key={i} className="px-4 py-4 flex items-center justify-between gap-4">
                <div className="h-4 w-56 bg-[#EEF3FA] dark:bg-[#13233F] animate-pulse" />
                <div className="h-4 w-24 bg-[#EEF3FA] dark:bg-[#13233F] animate-pulse" />
              </div>
            ))}
          </div>
        ) : papers.length === 0 ? (
          <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] px-6 py-12 text-center">
            <p className="text-sm text-[#4B6382] dark:text-slate-400 mb-4">
              No marked papers logged yet. Graded PDFs will appear here in reverse chronological order.
            </p>
            <button
              type="button"
              onClick={onNavigateUpload}
              className="px-4 py-2 text-xs font-semibold bg-[#FACC15] text-[#0B1F3A] hover:bg-[#FDE047] transition-colors cursor-pointer"
            >
              Go to Upload
            </button>
          </div>
        ) : (
          <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#081223] text-xs font-semibold text-[#4B6382] dark:text-slate-400">
                  <th scope="col" className="py-3 pl-4 pr-3 font-semibold">
                    Paper Title
                  </th>
                  <th scope="col" className="py-3 px-3 font-semibold">
                    Subject
                  </th>
                  <th scope="col" className="py-3 px-3 font-semibold">
                    Difficulty
                  </th>
                  <th scope="col" className="py-3 px-3 font-semibold text-right">
                    Correct Qns
                  </th>
                  <th scope="col" className="py-3 px-3 font-semibold text-right">
                    Wrong Qns
                  </th>
                  <th scope="col" className="py-3 px-3 font-semibold text-right">
                    Marks
                  </th>
                  <th scope="col" className="py-3 pl-3 pr-4 font-semibold text-right">
                    Percentage
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A] text-sm">
                {papers.map((paper) => (
                  <tr
                    key={paper.id}
                    onClick={() => onSelectPaper(paper)}
                    className="group hover:bg-[#F7F9FC] dark:hover:bg-[#11213A] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 pl-4 pr-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPaper(paper);
                        }}
                        className="inline-flex items-center gap-1.5 text-left font-medium text-[#0B1F3A] dark:text-slate-100 group-hover:underline decoration-[#EAB308] underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15] cursor-pointer"
                      >
                        <span>{paper.title}</span>
                        <ArrowUpRight
                          className="w-3.5 h-3.5 text-[#854D0E] dark:text-[#FACC15] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    </td>
                    <td className="py-3.5 px-3 text-[#4B6382] dark:text-slate-400 whitespace-nowrap">
                      {paper.subject}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-mono tabular-nums border ${getDifficultyBadgeClasses(
                          paper.difficultyWeight
                        )}`}
                      >
                        <span>{paper.paperType || getDifficultyTierLabel(paper.difficultyWeight)}</span>
                        <span className="opacity-75">×{paper.difficultyWeight.toFixed(2)}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0B1F3A] dark:text-slate-200">
                      {paper.questionsCorrect}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#4B6382] dark:text-slate-400">
                      {paper.questionsWrong}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0B1F3A] dark:text-slate-200 whitespace-nowrap">
                      {paper.marksAwarded} / {paper.maxMarks}
                    </td>
                    <td className="py-3.5 pl-3 pr-4 text-right font-mono font-bold tabular-nums text-[#0B1F3A] dark:text-[#FACC15] whitespace-nowrap">
                      {paper.percentage.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
