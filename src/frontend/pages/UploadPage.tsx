import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Image as ImageIcon,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { buildSupportMailto } from '../components/ContactModal';
import { EASE_OUT, SmoothCollapse, SPRING_SNAPPY } from '../components/motionPresets';
import {
  buildPageNotes,
  classifyUploadFile,
  formatBytesCompact,
  isAcceptedUploadFile,
  MAX_FILE_BYTES,
  MAX_TITLE_LENGTH,
  MAX_TOTAL_BYTES,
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

interface LimitErrorBanner {
  title: string;
  detail: string;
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

function getFileExtBadge(file: File): { label: string; tone: 'red' | 'well' | 'coral' } {
  const kind = classifyUploadFile(file);
  const parts = file.name.trim().split('.');
  const ext = parts.length > 1 ? parts[parts.length - 1].toUpperCase().slice(0, 4) : 'FILE';
  if (kind === 'pdf') return { label: 'PDF', tone: 'red' };
  if (kind === 'photo' || kind === 'heic') {
    const label = ext === 'JPEG' ? 'JPG' : ext || 'IMG';
    return { label, tone: 'well' };
  }
  return { label: ext || 'FILE', tone: 'coral' };
}

function describeBucketCount(files: File[]): string {
  let pdfs = 0;
  let photos = 0;
  for (const f of files) {
    const k = classifyUploadFile(f);
    if (k === 'pdf') pdfs += 1;
    else if (k === 'photo' || k === 'heic') photos += 1;
  }
  const parts: string[] = [];
  if (pdfs > 0) parts.push(`${pdfs} ${pdfs === 1 ? 'PDF' : 'PDFs'}`);
  if (photos > 0) parts.push(`${photos} ${photos === 1 ? 'photo' : 'photos'}`);
  return parts.length > 0 ? parts.join(', ') : 'none';
}

interface FileBucketCardProps {
  stepNumber: number;
  id: string;
  label: string;
  required?: boolean;
  subtitle: string;
  wellTip?: string;
  items: QueuedFile[];
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveFile: (id: string) => void;
  onMoveFile: (index: number, direction: -1 | 1) => void;
  onReorderFiles: (fromIndex: number, toIndex: number) => void;
}

const FileBucketCard: React.FC<FileBucketCardProps> = ({
  stepNumber,
  id,
  label,
  required = false,
  subtitle,
  wellTip,
  items,
  onAddFiles,
  onRemoveFile,
  onMoveFile,
  onReorderFiles,
}) => {
  const generalInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedIndex === null) setIsDraggingOver(true);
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAddFiles(e.target.files);
    }
    e.target.value = '';
  };

  return (
    <section
      aria-labelledby={`${id}-label`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-[12px] border bg-[var(--color-surface)] p-5 sm:p-6 space-y-4 transition-colors ${
        isDraggingOver ? 'border-[var(--color-primary)]' : 'border-[var(--color-line)]'
      }`}
    >
      {/* Hidden pickers */}
      <input
        ref={generalInputRef}
        id={`${id}-input`}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.heif,application/pdf,image/png,image/jpeg,image/webp,image/heic,image/heif"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={photoInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/heic,image/heif,.png,.jpg,.jpeg,.webp,.heic,.heif"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={pdfInputRef}
        type="file"
        multiple
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-[13px] font-medium text-[var(--color-muted)] tabular-nums">
              {stepNumber}
            </span>
            <h2
              id={`${id}-label`}
              className="text-[16px] font-semibold text-[var(--color-fg)] leading-snug"
            >
              {label}
            </h2>
          </div>
          <p className="text-[13px] text-[var(--color-muted)]">{subtitle}</p>
        </div>

        <span
          className={`shrink-0 px-2.5 py-0.5 rounded-[8px] text-[12px] font-medium ${
            required
              ? 'bg-[var(--color-taupe-soft)] text-[var(--color-taupe-ink)]'
              : 'bg-[var(--color-sunk)] text-[var(--color-muted)]'
          }`}
        >
          {required ? 'Required' : 'Optional'}
        </span>
      </div>

      {wellTip && (
        <div className="rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] px-3.5 py-2.5 text-[13px] flex items-start gap-2 leading-snug">
          <Check className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.2} aria-hidden="true" />
          <span>{wellTip}</span>
        </div>
      )}

      {/* Queued files list */}
      {items.length > 0 && (
        <ul
          aria-label={`${label} files`}
          className="divide-y divide-[var(--color-line)] border-t border-b border-[var(--color-line)]"
        >
          <AnimatePresence initial={false}>
            {items.map((item, idx) => {
              const accepted = isAcceptedUploadFile(item.file);
              const overSingleLimit = item.file.size > MAX_FILE_BYTES;
              const badge = getFileExtBadge(item.file);
              const badgeCls =
                badge.tone === 'red'
                  ? 'bg-[var(--color-red-soft)] text-[var(--color-red-ink)]'
                  : badge.tone === 'well'
                    ? 'bg-[var(--color-well-soft)] text-[var(--color-well-ink)]'
                    : 'bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)]';

              return (
                <motion.li
                  key={item.id}
                  layout="position"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  draggable
                  onDragStart={() => setDraggedIndex(idx)}
                  onDragEnd={() => setDraggedIndex(null)}
                  onDragOver={(e) => {
                    if (draggedIndex !== null) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    if (draggedIndex !== null && draggedIndex !== idx) {
                      e.preventDefault();
                      e.stopPropagation();
                      onReorderFiles(draggedIndex, idx);
                    }
                    setDraggedIndex(null);
                  }}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`w-9 h-10 rounded-[6px] inline-flex items-end justify-center pb-1.5 text-[10px] font-semibold tracking-wide shrink-0 ${badgeCls}`}
                      aria-hidden="true"
                    >
                      {badge.label}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[14px] font-medium truncate leading-snug ${
                          !accepted
                            ? 'line-through text-[var(--color-muted)]'
                            : 'text-[var(--color-fg)]'
                        }`}
                      >
                        {item.file.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[12px] text-[var(--color-muted)]">
                        <span className="tabular-nums">{formatBytesCompact(item.file.size)}</span>
                        {!accepted && (
                          <span className="px-2 py-0.5 rounded-[6px] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] text-[11.5px] font-medium">
                            Will be skipped: not a PDF or image
                          </span>
                        )}
                        {accepted && overSingleLimit && (
                          <span className="px-2 py-0.5 rounded-[6px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] text-[11.5px] font-medium">
                            Over 14 MB
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMoveFile(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${item.file.name} up`}
                      className="tm-press w-9 h-9 sm:w-8 sm:h-8 rounded-[8px] inline-flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronUp className="w-4 h-4" strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveFile(idx, 1)}
                      disabled={idx === items.length - 1}
                      aria-label={`Move ${item.file.name} down`}
                      className="tm-press w-9 h-9 sm:w-8 sm:h-8 rounded-[8px] inline-flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronDown className="w-4 h-4" strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFile(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="tm-press w-9 h-9 sm:w-8 sm:h-8 rounded-[8px] inline-flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-red-ink)] hover:bg-[var(--color-red-soft)] transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" strokeWidth={1.8} />
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {/* Desktop dashed dropzone */}
      <div
        onClick={() => generalInputRef.current?.click()}
        className={`hidden sm:flex items-center justify-between gap-4 rounded-[10px] border border-dashed px-4 py-3.5 cursor-pointer transition-[border-color,background-color,transform] duration-150 ${
          isDraggingOver
            ? 'border-[var(--color-primary)] bg-[var(--color-well-soft)]/35 scale-[1.006]'
            : 'border-[var(--color-line)] hover:border-[var(--color-muted)]/60'
        }`}
      >
        <div className="flex items-center gap-2.5 text-[13.5px] text-[var(--color-muted)]">
          <Upload className="w-4 h-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
          <span>Drop PDFs or photos here</span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            generalInputRef.current?.click();
          }}
          className="tm-press h-9 px-3.5 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] text-[13px] font-medium text-[var(--color-fg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Choose files
        </button>
      </div>

      {/* Mobile 3-button quick pickers (Camera / Photos / PDF) */}
      <div className="grid sm:hidden grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          className="h-[44px] rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] text-[13px] font-medium text-[var(--color-fg)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Camera className="w-4 h-4 text-[var(--color-muted)]" strokeWidth={1.7} aria-hidden="true" />
          <span>Camera</span>
        </button>
        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          className="h-[44px] rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] text-[13px] font-medium text-[var(--color-fg)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ImageIcon className="w-4 h-4 text-[var(--color-muted)]" strokeWidth={1.7} aria-hidden="true" />
          <span>Photos</span>
        </button>
        <button
          type="button"
          onClick={() => pdfInputRef.current?.click()}
          className="h-[44px] rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] text-[13px] font-medium text-[var(--color-fg)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <FileText className="w-4 h-4 text-[var(--color-muted)]" strokeWidth={1.7} aria-hidden="true" />
          <span>PDF</span>
        </button>
      </div>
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
  const [limitError, setLimitError] = useState<LimitErrorBanner | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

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

  const unsupportedFiles = useMemo(
    () => allRawFiles.filter((f) => !isAcceptedUploadFile(f)),
    [allRawFiles]
  );

  // Live pre-upload limit check for count or non-resizable oversized files
  const liveLimitWarning = useMemo<LimitErrorBanner | null>(() => {
    if (allRawFiles.length > MAX_TOTAL_FILES) {
      return {
        title: `That's ${allRawFiles.length} files`,
        detail: `You can add up to ${MAX_TOTAL_FILES}. Remove some photos, or combine pages into one PDF.`,
      };
    }
    const oversizedNonPhoto = allRawFiles.find(
      (f) => f.size > MAX_FILE_BYTES && classifyUploadFile(f) !== 'photo'
    );
    if (oversizedNonPhoto) {
      return {
        title: `${oversizedNonPhoto.name} is over 14 MB`,
        detail:
          'Each file can be up to 14 MB. Retake the photo at a lower resolution, or export a smaller PDF.',
      };
    }
    return null;
  }, [allRawFiles]);

  const activeLimitBanner = limitError || liveLimitWarning;

  const summaryLine = useMemo(() => {
    const w = describeBucketCount(worksheetItems.map((i) => i.file));
    const wk = describeBucketCount(workingItems.map((i) => i.file));
    const ans = describeBucketCount(answerItems.map((i) => i.file));
    return `Worksheet: ${w} · Working: ${wk} · Answer key: ${ans}`;
  }, [worksheetItems, workingItems, answerItems]);

  const addToBucket = (
    setter: React.Dispatch<React.SetStateAction<QueuedFile[]>>,
    incoming: FileList | File[],
    allowAutoDetectSubject = false
  ) => {
    setLimitError(null);
    setServerError(null);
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
    setLimitError(null);
    setServerError(null);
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

  const runMarkingSubmission = async () => {
    if (worksheetItems.length === 0 || isSubmitting) return;

    setLimitError(null);
    setServerError(null);

    if (allRawFiles.length > MAX_TOTAL_FILES) {
      setLimitError({
        title: `That's ${allRawFiles.length} files`,
        detail: `You can add up to ${MAX_TOTAL_FILES}. Remove some photos, or combine pages into one PDF.`,
      });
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

      const combined = [...preparedWorksheet, ...preparedWorking, ...preparedAnswers];
      const validation = validateUploadLimits(combined);
      if (!validation.valid) {
        const oversized = combined.find((f) => f.size > MAX_FILE_BYTES);
        if (validation.totalFiles > MAX_TOTAL_FILES) {
          setLimitError({
            title: `That's ${validation.totalFiles} files`,
            detail: `You can add up to ${MAX_TOTAL_FILES}. Remove some photos, or combine pages into one PDF.`,
          });
        } else if (oversized) {
          setLimitError({
            title: `${oversized.name} is over 14 MB`,
            detail:
              'Each file can be up to 14 MB. Retake the photo at a lower resolution, or export a smaller PDF.',
          });
        } else if (validation.totalBytes > MAX_TOTAL_BYTES) {
          setLimitError({
            title: `Your files add up to ${formatBytesCompact(validation.totalBytes)}`,
            detail:
              'The total limit is 14 MB. Remove a few photos, or retake them at a lower resolution.',
          });
        } else {
          setLimitError({
            title: 'Upload limit exceeded',
            detail: validation.error || 'Please use fewer or smaller files.',
          });
        }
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
      setServerError(
        err instanceof Error
          ? err.message
          : 'Unable to mark this paper right now. Please try again.'
      );
      setIsSubmitting(false);
    } finally {
      abortRef.current = null;
    }
  };

  const handleStartMarking = (e: React.FormEvent) => {
    e.preventDefault();
    void runMarkingSubmission();
  };

  const handleCancelMarking = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSubmitting(false);
  };

  // Progress steps matching Upload_and_marking_states mockup
  const activeStepIndex =
    stage === 'preparing' || stage === 'waking'
      ? 0
      : stage === 'retrying'
        ? 1
        : elapsedSeconds < 30
          ? 1
          : elapsedSeconds < 75
            ? 2
            : 3;

  const progressSteps = [
    'Waking up the marker…',
    'Reading your paper…',
    'Checking the maths…',
    'Writing feedback…',
  ];

  const statusAnnouncement =
    stage === 'waking'
      ? 'Waking up the marking server…'
      : stage === 'retrying'
        ? 'Lost the connection. Trying again…'
        : 'Marking your paper… this can take up to 2 minutes';

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16">
      <div className="space-y-1">
        <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] leading-tight">
          Upload a paper
        </h1>
        <p className="text-[15px] text-[var(--color-muted)]">
          Add the paper, then your working and answer key if you have them. PDFs and photos both
          work.
        </p>
      </div>

      <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Column */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait" initial={false}>
            {isSubmitting ? (
              <motion.div
                key="upload-submitting"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 space-y-5"
                role="status"
                aria-live="polite"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[14px] font-medium text-[var(--color-fg)]">
                    {statusAnnouncement}
                  </p>
                  <span className="text-[12.5px] text-[var(--color-muted)] tabular-nums shrink-0">
                    {formatElapsed(elapsedSeconds)}
                  </span>
                </div>

                <ol className="space-y-2">
                  {progressSteps.map((stepLabel, idx) => {
                    const isDone = idx < activeStepIndex;
                    const isCurrent = idx === activeStepIndex;

                    return (
                      <li
                        key={stepLabel}
                        className="relative px-3.5 py-3 rounded-[8px] flex items-center justify-between gap-3"
                      >
                        {isCurrent && (
                          <motion.span
                            layoutId="marking-step-highlight"
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-[8px] bg-[var(--color-sunk)]"
                            aria-hidden="true"
                          />
                        )}
                        <div className="relative z-10 flex items-center gap-3 min-w-0">
                          {isDone ? (
                            <motion.span
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={SPRING_SNAPPY}
                              className="w-5 h-5 rounded-full bg-[var(--color-well-soft)] text-[var(--color-well-ink)] inline-flex items-center justify-center shrink-0"
                            >
                              <Check className="w-3 h-3" strokeWidth={2.4} />
                            </motion.span>
                          ) : isCurrent ? (
                            <Loader2
                              className="w-5 h-5 animate-spin text-[var(--color-fg)] shrink-0"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          ) : (
                            <span
                              className="w-5 h-5 rounded-full border border-[var(--color-line)] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span
                            className={`text-[14px] transition-colors ${
                              isCurrent
                                ? 'font-semibold text-[var(--color-fg)]'
                                : isDone
                                  ? 'text-[var(--color-fg)]'
                                  : 'text-[var(--color-muted)]'
                            }`}
                          >
                            {stepLabel}
                          </span>
                        </div>

                        {isDone && (
                          <span className="relative z-10 text-[12.5px] text-[var(--color-muted)] shrink-0">
                            Done
                          </span>
                        )}
                        {isCurrent && (
                          <span className="relative z-10 text-[12.5px] font-medium text-[var(--color-fg)] shrink-0">
                            Now
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ol>

                <SmoothCollapse open={stage === 'retrying'}>
                  <div className="rounded-[8px] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] px-4 py-3 text-[13.5px] font-medium">
                    Lost the connection. Trying again…
                  </div>
                </SmoothCollapse>

                <p className="text-[13px] text-[var(--color-muted)] leading-relaxed">
                  Waking can take up to 60 seconds, marking up to 2 minutes. If the connection drops,
                  we retry once before showing an error.
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleCancelMarking}
                    className="tm-press h-[40px] px-4 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] text-[13.5px] font-medium text-[var(--color-fg)] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            ) : serverError ? (
              <motion.div
                key="upload-server-error"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                role="alert"
                className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-7 space-y-5"
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className="w-10 h-10 rounded-[8px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] inline-flex items-center justify-center shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    <AlertCircle className="w-5 h-5" strokeWidth={1.8} />
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h2 className="text-[18px] font-semibold text-[var(--color-fg)]">
                      Your paper wasn&apos;t marked
                    </h2>
                    <p className="text-[14.5px] text-[var(--color-muted)] leading-relaxed break-words">
                      {serverError}
                    </p>
                  </div>
                </div>

                <p className="text-[13px] text-[var(--color-muted)]">
                  Your files are still here: {summaryLine}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => void runMarkingSubmission()}
                    className="tm-press h-[42px] px-5 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[14px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Try again
                  </button>
                  <button
                    type="button"
                    onClick={() => setServerError(null)}
                    className="tm-press h-[42px] px-5 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] text-[14px] font-medium text-[var(--color-fg)] transition-colors cursor-pointer"
                  >
                    Change files
                  </button>
                  <a
                    href={buildSupportMailto({
                      subject: 'txtMaths — Upload / marking issue',
                      details: serverError,
                    })}
                    className="inline-flex items-center h-[42px] px-2 text-[13.5px] font-medium text-[var(--color-muted)] hover:text-[var(--color-fg)] underline underline-offset-[4px] decoration-[var(--color-line)] hover:decoration-[var(--color-fg)] transition-colors"
                  >
                    Report this issue
                  </a>
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="upload-form"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                onSubmit={handleStartMarking}
                className="space-y-5"
              >
                <SmoothCollapse open={Boolean(activeLimitBanner)}>
                  {activeLimitBanner && (
                    <div
                      role="alert"
                      className="rounded-[10px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] px-4 py-3.5 space-y-1"
                    >
                      <p className="text-[14px] font-semibold">{activeLimitBanner.title}</p>
                      <p className="text-[13px] leading-relaxed">{activeLimitBanner.detail}</p>
                    </div>
                  )}
                </SmoothCollapse>

                {/* 1. Worksheet or exam paper */}
                <FileBucketCard
                  stepNumber={1}
                  id="upload-worksheet"
                  label="Worksheet or exam paper"
                  required
                  subtitle="The paper itself, as a PDF or photos of each page."
                  items={worksheetItems}
                  onAddFiles={(files) => addToBucket(setWorksheetItems, files, true)}
                  onRemoveFile={(id) => removeFromBucket(setWorksheetItems, id)}
                  onMoveFile={(idx, dir) => moveInBucket(setWorksheetItems, idx, dir)}
                  onReorderFiles={(from, to) => reorderInBucket(setWorksheetItems, from, to)}
                />

                {/* 2. Your working */}
                <FileBucketCard
                  stepNumber={2}
                  id="upload-working"
                  label="Your working"
                  subtitle="Did your working on separate paper? Add photos of it here."
                  items={workingItems}
                  onAddFiles={(files) => addToBucket(setWorkingItems, files)}
                  onRemoveFile={(id) => removeFromBucket(setWorkingItems, id)}
                  onMoveFile={(idx, dir) => moveInBucket(setWorkingItems, idx, dir)}
                  onReorderFiles={(from, to) => reorderInBucket(setWorkingItems, from, to)}
                />

                {/* 3. Answer key */}
                <FileBucketCard
                  stepNumber={3}
                  id="upload-answers"
                  label="Answer key"
                  subtitle="If you have the answers on separate pages."
                  wellTip="Answers already at the back of the worksheet? Skip this. We'll find them there."
                  items={answerItems}
                  onAddFiles={(files) => addToBucket(setAnswerItems, files)}
                  onRemoveFile={(id) => removeFromBucket(setAnswerItems, id)}
                  onMoveFile={(idx, dir) => moveInBucket(setAnswerItems, idx, dir)}
                  onReorderFiles={(from, to) => reorderInBucket(setAnswerItems, from, to)}
                />

                {/* 4. Paper name & Subject */}
                <section className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[14px] font-semibold text-[var(--color-fg)]">Subject</span>
                    <div
                      role="radiogroup"
                      aria-label="Paper subject"
                      className="inline-flex p-1 rounded-[8px] bg-[var(--color-sunk)]"
                    >
                      {(
                        [
                          { value: 'E Maths', label: 'E Maths' },
                          { value: 'A Maths', label: 'A Maths' },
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
                            className={`relative h-[34px] px-3.5 rounded-[6px] text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                              selected
                                ? 'text-[var(--color-fg)]'
                                : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                            }`}
                          >
                            {selected && (
                              <motion.span
                                layoutId="upload-subject-pill"
                                transition={SPRING_SNAPPY}
                                className="absolute inset-0 rounded-[6px] bg-[var(--color-surface)] shadow-[0_1px_2px_rgba(43,69,112,0.08)]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{option.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="paper-name-input"
                        className="text-[14px] font-semibold text-[var(--color-fg)]"
                      >
                        Paper name{' '}
                        <span className="font-normal text-[var(--color-muted)]">Optional</span>
                      </label>
                      <span className="text-[12px] text-[var(--color-muted)] tabular-nums">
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
                      className="tm-input"
                    />
                    <p className="text-[12.5px] text-[var(--color-muted)]">
                      Leave blank to use the printed title. Up to {MAX_TITLE_LENGTH} characters. You
                      can change it later.
                    </p>
                  </div>
                </section>

                {/* Bottom Summary + Primary Submit Bar */}
                <div className="rounded-[12px] bg-[var(--color-sunk)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[13px] font-semibold text-[var(--color-fg)] leading-snug">
                      {summaryLine}
                    </p>
                    {unsupportedFiles.length > 0 ? (
                      <p className="text-[12.5px] text-[var(--color-muted)]">
                        {unsupportedFiles.map((f) => f.name).join(', ')}{' '}
                        {unsupportedFiles.length === 1 ? 'will' : 'will'} be skipped: not a PDF or
                        image.
                      </p>
                    ) : (
                      <p className="text-[12.5px] text-[var(--color-muted)]">
                        Photos are resized automatically before upload. Max 14 MB total, up to 30
                        files.
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={worksheetItems.length === 0 || Boolean(liveLimitWarning)}
                    className="tm-press w-full sm:w-auto shrink-0 inline-flex items-center justify-center h-[44px] px-6 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[14px] font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                  >
                    Mark my paper
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* Right "Before you upload" Sidebar */}
        <motion.aside
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.08, ease: EASE_OUT }}
          className="lg:col-span-4 rounded-[12px] bg-[var(--color-sunk)] p-5 sm:p-6 space-y-4 lg:sticky lg:top-24"
        >
          <h2 className="text-[15px] font-semibold text-[var(--color-fg)]">Before you upload</h2>
          <ul className="space-y-3 text-[13.5px] text-[var(--color-muted)] leading-snug">
            {[
              'All pages, the right way up. Use the arrows to put them in order.',
              'Worked on foolscap? Add those photos under Your working.',
              'Phone photos are fine if the page is flat and well lit.',
              'PDF, PNG, JPEG, WEBP or HEIC. Anything else is skipped.',
            ].map((tip) => (
              <li key={tip} className="flex items-start gap-2.5">
                <Check
                  className="w-4 h-4 text-[var(--color-well-ink)] shrink-0 mt-0.5"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
          <div className="pt-3 border-t border-[var(--color-line)] text-[13px] text-[var(--color-muted)]">
            Up to 10 papers a day.
          </div>
        </motion.aside>
      </div>
    </div>
  );
};
