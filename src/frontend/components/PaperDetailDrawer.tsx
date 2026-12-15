import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  getSubjectCode,
  inferPaperMetadata,
  type GradedPaper,
  type QuestionFeedback,
} from '../../backend';

interface PaperDetailDrawerProps {
  paper: GradedPaper | null;
  onClose: () => void;
  onDelete: (paperId: string) => Promise<void>;
}

function formatMarkedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Recently marked';
  return `Marked ${parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;
}

function getQuestionBadgeClasses(q: QuestionFeedback): string {
  if (q.maxMarks > 0 && q.marksAwarded >= q.maxMarks) {
    return 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]';
  }
  if (q.marksAwarded <= 0) {
    return 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]';
  }
  return 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]';
}

export const PaperDetailDrawer: React.FC<PaperDetailDrawerProps> = ({
  paper,
  onClose,
  onDelete,
}) => {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
    setDeleteError(null);
  }, [paper?.id]);

  useEffect(() => {
    if (!paper) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [paper, onClose]);

  if (!paper) return null;

  const meta = inferPaperMetadata(paper);
  const subjectCode = getSubjectCode(paper.subject);
  const scoreWidth = Math.max(4, Math.min(100, paper.percentage));
  const questionCount =
    paper.totalQuestionsAttempted > 0
      ? paper.totalQuestionsAttempted
      : paper.questionBreakdown.length;

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDelete(paper.id);
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete this paper.');
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paper-drawer-title"
    >
      {/* Scrim */}
      <div
        className="tp-animate-fade fixed inset-0 bg-[var(--color-scrim)]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <aside className="tp-animate-drawer relative z-10 w-full sm:w-[520px] max-w-full h-full bg-[var(--color-surface)] border-l border-[var(--color-line)] flex flex-col overflow-hidden">
        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-[6px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-2 py-0.5 text-[11px] font-mono">
                {meta.paperNumber ? `${subjectCode} · ${meta.paperNumber}` : subjectCode}
              </span>
              <h2
                id="paper-drawer-title"
                className="mt-2.5 text-[20px] font-semibold tracking-[-0.015em] text-[var(--color-fg)] leading-snug"
              >
                {paper.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close paper details"
              className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Score Summary */}
          <div>
            <div className="flex items-baseline gap-3">
              <span className="text-[40px] sm:text-[46px] font-semibold tracking-[-0.03em] leading-none text-[var(--color-fg)] tabular-nums">
                {paper.marksAwarded} / {paper.maxMarks}
              </span>
              <span className="text-[19px] font-medium text-[var(--color-muted)] tabular-nums">
                {paper.percentage.toFixed(1)}%
              </span>
            </div>

            <div className="mt-3 h-2 w-full rounded-full bg-[var(--color-sand-soft)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--color-accent)]"
                style={{ width: `${scoreWidth}%` }}
              />
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-2.5 py-0.5 text-[12px] font-medium tabular-nums">
                {meta.paperType} · ×{meta.difficultyMultiplier.toFixed(2)}
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-2.5 py-0.5 text-[12px] font-medium tabular-nums">
                {questionCount} {questionCount === 1 ? 'question' : 'questions'}
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-2.5 py-0.5 text-[12px] font-medium">
                {formatMarkedDate(paper.createdAt)}
              </span>
            </div>
          </div>

          {/* Overall Feedback */}
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--color-fg)] mb-1.5">
              Overall feedback
            </h3>
            <p className="text-[14px] text-[var(--color-muted)] leading-relaxed">
              {paper.overallPaperFeedback}
            </p>
          </div>

          {/* Weak Chapters */}
          {paper.weakChapters.length > 0 && (
            <div>
              <h3 className="text-[13px] font-semibold text-[var(--color-fg)] mb-2.5">
                Weak chapters
              </h3>
              <div className="flex flex-wrap gap-2">
                {paper.weakChapters.map((chapter, idx) => (
                  <span
                    key={`${chapter}-${idx}`}
                    className="inline-flex items-center rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] px-3 py-1 text-[12px] font-medium"
                  >
                    {chapter}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Question by Question */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--color-line)]">
              <h3 className="text-[13px] font-semibold text-[var(--color-fg)]">
                Question by question
              </h3>
              <div className="flex items-center gap-3 text-[11px] text-[var(--color-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)]" />
                  Full
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-warning)]" />
                  Partial
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-danger)]" />
                  Zero
                </span>
              </div>
            </div>

            {paper.questionBreakdown.length > 0 ? (
              <div className="divide-y divide-[var(--color-line)]">
                {paper.questionBreakdown.map((q, idx) => (
                  <div
                    key={`${q.qNumber}-${idx}`}
                    className="py-3.5 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[var(--color-fg)] leading-snug">
                        {q.qNumber} · {q.topic}
                      </p>
                      <p className="mt-1 text-[13px] text-[var(--color-muted)] leading-relaxed">
                        {q.whyItHappened || q.handwritingObservation || q.targetedCorrection}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums ${getQuestionBadgeClasses(
                        q
                      )}`}
                    >
                      {q.marksAwarded} / {q.maxMarks}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-[13px] text-[var(--color-muted)]">
                No per-question breakdown recorded for this paper.
              </p>
            )}
          </div>

          {/* Delete Paper Action */}
          <div className="pt-2 pb-4">
            {deleteError && (
              <p className="mb-3 text-[13px] text-[var(--color-danger-ink)] bg-[var(--color-danger-soft)] rounded-[8px] px-3 py-2">
                {deleteError}
              </p>
            )}

            {!confirmingDelete ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--color-danger)]/35 px-4 min-h-[40px] text-[13px] font-medium text-[var(--color-danger-ink)] hover:bg-[var(--color-danger-soft)] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                Delete paper
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5 rounded-[12px] bg-[var(--color-danger-soft)] px-4 py-3">
                <span className="text-[13px] text-[var(--color-danger-ink)] font-medium mr-auto">
                  Remove this paper from your readiness?
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={deleting}
                  className="rounded-full bg-[var(--color-surface)] border border-[var(--color-line)] px-3.5 min-h-[34px] text-[12px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="rounded-full bg-[var(--color-danger)] text-[var(--color-on-fg)] px-3.5 min-h-[34px] text-[12px] font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
