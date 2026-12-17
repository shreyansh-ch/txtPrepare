import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  FileText,
  Image as ImageIcon,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import {
  buildPageNotes,
  classifyUploadFile,
  formatBytesCompact,
  isAcceptedUploadFile,
  MAX_TITLE_LENGTH,
  MAX_TOTAL_FILES,
  prepareUploadFiles,
  validateUploadLimits,
  type GradePaperPayload,
  type GradeStage,
  type MathSubject,
} from '../../backend';

interface UploadPageProps {
  onSubmitPaper: (payload: GradePaperPayload) => Promise<void>;
}

interface QueuedFile {
  id: string;
  file: File;
}

function makeFileId(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`;
}

function detectSubjectFromFileName(fileName: string): MathSubject | null {
  const lower = fileName.toLowerCase();
  if (
    lower.includes('amath') ||
    lower.includes('a-math') ||
    lower.includes('a_math') ||
    lower.includes('a math') ||
    lower.includes('additional') ||
    lower.includes('k341') ||
    lower.includes('4049')
  ) {
    return 'A Maths';
  }
  if (
    lower.includes('emath') ||
    lower.includes('e-math') ||
    lower.includes('e_math') ||
    lower.includes('e math') ||
    lower.includes('elementary') ||
    lower.includes('k310') ||
    lower.includes('4052')
  ) {
    return 'E Maths';
  }
  return null;
}

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

interface FileBucketProps {
  id: string;
  label: string;
  required?: boolean;
  description: string;
  helperText?: string;
  items: QueuedFile[];
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveFile: (id: string) => void;
  onMoveFile: (index: number, direction: -1 | 1) => void;
  onReorderFiles: (fromIndex: number, toIndex: number) => void;
}

const FileBucket: React.FC<FileBucketProps> = ({
  id,
  label,
  required = false,
  description,
  helperText,
  items,
  onAddFiles,
  onRemoveFile,
  onMoveFile,
  onReorderFiles,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedIndex === null) {
      setIsDraggingOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (draggedIndex !== null) {
      setDraggedIndex(null);
      return;
    }
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(e.dataTransfer.files);
    }
  };

  return (
    <section aria-labelledby={`${id}-label`} className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 id={`${id}-label`} className="text-[14px] font-medium text-[var(--color-fg)]">
            {label}
          </h2>
          <span
            className={`text-[11px] font-medium rounded-full px-2 py-0.5 ${
              required
                ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]'
                : 'bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)]'
            }`}
          >
            {required ? 'Required' : 'Optional'}
          </span>
        </div>
        {items.length > 0 && (
          <span className="text-[12px] text-[var(--color-muted)] tabular-nums">
            {items.length} {items.length === 1 ? 'file' : 'files'}
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        id={`${id}-input`}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.heif,application/pdf,image/png,image/jpeg,image/webp,image/heic,image/heif"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onAddFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-[14px] border-[1.5px] border-dashed transition-colors ${
          isDraggingOver
            ? 'border-[var(--color-accent-ink)] bg-[var(--color-accent-soft)]/35'
            : 'border-[var(--color-sand)]/70 bg-[var(--color-surface)] hover:border-[var(--color-accent-ink)]/60'
        }`}
      >
        <div
          onClick={() => inputRef.current?.click()}
          className={`px-5 ${items.length > 0 ? 'py-4' : 'py-6'} flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Upload className="w-4 h-4" strokeWidth={1.6} />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-medium text-[var(--color-fg)] leading-snug">
                {description}
              </p>
              <p className="text-[12px] text-[var(--color-muted)] mt-0.5">
                Drag and drop or choose PDF, PNG, JPEG, WEBP, or HEIC files
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
            className="self-start sm:self-center shrink-0 inline-flex items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] px-4 min-h-[36px] text-[13px] font-medium text-[var(--color-fg)] transition-colors cursor-pointer"
          >
            {items.length > 0 ? 'Add more' : 'Choose files'}
          </button>
        </div>

        {items.length > 0 && (
          <ul
            aria-label={`${label} files`}
            className="border-t border-[var(--color-line)] divide-y divide-[var(--color-line)]"
          >
            {items.map((item, idx) => {
              const kind = classifyUploadFile(item.file);
              const accepted = isAcceptedUploadFile(item.file);

              return (
                <li
                  key={item.id}
                  draggable
                  onDragStart={() => setDraggedIndex(idx)}
                  onDragEnd={() => setDraggedIndex(null)}
                  onDragOver={(e) => {
                    if (draggedIndex !== null) {
                      e.preventDefault();
                    }
                  }}
                  onDrop={(e) => {
                    if (draggedIndex !== null && draggedIndex !== idx) {
                      e.preventDefault();
                      e.stopPropagation();
                      onReorderFiles(draggedIndex, idx);
                    }
                    setDraggedIndex(null);
                  }}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 bg-[var(--color-surface)] first:rounded-none last:rounded-b-[12px]"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        !accepted
                          ? 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]'
                          : 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]'
                      }`}
                      aria-hidden="true"
                    >
                      {!accepted ? (
                        <AlertCircle className="w-4 h-4" strokeWidth={1.7} />
                      ) : kind === 'pdf' ? (
                        <FileText className="w-4 h-4" strokeWidth={1.6} />
                      ) : (
                        <ImageIcon className="w-4 h-4" strokeWidth={1.6} />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-medium text-[var(--color-fg)] truncate leading-snug">
                        {item.file.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[var(--color-muted)]">
                        <span className="tabular-nums">{formatBytesCompact(item.file.size)}</span>
                        {!accepted && (
                          <span className="font-medium text-[var(--color-warning-ink)]">
                            This file will be skipped
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {items.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => onMoveFile(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${item.file.name} up`}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.8} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveFile(idx, 1)}
                          disabled={idx === items.length - 1}
                          aria-label={`Move ${item.file.name} down`}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.8} />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveFile(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-danger-ink)] hover:bg-[var(--color-danger-soft)]/70 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.8} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {helperText && <p className="text-[12px] text-[var(--color-muted)]">{helperText}</p>}
    </section>
  );
};

export const UploadPage: React.FC<UploadPageProps> = ({ onSubmitPaper }) => {
  const abortRef = useRef<AbortController | null>(null);
  const manualSubjectRef = useRef(false);

  const [worksheetItems, setWorksheetItems] = useState<QueuedFile[]>([]);
  const [workingItems, setWorkingItems] = useState<QueuedFile[]>([]);
  const [answerItems, setAnswerItems] = useState<QueuedFile[]>([]);
  const [paperTitle, setPaperTitle] = useState('');
  const [subject, setSubject] = useState<MathSubject>('A Maths');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stage, setStage] = useState<GradeStage>('preparing');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSubmitting) {
      setElapsedSeconds(0);
      return;
    }
    const intervalId = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isSubmitting]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const allRawFiles = useMemo(
    () => [
      ...worksheetItems.map((i) => i.file),
      ...workingItems.map((i) => i.file),
      ...answerItems.map((i) => i.file),
    ],
    [worksheetItems, workingItems, answerItems]
  );

  const totalFilesCount = allRawFiles.length;
  const totalRawBytes = useMemo(
    () => allRawFiles.reduce((sum, f) => sum + f.size, 0),
    [allRawFiles]
  );

  const addToBucket = (
    setter: React.Dispatch<React.SetStateAction<QueuedFile[]>>,
    incoming: FileList | File[],
    allowAutoDetectSubject = false
  ) => {
    setError(null);
    const list = Array.from(incoming);
    if (list.length === 0) return;

    if (allowAutoDetectSubject && !manualSubjectRef.current) {
      for (const f of list) {
        const detected = detectSubjectFromFileName(f.name);
        if (detected) {
          setSubject(detected);
          break;
        }
      }
    }

    setter((prev) => [...prev, ...list.map((file) => ({ id: makeFileId(file), file }))]);
  };

  const removeFromBucket = (
    setter: React.Dispatch<React.SetStateAction<QueuedFile[]>>,
    id: string
  ) => {
    setError(null);
    setter((prev) => prev.filter((item) => item.id !== id));
  };

  const moveInBucket = (
    setter: React.Dispatch<React.SetStateAction<QueuedFile[]>>,
    index: number,
    direction: -1 | 1
  ) => {
    setter((prev) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  };

  const reorderInBucket = (
    setter: React.Dispatch<React.SetStateAction<QueuedFile[]>>,
    fromIndex: number,
    toIndex: number
  ) => {
    setter((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  };

  const handleStartMarking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (worksheetItems.length === 0 || isSubmitting) return;

    setError(null);

    if (totalFilesCount > MAX_TOTAL_FILES) {
      setError(
        `Too many files (${totalFilesCount} selected). The maximum is ${MAX_TOTAL_FILES} files in total — please remove some photos or combine pages into a PDF.`
      );
      return;
    }

    setIsSubmitting(true);
    setStage('preparing');
    setElapsedSeconds(0);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const [preparedWorksheet, preparedWorking, preparedAnswers] = await Promise.all([
        prepareUploadFiles(worksheetItems.map((i) => i.file)),
        prepareUploadFiles(workingItems.map((i) => i.file)),
        prepareUploadFiles(answerItems.map((i) => i.file)),
      ]);

      if (controller.signal.aborted) {
        setIsSubmitting(false);
        return;
      }

      const validation = validateUploadLimits([
        ...preparedWorksheet,
        ...preparedWorking,
        ...preparedAnswers,
      ]);
      if (!validation.valid) {
        setError(validation.error);
        setIsSubmitting(false);
        return;
      }

      const pageNotes = buildPageNotes({
        worksheet: preparedWorksheet,
        working: preparedWorking,
        answers: preparedAnswers,
      });

      const trimmedTitle = paperTitle.trim().slice(0, MAX_TITLE_LENGTH);

      await onSubmitPaper({
        worksheet: preparedWorksheet,
        working: preparedWorking,
        answers: preparedAnswers,
        subject,
        title: trimmedTitle || undefined,
        pageNotes,
        signal: controller.signal,
        onStageChange: (nextStage) => setStage(nextStage),
      });
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError' || controller.signal.aborted) {
        setIsSubmitting(false);
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to mark this paper right now. Please try again.'
      );
      setIsSubmitting(false);
    } finally {
      abortRef.current = null;
    }
  };

  const handleCancelMarking = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSubmitting(false);
  };

  const stageHeadline =
    stage === 'preparing'
      ? 'Preparing your photos for upload…'
      : stage === 'waking'
        ? 'Waking up the marking server…'
        : stage === 'retrying'
          ? 'Connection dropped — waking up the server to retry…'
          : 'Marking your paper… this can take up to 2 minutes';

  const activeStepIndex =
    stage === 'preparing'
      ? 0
      : stage === 'waking' || stage === 'retrying'
        ? 1
        : elapsedSeconds < 45
          ? 2
          : 3;

  const progressSteps = [
    'Optimising photos and checking upload limits',
    'Waking up the marking server',
    'Uploading your files and checking each step against SEAB marking',
    'Finalising marks and updating your readiness',
  ];

  const progressPercent =
    stage === 'preparing'
      ? 12
      : stage === 'waking'
        ? Math.min(35, 18 + Math.round((elapsedSeconds / 90) * 17))
        : stage === 'retrying'
          ? 35
          : Math.min(94, 40 + Math.round((elapsedSeconds / 120) * 54));

  const previewNotes = useMemo(
    () =>
      buildPageNotes({
        worksheet: worksheetItems.map((i) => i.file),
        working: workingItems.map((i) => i.file),
        answers: answerItems.map((i) => i.file),
      }),
    [worksheetItems, workingItems, answerItems]
  );

  return (
    <div className="max-w-[680px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
      <div className="mb-7">
        <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] text-[var(--color-fg)] leading-tight">
          Upload a paper
        </h1>
        <p className="mt-1.5 text-[15px] text-[var(--color-muted)]">
          Upload a worksheet or exam paper as PDFs or photos. Add separate working or an answer key if you have them.
        </p>
      </div>

      {isSubmitting ? (
        <div
          className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-7"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-start justify-between gap-3.5">
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                className="w-11 h-11 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <Loader2 className="w-5 h-5 animate-spin" strokeWidth={1.7} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[17px] sm:text-[18px] font-semibold tracking-[-0.015em] text-[var(--color-fg)] leading-snug">
                  {stageHeadline}
                </h2>
                {previewNotes && (
                  <p className="text-[13px] text-[var(--color-muted)] mt-0.5">{previewNotes}</p>
                )}
              </div>
            </div>

            <span className="shrink-0 font-mono text-[12px] text-[var(--color-muted)] tabular-nums pt-1">
              {formatElapsed(elapsedSeconds)}
            </span>
          </div>

          <div className="mt-6 h-1.5 w-full rounded-full bg-[var(--color-sand-soft)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-700"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <ol className="mt-6 space-y-3.5">
            {progressSteps.map((stepLabel, idx) => {
              const isDone = idx < activeStepIndex;
              const isCurrent = idx === activeStepIndex;

              return (
                <li key={idx} className="flex items-center gap-3">
                  {isDone ? (
                    <span className="w-5 h-5 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" strokeWidth={2.2} />
                    </span>
                  ) : isCurrent ? (
                    <span className="w-5 h-5 rounded-full border-2 border-[var(--color-accent-ink)] flex items-center justify-center shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent-ink)]" />
                    </span>
                  ) : (
                    <span className="w-5 h-5 rounded-full border border-[var(--color-line)] shrink-0" />
                  )}
                  <span
                    className={`text-[14px] ${
                      isCurrent
                        ? 'font-medium text-[var(--color-fg)]'
                        : isDone
                          ? 'text-[var(--color-fg)]'
                          : 'text-[var(--color-muted)]'
                    }`}
                  >
                    {stepLabel}
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="mt-6 rounded-[8px] bg-[var(--color-bg)] px-4 py-3 text-[13px] text-[var(--color-muted)] leading-relaxed">
            {stage === 'waking'
              ? 'The server sleeps when idle — checking readiness every 5 seconds (up to 90 seconds) before uploading.'
              : stage === 'retrying'
                ? 'Waiting 10 seconds and checking server health before retrying your upload automatically.'
                : 'Marking your paper… this can take up to 2 minutes. Keep this tab open until it finishes.'}
          </div>

          <div className="mt-6 pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[13px] text-[var(--color-muted)]">
              Your dashboard updates automatically when marking finishes.
            </p>
            <button
              type="button"
              onClick={handleCancelMarking}
              className="self-start sm:self-auto rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] px-4 min-h-[38px] text-[13px] font-medium text-[var(--color-fg)] transition-colors cursor-pointer"
            >
              Cancel marking
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleStartMarking} className="space-y-6">
          {/* 1. Worksheet or exam paper (required) */}
          <FileBucket
            id="upload-worksheet"
            label="Worksheet or exam paper"
            required
            description="Add the question paper or worksheet"
            items={worksheetItems}
            onAddFiles={(files) => addToBucket(setWorksheetItems, files, true)}
            onRemoveFile={(id) => removeFromBucket(setWorksheetItems, id)}
            onMoveFile={(idx, dir) => moveInBucket(setWorksheetItems, idx, dir)}
            onReorderFiles={(from, to) => reorderInBucket(setWorksheetItems, from, to)}
          />

          {/* 2. Your working (optional) */}
          <FileBucket
            id="upload-working"
            label="Your working"
            description="Add separate pages of handwritten working"
            helperText="Useful if you wrote your answers on foolscap paper instead of on the worksheet."
            items={workingItems}
            onAddFiles={(files) => addToBucket(setWorkingItems, files)}
            onRemoveFile={(id) => removeFromBucket(setWorkingItems, id)}
            onMoveFile={(idx, dir) => moveInBucket(setWorkingItems, idx, dir)}
            onReorderFiles={(from, to) => reorderInBucket(setWorkingItems, from, to)}
          />

          {/* 3. Answer key (optional) */}
          <FileBucket
            id="upload-answers"
            label="Answer key"
            description="Add the answer key or worked solutions"
            helperText="Skip this if the answers are already at the back of the worksheet."
            items={answerItems}
            onAddFiles={(files) => addToBucket(setAnswerItems, files)}
            onRemoveFile={(id) => removeFromBucket(setAnswerItems, id)}
            onMoveFile={(idx, dir) => moveInBucket(setAnswerItems, idx, dir)}
            onReorderFiles={(from, to) => reorderInBucket(setAnswerItems, from, to)}
          />

          {/* 4. Paper name (optional, max 120 chars) */}
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="paper-name-input"
                className="text-[14px] font-medium text-[var(--color-fg)]"
              >
                Paper name
              </label>
              <span className="text-[11px] text-[var(--color-muted)] tabular-nums">
                {paperTitle.length} / {MAX_TITLE_LENGTH}
              </span>
            </div>
            <input
              id="paper-name-input"
              type="text"
              maxLength={MAX_TITLE_LENGTH}
              value={paperTitle}
              onChange={(e) => setPaperTitle(e.target.value)}
              placeholder="e.g. Evergreen Sec 3 WA3 Revision"
              className="w-full rounded-[10px] border border-[var(--color-line)] bg-[var(--color-surface)] px-3.5 min-h-[44px] text-[14px] text-[var(--color-fg)] placeholder:text-[var(--color-muted)]/70 focus:outline-none focus:border-[var(--color-accent-ink)] transition-colors"
            />
            <p className="text-[12px] text-[var(--color-muted)]">
              Leave blank to use the printed title.
            </p>
          </div>

          {/* 5. Subject Selection Chips */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[14px] font-medium text-[var(--color-fg)]">Subject</span>
            <div
              className="inline-flex items-center gap-2"
              role="radiogroup"
              aria-label="Paper subject"
            >
              {(
                [
                  { value: 'E Maths', code: 'K310', label: 'E-Math' },
                  { value: 'A Maths', code: 'K341', label: 'A-Math' },
                ] as const
              ).map((option) => {
                const selected = subject === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      manualSubjectRef.current = true;
                      setSubject(option.value);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 min-h-[36px] text-[13px] font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]'
                        : 'bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                    }`}
                  >
                    <span className="font-mono text-[11px]">{option.code}</span>
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upload limits summary */}
          <div className="rounded-[10px] bg-[var(--color-surface)] border border-[var(--color-line)] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--color-muted)]">
            <span>
              Photos (PNG, JPEG, WEBP) are resized automatically before upload. Max 14 MB total, up to 30 files.
            </span>
            {totalFilesCount > 0 && (
              <span
                className={`font-mono tabular-nums ${
                  totalFilesCount > MAX_TOTAL_FILES
                    ? 'text-[var(--color-danger-ink)] font-medium'
                    : 'text-[var(--color-fg)]'
                }`}
              >
                {totalFilesCount} / {MAX_TOTAL_FILES} files · {formatBytesCompact(totalRawBytes)}
              </span>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[8px] bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)] px-4 py-3 text-[13px] leading-relaxed"
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={worksheetItems.length === 0}
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] px-6 min-h-[46px] sm:min-h-[42px] text-[14px] font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Mark my paper
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
