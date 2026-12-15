import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  History,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { GradedPaper } from '../../backend';

interface PaperDetailViewProps {
  paper: GradedPaper;
  onBack: () => void;
  onDelete: (paperId: string) => Promise<void>;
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

export const PaperDetailView: React.FC<PaperDetailViewProps> = ({
  paper,
  onBack,
  onDelete,
}) => {
  const [questionFilter, setQuestionFilter] = useState<'all' | 'mistakes'>('all');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const visibleQuestions =
    questionFilter === 'mistakes'
      ? paper.questionBreakdown.filter((q) => !q.isCorrect)
      : paper.questionBreakdown;

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(paper.id);
      onBack();
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DCE3EE] dark:border-[#1B2C4A]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </button>

        <div className="flex items-center gap-2">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium border border-[#DCE3EE] dark:border-[#1B2C4A] text-[#5B7290] dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-800 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete Paper</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <span className="text-xs text-rose-700 dark:text-rose-400 font-medium">
                Remove permanently?
              </span>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-2.5 h-8 text-xs font-semibold bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {deleting ? 'Deleting…' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 h-8 text-xs font-medium border border-[#DCE3EE] dark:border-[#1B2C4A] text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Specialized Paper Title & Quantitative Strip */}
      <section aria-labelledby="paper-detail-title" className="space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5B7290] dark:text-slate-400 mb-2">
            <span className="font-mono font-semibold text-[#854D0E] dark:text-[#FACC15]">
              {paper.subject}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatDate(paper.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono">
              <FileText className="w-3 h-3" aria-hidden="true" />
              {paper.fileName}
            </span>
          </div>
          <h1
            id="paper-detail-title"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A] dark:text-white leading-tight"
          >
            {paper.title}
          </h1>
        </div>

        {/* Quantitative Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] divide-y sm:divide-y-0 sm:divide-x divide-[#DCE3EE] dark:divide-[#1B2C4A]">
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#5B7290] dark:text-slate-400 mb-1">Overall Score</div>
            <div
              data-testid="paper-detail-percentage"
              className="text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-[#FACC15]"
            >
              {paper.percentage.toFixed(1)}%
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#5B7290] dark:text-slate-400 mb-1">Marks Awarded</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
              {paper.marksAwarded}
              <span className="text-sm font-normal text-[#5B7290] dark:text-slate-400">
                {' '}/ {paper.maxMarks}
              </span>
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#5B7290] dark:text-slate-400 mb-1">Attempted</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
              {paper.totalQuestionsAttempted}
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#5B7290] dark:text-slate-400 mb-1">Correct</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {paper.questionsCorrect}
            </div>
          </div>
          <div className="p-4 sm:p-5 col-span-2 sm:col-span-1">
            <div className="text-xs text-[#5B7290] dark:text-slate-400 mb-1">Wrong / Deducted</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-rose-700 dark:text-rose-400">
              {paper.questionsWrong}
            </div>
          </div>
        </div>
      </section>

      {/* Longitudinal Memory Adaptive Comparison */}
      {paper.longitudinalTrendNote && (
        <section
          aria-labelledby="longitudinal-heading"
          className="border border-[#0B1F3A] dark:border-[#243B61] bg-[#0B1F3A] dark:bg-[#0D1E38] text-white p-6"
        >
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#FACC15] mb-2">
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            <h2 id="longitudinal-heading">Longitudinal Memory — Trend Across Papers</h2>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">
            {paper.longitudinalTrendNote}
          </p>
        </section>
      )}

      {/* Examiner Overall Summary + Categorized Mistake Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
            Paper Examiner Summary
          </h2>
          <p className="text-sm text-[#3D5575] dark:text-slate-300 leading-relaxed">
            {paper.overallPaperFeedback || 'Strict marking completed for this script.'}
          </p>

          {paper.contextNotes && (
            <div className="pt-4 border-t border-[#DCE3EE] dark:border-[#1B2C4A]">
              <div className="text-xs font-semibold text-[#5B7290] dark:text-slate-400 mb-1">
                Student Scope Notes
              </div>
              <p className="text-xs text-[#3D5575] dark:text-slate-300">{paper.contextNotes}</p>
            </div>
          )}

          {paper.weakChapters.length > 0 && (
            <div className="pt-4 border-t border-[#DCE3EE] dark:border-[#1B2C4A]">
              <div className="text-xs font-semibold text-[#5B7290] dark:text-slate-400 mb-1.5">
                Chapters with Mark Deductions
              </div>
              <p className="text-xs font-medium text-[#0B1F3A] dark:text-slate-200 leading-relaxed">
                {paper.weakChapters.join(' · ')}
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-6">
          <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white mb-4">
            Categorized Mistake Summary
          </h2>

          {paper.mistakeSummary.length === 0 ? (
            <p className="text-sm text-[#4B6382] dark:text-slate-400">
              No recurring mistakes logged on this script.
            </p>
          ) : (
            <div className="divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A]">
              {paper.mistakeSummary.map((entry, idx) => (
                <div key={`${entry.chapter}-${idx}`} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                    <div className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                      {entry.chapter}
                      <span className="font-normal text-xs text-[#854D0E] dark:text-[#FACC15] ml-2">
                        {entry.mistakeType}
                      </span>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[#5B7290] dark:text-slate-400">
                      {entry.count} {entry.count === 1 ? 'occurrence' : 'occurrences'}
                    </span>
                  </div>
                  <p className="text-xs text-[#4B6382] dark:text-slate-400 leading-relaxed">
                    {entry.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Question-by-Question Specialized Breakdown */}
      <section aria-labelledby="question-breakdown-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="question-breakdown-heading"
              className="text-base font-bold text-[#0B1F3A] dark:text-white"
            >
              Question-by-Question Specialized Feedback
            </h2>
            <p className="text-xs text-[#5B7290] dark:text-slate-400 mt-0.5">
              Handwriting OCR observations, exact mistake classification, root cause, and targeted correction.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter question breakdown"
            className="inline-flex border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={questionFilter === 'all'}
              onClick={() => setQuestionFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                questionFilter === 'all'
                  ? 'bg-[#0B1F3A] text-[#FACC15] dark:bg-[#FACC15] dark:text-[#0B1F3A]'
                  : 'text-[#4B6382] dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-white'
              }`}
            >
              All Questions ({paper.questionBreakdown.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={questionFilter === 'mistakes'}
              onClick={() => setQuestionFilter('mistakes')}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                questionFilter === 'mistakes'
                  ? 'bg-[#0B1F3A] text-[#FACC15] dark:bg-[#FACC15] dark:text-[#0B1F3A]'
                  : 'text-[#4B6382] dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-white'
              }`}
            >
              Mistakes Only ({paper.questionBreakdown.filter((q) => !q.isCorrect).length})
            </button>
          </div>
        </div>

        {visibleQuestions.length === 0 ? (
          <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-8 text-center text-sm text-[#4B6382] dark:text-slate-400">
            No questions match this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleQuestions.map((q, idx) => (
              <article
                key={`${q.qNumber}-${idx}`}
                className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DCE3EE] dark:border-[#1B2C4A]">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-mono text-sm font-bold text-[#0B1F3A] dark:text-[#FACC15]">
                      {q.qNumber}
                    </span>
                    <span aria-hidden="true" className="text-[#CBD5E4] dark:text-[#243B61]">
                      /
                    </span>
                    <span className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                      {q.topic}
                    </span>
                    {!q.isCorrect && q.mistakeType !== 'None' && (
                      <>
                        <span aria-hidden="true" className="text-[#CBD5E4] dark:text-[#243B61]">
                          ·
                        </span>
                        <span className="text-xs font-semibold text-[#854D0E] dark:text-[#FACC15]">
                          {q.mistakeType}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        q.isCorrect
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {q.isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{q.isCorrect ? 'Full Marks' : 'Marks Deducted'}</span>
                    </span>
                    <span className="font-bold text-[#0B1F3A] dark:text-white">
                      {q.marksAwarded} / {q.maxMarks}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs leading-relaxed">
                  <div>
                    <div className="font-semibold text-[#5B7290] dark:text-slate-400 mb-1">
                      Handwriting / Working Observed
                    </div>
                    <p className="text-[#3D5575] dark:text-slate-300">
                      {q.handwritingObservation || 'Standard working observed.'}
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#5B7290] dark:text-slate-400 mb-1">
                      {q.isCorrect ? 'Examiner Assessment' : 'Why & How the Mistake Happened'}
                    </div>
                    <p className="text-[#0B1F3A] dark:text-slate-100">
                      {q.whyItHappened || 'Evaluated against full marking scheme.'}
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#854D0E] dark:text-[#FACC15] mb-1">
                      Targeted Correction
                    </div>
                    <p className="text-[#0B1F3A] dark:text-slate-100">
                      {q.targetedCorrection || 'Continue maintaining explicit method steps.'}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
