import React, { useEffect, useRef, useState } from 'react';
import { Check, FileText, Upload, X } from 'lucide-react';
import {
  resendVerificationEmail,
  type GradedPaper,
  type MathSubject,
} from '../../backend';

interface UploadPageProps {
  existingPapers: GradedPaper[];
  emailVerified?: boolean;
  userEmail?: string | null;
  onRefreshVerification?: () => Promise<boolean>;
  onSubmitPaper: (params: {
    file: File;
    subject: MathSubject;
    contextNotes: string;
    signal?: AbortSignal;
  }) => Promise<void>;
}

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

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

async function estimatePdfPageCount(file: File): Promise<number | null> {
  try {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    // Decode latin1 chunk safely for /Type /Page pattern detection
    const chunkSize = 0x8000;
    let text = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
      text += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
    if (matches && matches.length > 0 && matches.length <= 200) {
      return matches.length;
    }
    return null;
  } catch {
    return null;
  }
}

export const UploadPage: React.FC<UploadPageProps> = ({
  emailVerified = true,
  userEmail = null,
  onRefreshVerification,
  onSubmitPaper,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [subject, setSubject] = useState<MathSubject>('A Maths');
  const [contextNotes, setContextNotes] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [isMarking, setIsMarking] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!isMarking) return;
    setActiveStepIndex(1);

    const t1 = window.setTimeout(() => setActiveStepIndex(2), 4500);
    const t2 = window.setTimeout(() => setActiveStepIndex(3), 12000);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isMarking]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleSelectFile = async (selected: File | null) => {
    setError(null);
    if (!selected) return;

    const isPdf =
      selected.type === 'application/pdf' || selected.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please upload a PDF file. Handwritten scans and iPad exports as PDF both work.');
      return;
    }
    if (selected.size > MAX_FILE_BYTES) {
      setError('File exceeds the 25 MB limit. Please compress or split the PDF and try again.');
      return;
    }

    setFile(selected);
    const detected = detectSubjectFromFileName(selected.name);
    if (detected) {
      setSubject(detected);
    }

    const pages = await estimatePdfPageCount(selected);
    setPageCount(pages);
  };

  const handleClearFile = () => {
    setFile(null);
    setPageCount(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    void handleSelectFile(dropped);
  };

  const handleStartMarking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || isMarking) return;

    setError(null);
    setIsMarking(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await onSubmitPaper({
        file,
        subject,
        contextNotes: contextNotes.trim(),
        signal: controller.signal,
      });
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setIsMarking(false);
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to mark this paper right now. Please try again.'
      );
      setIsMarking(false);
    } finally {
      abortRef.current = null;
    }
  };

  const handleCancelMarking = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsMarking(false);
  };

  const handleResendVerification = async () => {
    setResendingVerification(true);
    setVerificationStatus(null);
    try {
      await resendVerificationEmail();
      setVerificationStatus(
        userEmail
          ? `Verification link sent to ${userEmail}. Check your inbox and spam folder, then click "I've verified my email".`
          : 'Verification link sent. Check your inbox and spam folder, then click "I\'ve verified my email".'
      );
    } catch (err: unknown) {
      setVerificationStatus(
        err instanceof Error ? err.message : 'Unable to send verification email right now.'
      );
    } finally {
      setResendingVerification(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!onRefreshVerification) return;
    setCheckingVerification(true);
    setVerificationStatus(null);
    try {
      const verified = await onRefreshVerification();
      if (verified) {
        setError(null);
        setVerificationStatus(null);
      } else {
        setVerificationStatus(
          'Your email is not verified yet. Open the verification link in your inbox (or spam folder) and try again.'
        );
      }
    } catch (err: unknown) {
      setVerificationStatus(
        err instanceof Error ? err.message : 'Could not refresh verification status.'
      );
    } finally {
      setCheckingVerification(false);
    }
  };

  const markingSteps = [
    pageCount ? `Read ${pageCount} pages` : 'Read paper pages',
    'Matching questions to the mark scheme',
    'Marking each answer',
    'Updating your readiness',
  ];

  const progressPercent = [18, 42, 72, 92][activeStepIndex] ?? 42;
  const formattedSizeMB = file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : '';

  return (
    <div className="max-w-[680px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
      <div className="mb-7">
        <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] text-[var(--color-fg)] leading-tight">
          Upload a paper
        </h1>
        <p className="mt-1.5 text-[15px] text-[var(--color-muted)]">
          One E-Math or A-Math paper per PDF. Every question is marked to the SEAB standard.
        </p>
      </div>

      {isMarking && file ? (
        /* State 3: Marking in progress */
        <div
          className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-7"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-3.5">
            <span
              className="w-11 h-11 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <FileText className="w-5 h-5" strokeWidth={1.6} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[var(--color-fg)]">
                Marking your paper
              </h2>
              <p className="text-[13px] text-[var(--color-muted)] truncate mt-0.5">
                {file.name}
              </p>
            </div>
          </div>

          <div className="mt-6 h-1.5 w-full rounded-full bg-[var(--color-sand-soft)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-700"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <ol className="mt-6 space-y-3.5">
            {markingSteps.map((stepLabel, idx) => {
              const isDone = idx < activeStepIndex;
              const isCurrent = idx === activeStepIndex;

              return (
                <li key={stepLabel} className="flex items-center gap-3">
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

          {contextNotes.trim() && (
            <div className="mt-6 rounded-[8px] bg-[var(--color-bg)] px-4 py-3">
              <p className="text-[12px] text-[var(--color-muted)]">Your notes</p>
              <p className="text-[14px] text-[var(--color-fg)] mt-1 whitespace-pre-wrap">
                {contextNotes.trim()}
              </p>
            </div>
          )}

          <div className="mt-6 pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[13px] text-[var(--color-muted)]">
              Your dashboard updates when marking finishes.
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
        /* State 1 (Empty) & State 2 (File selected) */
        <form onSubmit={handleStartMarking} className="space-y-6">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => void handleSelectFile(e.target.files?.[0] ?? null)}
          />

          {!file ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-[16px] border-[1.5px] border-dashed px-6 py-11 sm:py-12 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-[var(--color-accent-ink)] bg-[var(--color-accent-soft)]/35'
                  : 'border-[var(--color-sand)]/70 bg-[var(--color-surface)] hover:border-[var(--color-accent-ink)]/70'
              }`}
            >
              <span
                className="mx-auto w-11 h-11 rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] flex items-center justify-center"
                aria-hidden="true"
              >
                <Upload className="w-5 h-5" strokeWidth={1.6} />
              </span>

              <p className="mt-4 text-[16px] font-medium text-[var(--color-fg)]">
                Drop your paper PDF here
              </p>
              <p className="mt-1 text-[13px] text-[var(--color-muted)]">
                Handwritten scans and iPad exports, up to 25 MB
              </p>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="inline-flex items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] px-5 min-h-[42px] text-[14px] font-medium text-[var(--color-fg)] transition-colors cursor-pointer"
                >
                  Choose file
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] px-5 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className="w-11 h-11 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <FileText className="w-5 h-5" strokeWidth={1.6} />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-[var(--color-fg)] break-all leading-snug">
                    {file.name}
                  </p>
                  <p className="text-[13px] text-[var(--color-muted)] mt-0.5 tabular-nums">
                    {formattedSizeMB}
                    {pageCount ? ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}` : ' · PDF'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClearFile}
                aria-label="Remove selected file"
                className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          )}

          {/* Subject Selection Chips (auto-detected from filename when possible, always adjustable) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] font-medium text-[var(--color-fg)]">
              Syllabus
            </span>
            <div className="inline-flex items-center gap-2" role="radiogroup" aria-label="Paper subject">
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
                    onClick={() => setSubject(option.value)}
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

          {/* Optional Notes */}
          <div>
            <label
              htmlFor="upload-notes"
              className="block text-[13px] font-medium text-[var(--color-fg)] mb-2"
            >
              Notes <span className="font-normal text-[var(--color-muted)]">(optional)</span>
            </label>
            <textarea
              id="upload-notes"
              value={contextNotes}
              onChange={(e) => setContextNotes(e.target.value)}
              rows={3}
              placeholder="e.g. Mark Paper 2 only, skipped Q11"
              className="tp-input"
            />
          </div>

          {(error || !emailVerified) && (
            <div
              role="alert"
              className="rounded-[8px] bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)] px-4 py-3 text-[13px] space-y-2.5"
            >
              <p>
                {error ||
                  `Please verify ${userEmail ? userEmail : 'your email address'} (or sign in with Google) before saving marked papers.`}
              </p>

              {!emailVerified && (
                <>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => void handleResendVerification()}
                      disabled={resendingVerification || checkingVerification}
                      className="rounded-full bg-[var(--color-surface)] border border-[var(--color-line)] px-3.5 min-h-[34px] text-[12px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {resendingVerification ? 'Sending link…' : 'Resend verification email'}
                    </button>
                    {onRefreshVerification && (
                      <button
                        type="button"
                        onClick={() => void handleCheckVerification()}
                        disabled={checkingVerification || resendingVerification}
                        className="rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] px-3.5 min-h-[34px] text-[12px] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                      >
                        {checkingVerification ? 'Checking…' : "I've verified my email"}
                      </button>
                    )}
                  </div>
                  {verificationStatus && (
                    <p className="text-[12px] text-[var(--color-fg)]">{verificationStatus}</p>
                  )}
                </>
              )}
            </div>
          )}

          {/* Submit */}
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={!file}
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
