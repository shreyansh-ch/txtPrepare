import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Loader2, Pencil, Trash2, X } from 'lucide-react';
import {
  deriveWeakChaptersFromPaper,
  formatMarksFraction,
  getPaperPercentage,
  getSubjectCode,
  inferPaperMetadata,
  MAX_TITLE_LENGTH,
  questionNeedsChecking,
  type Paper,
  type PaperQuestion,
  type StepCheck,
} from '../../backend';

interface PaperDetailDrawerProps {
  paper: Paper | null;
  loadingDetail?: boolean;
  detailError?: string | null;
  onClose: () => void;
  onRenameTitle: (paperId: string, nextTitle: string) => Promise<void>;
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

function getQuestionBadgeClasses(q: PaperQuestion): string {
  if (q.marks === null || q.max === null || q.max <= 0) {
    return 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]';
  }
  if (q.marks >= q.max) {
    return 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]';
  }
  if (q.marks <= 0) {
    return 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]';
  }
  return 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]';
}

function StepCheckIcon({ check, isFirstLine }: { check: StepCheck; isFirstLine: boolean }) {
  // stepChecks[0] is always "skip", and "skip" renders no icon (not a dash)
  if (isFirstLine || check === 'skip') {
    return <span className="w-4 shrink-0" aria-hidden="true" />;
  }
  if (check === 'ok') {
    return (
      <span
        className="mt-0.5 w-4 h-4 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] inline-flex items-center justify-center shrink-0"
        aria-label="Correct step"
        title="Correct step"
      >
        <Check className="w-2.5 h-2.5" strokeWidth={2.4} />
      </span>
    );
  }
  return (
    <span
      className="mt-0.5 w-4 h-4 rounded-full bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)] inline-flex items-center justify-center shrink-0"
      aria-label="Incorrect step"
      title="Incorrect step"
    >
      <X className="w-2.5 h-2.5" strokeWidth={2.4} />
    </span>
  );
}

