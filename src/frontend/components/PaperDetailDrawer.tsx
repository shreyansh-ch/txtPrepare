import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, FileText, Flag, Loader2, Pencil, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT, SmoothCollapse, SPRING_DRAWER } from './motionPresets';
import {
  deriveWeakChaptersFromPaper,
  formatMarksFraction,
  getPaperPercentage,
  getSubjectCode,
  inferPaperMetadata,
  MAX_TITLE_LENGTH,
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
  onUploadAgain: () => void;
}

function formatShortMarkedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Recently';
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

function getQuestionBadgeClasses(q: PaperQuestion): string {
  if (q.marks === null) {
    return 'bg-[var(--color-sunk)] text-[var(--color-muted)]';
  }
  if (q.max !== null && q.max > 0 && q.marks >= q.max) {
    return 'bg-[var(--color-well-soft)] text-[var(--color-well-ink)]';
  }
  if (q.marks <= 0) {
    return 'bg-[var(--color-red-soft)] text-[var(--color-red-ink)]';
  }
  return 'bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)]';
}

function StepCheckGlyph({ check, isFirstLine }: { check: StepCheck; isFirstLine: boolean }) {
  // stepChecks[0] is always "skip", and "skip" renders no icon (not a dash)
  if (isFirstLine || check === 'skip') {
    return <span className="w-4 shrink-0" aria-hidden="true" />;
  }
  if (check === 'ok') {
    return (
      <span
        className="w-4 inline-flex items-center justify-center text-[var(--color-well-ink)] shrink-0 mt-0.5"
        aria-label="Correct step"
        title="Correct step"
      >
        <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
      </span>
    );
  }
  return (
    <span
      className="w-4 inline-flex items-center justify-center text-[var(--color-red-ink)] shrink-0 mt-0.5"
      aria-label="Incorrect step"
      title="Incorrect step"
    >
      <X className="w-3.5 h-3.5" strokeWidth={2.4} />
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
  onUploadAgain,
}) => {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [savingTitle, setSavingTitle] = useState(false);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [expandedQuestions, setExpandedQuestions] = useState<Set<number>>(new Set());
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
    setDeleteError(null);
    setIsEditingTitle(false);
    setDraftTitle(paper?.title ?? '');
    setSavingTitle(false);
    setRenameError(null);

    // Auto-expand up to the first 2 questions that contain a wrong step
    const initialExpanded = new Set<number>();
    if (paper) {
      let opened = 0;
      paper.questions.forEach((q, idx) => {
        if (opened < 2 && q.steps.length > 0 && q.stepChecks.some((c, i) => i > 0 && c === 'wrong')) {
          initialExpanded.add(idx);
          opened += 1;
        }
      });
    }
    setExpandedQuestions(initialExpanded);
  }, [paper?.id]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const meta = paper ? inferPaperMetadata(paper) : null;
  const subjectCode = paper ? getSubjectCode(paper.subject) : null;
  const pct = paper ? getPaperPercentage(paper) : null;
  const scoreWidth = pct !== null ? Math.max(4, Math.min(100, pct)) : 0;
  const questionCount = paper ? paper.questions.length : 0;
  const unscoredCount = paper?.unscored ?? 0;
  const markedCount = Math.max(0, questionCount - unscoredCount);
  const isNothingMarked = Boolean(
    paper && paper.marks === null && (questionCount === 0 || unscoredCount >= questionCount)
  );

  const toggleWorking = (idx: number) => {
    setExpandedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleStartEditTitle = () => {
    if (!paper) return;
    setDraftTitle(paper.title);
    setRenameError(null);
    setIsEditingTitle(true);
  };

  const handleCancelEditTitle = () => {
    if (!paper) return;
    setIsEditingTitle(false);
    setDraftTitle(paper.title);
    setRenameError(null);
  };

  const handleSaveTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paper) return;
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
    if (!paper) return;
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
    <AnimatePresence>
      {paper && meta && subjectCode && (
        <div
          key="paper-detail-drawer"
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="paper-drawer-title"
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="fixed inset-0 bg-[var(--color-scrim)] backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={SPRING_DRAWER}
            className="tm-shadow-float relative z-10 w-full sm:w-[540px] max-w-full h-full bg-[var(--color-surface)] border-l border-[var(--color-line)] flex flex-col overflow-hidden"
          >
            <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
          {/* Header */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-[6px] border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-muted)] px-2 py-0.5 text-[11.5px] font-medium">
                  {meta.paperNumber ? `${subjectCode} · ${meta.paperNumber}` : subjectCode}
                </span>
                {loadingDetail && (
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-[var(--color-muted)]"
                    aria-label="Refreshing paper details"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close paper details"
                className="shrink-0 w-9 h-9 rounded-[8px] flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.8} />
              </button>
            </div>

            {isEditingTitle ? (
              <form onSubmit={handleSaveTitle} className="space-y-2.5">
                <input
                  ref={titleInputRef}
                  type="text"
                  maxLength={MAX_TITLE_LENGTH}
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  disabled={savingTitle}
                  aria-label="Paper title"
                  className="tm-input !h-[42px] font-medium"
                />
                {renameError && (
                  <p role="alert" className="text-[12.5px] text-[var(--color-red-ink)]">
                    {renameError}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingTitle}
                    className="h-[34px] px-4 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[13px] font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  >
                    {savingTitle ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEditTitle}
                    disabled={savingTitle}
                    className="h-[34px] px-4 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] text-[13px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex items-start justify-between gap-3">
                <h2
                  id="paper-drawer-title"
                  className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.015em] text-[var(--color-fg)] leading-snug break-words"
                >
                  {paper.title}
                </h2>
                <button
                  type="button"
                  onClick={handleStartEditTitle}
                  aria-label="Rename paper"
                  className="mt-0.5 shrink-0 inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[8px] text-[13px] font-medium text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.7} aria-hidden="true" />
                  <span>Rename</span>
                </button>
              </div>
            )}

            <p className="text-[13px] text-[var(--color-muted)] tabular-nums">
              {isNothingMarked
                ? `Uploaded ${formatShortMarkedDate(paper.createdAt)} · 0 of ${questionCount} questions marked`
                : unscoredCount > 0
                  ? `Marked ${formatShortMarkedDate(paper.createdAt)} · ${markedCount} of ${questionCount} questions marked`
                  : `Marked ${formatShortMarkedDate(paper.createdAt)} · ${questionCount} ${
                      questionCount === 1 ? 'question' : 'questions'
                    }`}
            </p>
          </div>

          {detailError && (
            <div
              role="alert"
              className="rounded-[8px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] px-3.5 py-2.5 text-[13px]"
            >
              {detailError}
            </div>
          )}

          {/* Score Summary OR Nothing Marked Callout */}
          {isNothingMarked ? (
            <div className="rounded-[12px] bg-[var(--color-sunk)] p-5 space-y-3">
              <h3 className="text-[16px] font-semibold text-[var(--color-fg)]">
                We couldn&apos;t mark any questions on this paper
              </h3>
              <p className="text-[13.5px] text-[var(--color-muted)] leading-relaxed">
                So there&apos;s no score this time. The reasons are listed below, question by
                question. Clearer photos usually fix it.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onUploadAgain}
                  className="h-[40px] px-4 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[13.5px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Upload again
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-[40px] sm:text-[44px] font-semibold tracking-[-0.03em] leading-none text-[var(--color-fg)] tabular-nums">
                  {formatMarksFraction(paper.marks, paper.max)}
                </span>
                {pct !== null && (
                  <span className="text-[16px] font-medium text-[var(--color-muted)] tabular-nums">
                    {pct.toFixed(1)}%
                  </span>
                )}
              </div>

              <div className="h-1.5 w-full rounded-full bg-[var(--color-sunk)] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-[var(--color-primary)] origin-left"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: scoreWidth / 100 }}
                  transition={{ duration: 0.55, delay: 0.1, ease: EASE_OUT }}
                  style={{ width: '100%' }}
                />
              </div>

              {unscoredCount > 0 && (
                <div className="space-y-2 pt-0.5">
                  <p className="text-[13px] text-[var(--color-muted)]">
                    Score covers the {markedCount}{' '}
                    {markedCount === 1 ? 'question' : 'questions'} we could mark.
                  </p>
                  <span className="inline-flex items-center rounded-[8px] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] px-3 py-1 text-[12.5px] font-medium">
                    {unscoredCount} of {questionCount} questions need checking
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Warnings returned by POST /api/grade */}
          {paper.warnings && paper.warnings.length > 0 && (
            <div
              role="note"
              aria-label="Upload warnings"
              className="rounded-[8px] bg-[var(--color-taupe-soft)] px-3.5 py-2.5 text-[13px] text-[var(--color-taupe-ink)] space-y-1.5"
            >
              {paper.warnings.map((warning, idx) => (
                <p key={idx} className="flex items-start gap-2 leading-snug">
                  <FileText className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.7} aria-hidden="true" />
                  <span>{warning}</span>
                </p>
              ))}
            </div>
          )}

          {/* Weak Chapters in this paper */}
          {weakChapters.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-[13px] font-semibold text-[var(--color-fg)]">
                Weak chapters in this paper
              </h3>
              <div className="flex flex-wrap gap-2">
                {weakChapters.map((chapter, idx) => (
                  <span
                    key={`${chapter}-${idx}`}
                    className="inline-flex items-center rounded-[8px] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] px-2.5 py-1 text-[12.5px] font-medium"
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
              <h3 className="text-[14px] font-semibold text-[var(--color-fg)]">
                Question by question
              </h3>
              <div className="flex items-center gap-3 text-[12px] text-[var(--color-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-[var(--color-well-ink)]" strokeWidth={2.2} aria-hidden="true" />
                  Right
                </span>
                <span className="inline-flex items-center gap-1">
                  <X className="w-3.5 h-3.5 text-[var(--color-red-ink)]" strokeWidth={2.2} aria-hidden="true" />
                  Wrong
                </span>
              </div>
            </div>

            {paper.questions.length > 0 ? (
              <div className="divide-y divide-[var(--color-line)]">
                {paper.questions.map((q, idx) => {
                  const firstWrongIdx = q.stepChecks.findIndex(
                    (check, stepIdx) => stepIdx > 0 && check === 'wrong'
                  );
                  const isWorkingOpen = expandedQuestions.has(idx);

                  return (
                    <div key={`${q.q}-${idx}`} className="py-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <p className="text-[14.5px] font-semibold text-[var(--color-fg)] leading-snug">
                            {q.chapter ? `${q.q} · ${q.chapter}` : q.q}
                          </p>
                          {q.explanation && (
                            <p className="text-[13.5px] text-[var(--color-muted)] leading-relaxed">
                              {q.explanation}
                            </p>
                          )}
                        </div>

                        <span
                          className={`shrink-0 inline-flex items-center rounded-[8px] px-2.5 py-0.5 text-[12.5px] font-semibold tabular-nums ${getQuestionBadgeClasses(
                            q
                          )}`}
                        >
                          {q.marks === null ? 'Not marked' : formatMarksFraction(q.marks, q.max)}
                        </span>
                      </div>

                      {/* Review flag banner */}
                      {q.review && (
                        <div className="rounded-[8px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] px-3 py-2 text-[12.5px] font-medium flex items-start gap-2">
                          <Flag className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" />
                          <span>Check this mark.</span>
                        </div>
                      )}

                      {/* First mistake callout pulled out above working */}
                      {firstWrongIdx >= 0 && q.steps[firstWrongIdx] && (
                        <div className="rounded-[8px] bg-[var(--color-red-soft)] px-3.5 py-2.5 space-y-0.5">
                          <p className="text-[12px] font-semibold text-[var(--color-red-ink)]">
                            First mistake, line {firstWrongIdx + 1}
                          </p>
                          <p className="text-[13.5px] text-[var(--color-fg)] break-words tabular-nums">
                            {q.steps[firstWrongIdx]}
                          </p>
                        </div>
                      )}

                      {/* Collapsible working lines */}
                      {q.steps.length > 0 && (
                        <div className="space-y-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => toggleWorking(idx)}
                            aria-expanded={isWorkingOpen}
                            className="tm-press text-[13px] font-medium text-[var(--color-fg)] hover:underline underline-offset-[4px] cursor-pointer"
                          >
                            {isWorkingOpen
                              ? 'Hide working'
                              : `Show working, ${q.steps.length} ${
                                  q.steps.length === 1 ? 'line' : 'lines'
                                }`}
                          </button>

                          <SmoothCollapse open={isWorkingOpen}>
                            <ol
                              aria-label={`Working steps for ${q.q}`}
                              className="rounded-[10px] bg-[var(--color-sunk)] p-2 space-y-0.5"
                            >
                              {q.steps.map((step, stepIdx) => {
                                const check: StepCheck = q.stepChecks[stepIdx] ?? 'skip';
                                const isFirstWrong = stepIdx === firstWrongIdx;
                                return (
                                  <li
                                    key={stepIdx}
                                    className={`px-2.5 py-1.5 rounded-[6px] flex items-start gap-2.5 text-[13px] leading-relaxed transition-colors ${
                                      isFirstWrong
                                        ? 'bg-[var(--color-red-soft)] text-[var(--color-red-ink)] font-medium'
                                        : 'text-[var(--color-fg)]'
                                    }`}
                                  >
                                    <span className="w-4 text-[12px] text-[var(--color-muted)] tabular-nums shrink-0 mt-0.5">
                                      {stepIdx + 1}
                                    </span>
                                    <StepCheckGlyph check={check} isFirstLine={stepIdx === 0} />
                                    <span className="break-words min-w-0 flex-1 tabular-nums">
                                      {step}
                                    </span>
                                    {isFirstWrong && (
                                      <span className="text-[11.5px] font-medium text-[var(--color-red-ink)] shrink-0 whitespace-nowrap mt-0.5">
                                        first mistake
                                      </span>
                                    )}
                                  </li>
                                );
                              })}
                            </ol>
                          </SmoothCollapse>
                        </div>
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
          <div className="pt-3 pb-4 border-t border-[var(--color-line)]">
            <SmoothCollapse open={Boolean(deleteError)}>
              <p className="mb-3 text-[13px] text-[var(--color-red-ink)] bg-[var(--color-red-soft)] rounded-[8px] px-3 py-2">
                {deleteError}
              </p>
            </SmoothCollapse>

            <AnimatePresence mode="wait" initial={false}>
              {!confirmingDelete ? (
                <motion.button
                  key="delete-trigger"
                  type="button"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  onClick={() => setConfirmingDelete(true)}
                  className="tm-press inline-flex items-center gap-2 rounded-[8px] border border-[var(--color-red)]/35 px-4 h-[40px] text-[13.5px] font-medium text-[var(--color-red-ink)] hover:bg-[var(--color-red-soft)] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                  Delete paper
                </motion.button>
              ) : (
                <motion.div
                  key="delete-confirm"
                  initial={{ opacity: 0, y: 4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="flex flex-wrap items-center gap-2.5 rounded-[10px] bg-[var(--color-red-soft)] px-4 py-3"
                >
                  <span className="text-[13px] text-[var(--color-red-ink)] font-medium mr-auto">
                    Remove this paper from your readiness?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={deleting}
                    className="tm-press rounded-[8px] bg-[var(--color-surface)] border border-[var(--color-line)] px-3.5 h-[34px] text-[12.5px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    disabled={deleting}
                    className="tm-press rounded-[8px] bg-[var(--color-red)] text-white px-3.5 h-[34px] text-[12.5px] font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  >
                    {deleting ? 'Deleting…' : 'Delete'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
