import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { MarkedPaper } from '../types/exam';
import { getDifficultyTierLabel } from '../utils/readiness';

interface PaperDrawerProps {
  paper: MarkedPaper | null;
  onClose: () => void;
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

export const PaperDrawer: React.FC<PaperDrawerProps> = ({ paper, onClose, onDelete }) => {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
  }, [paper?.id]);

  useEffect(() => {
    if (!paper) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paper, onClose]);

  if (!paper) return null;

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(paper.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-paper-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#060D1A]/45 dark:bg-black/70 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <div className="relative z-10 w-full max-w-2xl h-full bg-[#F7F9FC] dark:bg-[#060D1A] border-l border-[#DCE3EE] dark:border-[#1B2C4A] flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#1B2C4A] flex items-start justify-between gap-4 bg-[#0B1F3A] text-white">
          <div className="min-w-0">
            <h2
              id="drawer-paper-title"
              className="text-lg font-bold tracking-tight text-white leading-snug"
            >
              {paper.title}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
              <span>{paper.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{paper.paperType || getDifficultyTierLabel(paper.difficultyWeight)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#FACC15]">
                Weight ×{paper.difficultyWeight.toFixed(2)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatDate(paper.createdAt)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close breakdown drawer"
            className="w-8 h-8 inline-flex items-center justify-center border border-white/20 text-slate-200 hover:text-[#FACC15] hover:border-[#FACC15] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* Summary Strip */}
          <div className="grid grid-cols-3 border border-[#DCE3EE] dark:border-[#1B2C4A] divide-x divide-[#DCE3EE] dark:divide-[#1B2C4A] bg-white dark:bg-[#0B1628]">
            <div className="p-4">
              <div className="text-xs text-[#4B6382] dark:text-slate-400 mb-1">Percentage</div>
              <div className="text-2xl font-bold tracking-tight tabular-nums font-mono text-[#0B1F3A] dark:text-[#FACC15]">
                {paper.percentage.toFixed(1)}%
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-[#4B6382] dark:text-slate-400 mb-1">Marks</div>
              <div className="text-2xl font-bold tracking-tight tabular-nums font-mono text-[#0B1F3A] dark:text-white">
                {paper.marksAwarded}
                <span className="text-sm font-normal text-[#647B99] dark:text-slate-500">
                  {' '}/ {paper.maxMarks}
                </span>
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-[#4B6382] dark:text-slate-400 mb-1">Questions</div>
              <div className="text-sm font-mono tabular-nums pt-1.5 text-[#0B1F3A] dark:text-slate-100">
                <span className="text-emerald-700 dark:text-emerald-400">{paper.questionsCorrect} correct</span>
                <span className="text-slate-400 mx-1.5">/</span>
                <span className="text-rose-700 dark:text-rose-400">{paper.questionsWrong} wrong</span>
              </div>
            </div>
          </div>

          {/* Examiner Summary */}
          {paper.strictFeedback && (
            <section>
              <h3 className="text-xs font-semibold text-[#334E73] dark:text-[#FACC15] mb-2">
                Chief Examiner Summary
              </h3>
              <p className="text-sm text-[#1E3352] dark:text-slate-200 leading-relaxed">
                {paper.strictFeedback}
              </p>
              {paper.contextNotes && (
                <p className="mt-2.5 text-xs text-[#4B6382] dark:text-slate-400">
                  Submitted note: {paper.contextNotes}
                </p>
              )}
            </section>
          )}

          {/* Weak Chapters */}
          {paper.weakChapters.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold text-[#334E73] dark:text-[#FACC15] mb-2">
                Chapters Flagged for Revision
              </h3>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm font-medium text-[#0B1F3A] dark:text-slate-100">
                {paper.weakChapters.map((ch, idx) => (
                  <React.Fragment key={ch}>
                    {idx > 0 && (
                      <span className="text-[#CBD5E4] dark:text-[#243B61]" aria-hidden="true">
                        /
                      </span>
                    )}
                    <span>{ch}</span>
                  </React.Fragment>
                ))}
              </div>
            </section>
          )}

          {/* Question-by-Question Strict Marking Breakdown */}
          <section>
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="text-xs font-semibold text-[#334E73] dark:text-[#FACC15]">
                Question-by-Question Strict Marking Breakdown
              </h3>
              <span className="text-xs font-mono tabular-nums text-[#4B6382] dark:text-slate-400">
                {paper.questionBreakdown.length} graded items
              </span>
            </div>

            {paper.questionBreakdown.length === 0 ? (
              <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] p-6 text-sm text-[#4B6382] dark:text-slate-400">
                No per-question breakdown items were recorded for this paper.
              </div>
            ) : (
              <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A] bg-white dark:bg-[#0B1628]">
                {paper.questionBreakdown.map((item, idx) => {
                  const statusText =
                    item.marksAwarded >= item.maxMarks
                      ? 'Full credit'
                      : item.marksAwarded === 0
                        ? 'Zero credit'
                        : 'Partial deduction';
                  const statusColor =
                    item.marksAwarded >= item.maxMarks
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : item.marksAwarded === 0
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-[#854D0E] dark:text-[#FACC15]';

                  return (
                    <div key={`${item.qNumber}-${idx}`} className="p-4">
                      <div className="flex items-baseline justify-between gap-4 mb-1.5">
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="font-mono text-xs font-bold tabular-nums text-[#0B1F3A] dark:text-white shrink-0">
                            {item.qNumber}
                          </span>
                          <span className="text-xs font-medium text-[#4B6382] dark:text-slate-400 truncate">
                            {item.topic}
                          </span>
                        </div>
                        <div className="flex items-baseline gap-2.5 shrink-0">
                          <span className={`text-[11px] font-semibold ${statusColor}`}>
                            {statusText}
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums text-[#0B1F3A] dark:text-white">
                            {item.marksAwarded} / {item.maxMarks}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-[#2A4060] dark:text-slate-300 leading-relaxed">
                        {item.diagnosis}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-4 border-t border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] flex items-center justify-between gap-4">
          {!confirmingDelete ? (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B6382] dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete paper record</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-xs text-rose-700 dark:text-rose-400">
                Permanently remove this paper?
              </span>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-2.5 py-1 text-xs font-semibold bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmingDelete(false)}
                className="text-xs text-[#4B6382] hover:text-[#0B1F3A] dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold border border-[#CBD5E4] dark:border-[#243B61] text-[#0B1F3A] dark:text-slate-200 hover:border-[#0B1F3A] dark:hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