export const PaperDetailDrawer: React.FC<PaperDetailDrawerProps> = ({
  paper,
  loadingDetail = false,
  detailError = null,
  onClose,
  onRenameTitle,
  onDelete,
}) => {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [savingTitle, setSavingTitle] = useState(false);
  const [renameError, setRenameError] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
    setDeleteError(null);
    setIsEditingTitle(false);
    setDraftTitle(paper?.title ?? '');
    setSavingTitle(false);
    setRenameError(null);
  }, [paper?.id]);

  useEffect(() => {
    if (isEditingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isEditingTitle]);

  useEffect(() => {
    if (!paper) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isEditingTitle) {
          setIsEditingTitle(false);
          setDraftTitle(paper.title);
          setRenameError(null);
        } else {
          onClose();
        }
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [paper, isEditingTitle, onClose]);

  const weakChapters = useMemo(
    () => (paper ? deriveWeakChaptersFromPaper(paper) : []),
    [paper]
  );

  if (!paper) return null;

  const meta = inferPaperMetadata(paper);
  const subjectCode = getSubjectCode(paper.subject);
  const pct = getPaperPercentage(paper);
  const scoreWidth = pct !== null ? Math.max(4, Math.min(100, pct)) : 0;
  const questionCount = paper.questions.length;
  const unscoredCount = paper.unscored ?? 0;

  const handleStartEditTitle = () => {
    setDraftTitle(paper.title);
    setRenameError(null);
    setIsEditingTitle(true);
  };

  const handleCancelEditTitle = () => {
    setIsEditingTitle(false);
    setDraftTitle(paper.title);
    setRenameError(null);
  };

  const handleSaveTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftTitle.trim().slice(0, MAX_TITLE_LENGTH);
    if (!cleaned) {
      setRenameError('Please enter a paper title.');
      return;
    }
    if (cleaned === paper.title) {
      setIsEditingTitle(false);
      setRenameError(null);
      return;
    }

    setSavingTitle(true);
    setRenameError(null);
    try {
      await onRenameTitle(paper.id, cleaned);
      setIsEditingTitle(false);
    } catch (err: unknown) {
      setRenameError(err instanceof Error ? err.message : 'Unable to update title right now.');
    } finally {
      setSavingTitle(false);
    }
  };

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
      <aside className="tp-animate-drawer relative z-10 w-full sm:w-[540px] max-w-full h-full bg-[var(--color-surface)] border-l border-[var(--color-line)] flex flex-col overflow-hidden">
        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-[6px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-2 py-0.5 text-[11px] font-mono">
                  {meta.paperNumber ? `${subjectCode} · ${meta.paperNumber}` : subjectCode}
                </span>
                {loadingDetail && (
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-[var(--color-muted)]"
                    aria-label="Refreshing paper details"
                  />
                )}
              </div>

              {isEditingTitle ? (
                <form onSubmit={handleSaveTitle} className="mt-2.5 space-y-2">
                  <input
                    ref={titleInputRef}
                    type="text"
                    maxLength={MAX_TITLE_LENGTH}
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    disabled={savingTitle}
                    aria-label="Paper title"
                    className="w-full rounded-[8px] border border-[var(--color-accent-ink)] bg-[var(--color-bg)] px-3 py-1.5 text-[16px] font-medium text-[var(--color-fg)] focus:outline-none"
                  />
                  {renameError && (
                    <p role="alert" className="text-[12px] text-[var(--color-danger-ink)]">
                      {renameError}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={savingTitle}
                      className="rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] px-3.5 min-h-[32px] text-[12px] font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
                    >
                      {savingTitle ? 'Saving…' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEditTitle}
                      disabled={savingTitle}
                      className="rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] px-3.5 min-h-[32px] text-[12px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-2.5 flex items-start gap-2">
                  <h2
                    id="paper-drawer-title"
                    className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--color-fg)] leading-snug break-words"
                  >
                    {paper.title}
                  </h2>
                  <button
                    type="button"
                    onClick={handleStartEditTitle}
                    aria-label="Edit paper title"
                    title="Edit paper title"
                    className="mt-0.5 shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              )}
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

          {detailError && (
            <div
              role="alert"
              className="rounded-[8px] bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)] px-3.5 py-2.5 text-[13px]"
            >
              {detailError}
            </div>
          )}

          {/* Warnings returned by POST /api/grade */}
          {paper.warnings && paper.warnings.length > 0 && (
            <div
              role="note"
              aria-label="Upload warnings"
              className="rounded-[8px] bg-[var(--color-sand-soft)]/70 border border-[var(--color-line)] px-3.5 py-2.5 text-[12.5px] text-[var(--color-sand-ink)] space-y-1"
            >
              {paper.warnings.map((warning, idx) => (
                <p key={idx} className="leading-snug">
                  {warning}
                </p>
              ))}
            </div>
          )}

          {/* Score Summary */}
          <div>
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-[40px] sm:text-[46px] font-semibold tracking-[-0.03em] leading-none text-[var(--color-fg)] tabular-nums">
                {formatMarksFraction(paper.marks, paper.max)}
              </span>
              {pct !== null && (
                <span className="text-[19px] font-medium text-[var(--color-muted)] tabular-nums">
                  {pct.toFixed(1)}%
                </span>
              )}
            </div>

            {unscoredCount > 0 && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] px-3 py-1.5 text-[12.5px] font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                <span>
                  {unscoredCount} of {questionCount} questions need checking
                </span>
              </div>
            )}

            <div className="mt-3 h-2 w-full rounded-full bg-[var(--color-sand-soft)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-300"
                style={{ width: `${scoreWidth}%` }}
              />
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-2.5 py-0.5 text-[12px] font-medium">
                {meta.paperType}
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-2.5 py-0.5 text-[12px] font-medium tabular-nums">
                {questionCount} {questionCount === 1 ? 'question' : 'questions'}
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-2.5 py-0.5 text-[12px] font-medium">
                {formatMarkedDate(paper.createdAt)}
              </span>
            </div>
          </div>

          {/* Weak Chapters */}
          {weakChapters.length > 0 && (
            <div>
              <h3 className="text-[13px] font-semibold text-[var(--color-fg)] mb-2.5">
                Weak chapters
              </h3>
              <div className="flex flex-wrap gap-2">
                {weakChapters.map((chapter, idx) => (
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

            {paper.questions.length > 0 ? (
              <div className="divide-y divide-[var(--color-line)]">
                {paper.questions.map((q, idx) => {
                  const qNeedsCheck = questionNeedsChecking(q);
                  return (
                    <div key={`${q.q}-${idx}`} className="py-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[14px] font-medium text-[var(--color-fg)] leading-snug">
                              {q.chapter ? `${q.q} · ${q.chapter}` : q.q}
                            </p>
                            {q.review && (
                              <span className="inline-flex items-center rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] px-2 py-0.5 text-[11px] font-medium">
                                Check this mark
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 flex flex-col items-end">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums ${getQuestionBadgeClasses(
                              q
                            )}`}
                          >
                            {formatMarksFraction(q.marks, q.max)}
                          </span>
                          {qNeedsCheck && (
                            <span className="text-[11px] text-[var(--color-warning-ink)] mt-0.5">
                              needs checking
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Working lines: stepChecks[i] belongs to steps[i]; stepChecks[0] & "skip" show no icon */}
                      {q.steps.length > 0 && (
                        <ul
                          aria-label={`Working steps for ${q.q}`}
                          className="rounded-[8px] bg-[var(--color-bg)] px-3 py-2.5 space-y-2"
                        >
                          {q.steps.map((step, stepIdx) => {
                            const check: StepCheck = q.stepChecks[stepIdx] ?? 'skip';
                            return (
                              <li
                                key={stepIdx}
                                className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-[var(--color-fg)]"
                              >
                                <StepCheckIcon check={check} isFirstLine={stepIdx === 0} />
                                <span className="font-mono break-words min-w-0 flex-1">
                                  {step}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      {q.explanation && (
                        <p className="text-[13px] text-[var(--color-muted)] leading-relaxed">
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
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
