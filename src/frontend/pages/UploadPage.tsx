import React, { useMemo, useRef, useState } from 'react';
import { FileText, History, Loader2, Upload, X } from 'lucide-react';
import {
  buildLongitudinalMemory,
  MATH_SUBJECTS,
  type GradedPaper,
  type MathSubject,
} from '../../backend';

interface UploadPageProps {
  existingPapers: GradedPaper[];
  onSubmitPaper: (params: {
    file: File;
    subject: MathSubject;
    contextNotes: string;
  }) => Promise<void>;
}

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

export const UploadPage: React.FC<UploadPageProps> = ({
  existingPapers,
  onSubmitPaper,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [subject, setSubject] = useState<MathSubject>('E Maths');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [contextNotes, setContextNotes] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const memoryPreview = useMemo(
    () => buildLongitudinalMemory(existingPapers, subject),
    [existingPapers, subject]
  );

  const validateAndAttachFile = (file: File | undefined | null) => {
    setError(null);
    if (!file) return;
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please upload a PDF file (.pdf). Scanned handwritten papers and iPad exports are supported.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('PDF exceeds the 25 MB upload limit. Please compress or split the file.');
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    validateAndAttachFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedFile) {
      setError('Please select or drop a completed PDF paper before submitting.');
      return;
    }

    setSubmitting(true);
    setStatusMessage(
      `Running handwriting OCR, strict ${subject} grading, and longitudinal trend comparison…`
    );

    try {
      await onSubmitPaper({
        file: selectedFile,
        subject,
        contextNotes: contextNotes.trim(),
      });
      setSelectedFile(null);
      setContextNotes('');
      setStatusMessage('');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'An error occurred while grading this paper. Please try again.'
      );
      setStatusMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1F3A] dark:text-white mb-1.5">
          Upload Completed Math Paper
        </h1>
        <p className="text-sm text-[#4B6382] dark:text-slate-400">
          Tag your PDF as E Maths or A Maths. Every handwritten step is read, marked strictly out of total marks, and cross-checked against your past mistake history.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Strict Subject Selector: ONLY E Maths and A Maths */}
        <div>
          <span
            id="subject-selector-label"
            className="block text-xs font-semibold text-[#0B1F3A] dark:text-slate-200 mb-2"
          >
            Select Subject (Required)
          </span>
          <div
            role="radiogroup"
            aria-labelledby="subject-selector-label"
            className="grid grid-cols-2 gap-3"
          >
            {MATH_SUBJECTS.map((option) => {
              const selected = subject === option;
              const subtitle =
                option === 'E Maths' ? 'Elementary Mathematics' : 'Additional Mathematics';
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={submitting}
                  onClick={() => setSubject(option)}
                  className={`p-4 text-left border transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#0B1F3A] dark:border-[#FACC15] bg-[#0B1F3A] text-white dark:bg-[#132B4D]'
                      : 'border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] text-[#0B1F3A] dark:text-slate-200 hover:border-[#0B1F3A]/50 dark:hover:border-[#FACC15]/50'
                  }`}
                >
                  <div
                    className={`text-sm font-bold ${
                      selected ? 'text-[#FACC15]' : 'text-[#0B1F3A] dark:text-white'
                    }`}
                  >
                    {option}
                  </div>
                  <div
                    className={`text-xs mt-0.5 ${
                      selected ? 'text-slate-300' : 'text-[#5B7290] dark:text-slate-400'
                    }`}
                  >
                    {subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Longitudinal Memory Context Strip */}
        <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] px-4 py-3 flex items-start gap-3 text-xs text-[#3D5575] dark:text-slate-300">
          <History className="w-4 h-4 text-[#854D0E] dark:text-[#FACC15] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            {memoryPreview.totalPapersGraded > 0 ? (
              <span>
                <strong className="font-semibold text-[#0B1F3A] dark:text-white">
                  Longitudinal memory active:
                </strong>{' '}
                {memoryPreview.totalPapersGraded} prior {subject}{' '}
                {memoryPreview.totalPapersGraded === 1 ? 'paper' : 'papers'} will be cross-checked
                {memoryPreview.recurringWeaknesses.length > 0
                  ? ` (watching recurring patterns in ${memoryPreview.recurringWeaknesses
                      .slice(0, 3)
                      .map((w) => w.chapter)
                      .join(', ')}).`
                  : '.'}
              </span>
            ) : (
              <span>
                <strong className="font-semibold text-[#0B1F3A] dark:text-white">
                  Baseline {subject} paper:
                </strong>{' '}
                Your first graded script establishes your recurring mistake profile for future papers.
              </span>
            )}
          </div>
        </div>

        {/* Drag-and-Drop PDF Upload Area */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!submitting) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border border-dashed transition-colors p-8 sm:p-12 text-center ${
            isDragging
              ? 'border-[#0B1F3A] dark:border-[#FACC15] bg-[#FEF9C3]/40 dark:bg-[#FACC15]/10'
              : 'border-[#CBD5E4] dark:border-[#243B61] bg-white dark:bg-[#0B1628] hover:border-[#0B1F3A] dark:hover:border-[#FACC15]'
          }`}
        >
          <input
            ref={fileInputRef}
            id="pdf-upload-input"
            type="file"
            accept="application/pdf,.pdf"
            disabled={submitting}
            onChange={(e) => validateAndAttachFile(e.target.files?.[0])}
            className="sr-only"
          />

          {selectedFile ? (
            <div className="space-y-4">
              <div className="w-11 h-11 mx-auto flex items-center justify-center bg-[#0B1F3A] text-[#FACC15] dark:bg-[#FACC15] dark:text-[#0B1F3A]">
                <FileText className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white break-all">
                  {selectedFile.name}
                </p>
                <p className="text-xs font-mono tabular-nums text-[#5B7290] dark:text-slate-400 mt-1">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · {subject} PDF
                </p>
              </div>
              {!submitting && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B7290] dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Remove PDF</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-11 h-11 mx-auto flex items-center justify-center border border-[#DCE3EE] dark:border-[#243B61] bg-[#F7F9FC] dark:bg-[#060D1A] text-[#0B1F3A] dark:text-[#FACC15]">
                <Upload className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                  Drop your completed {subject} PDF here
                </p>
                <p className="text-xs text-[#5B7290] dark:text-slate-400">
                  Scanned handwritten scripts, GoodNotes / Notability exports, or typed PDFs up to 25 MB.
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 h-9 text-xs font-semibold border border-[#0B1F3A] dark:border-[#FACC15] text-[#0B1F3A] dark:text-[#FACC15] hover:bg-[#0B1F3A] hover:text-[#FACC15] dark:hover:bg-[#FACC15] dark:hover:text-[#0B1F3A] transition-colors cursor-pointer"
              >
                Choose PDF File
              </button>
            </div>
          )}
        </div>

        {/* Optional Context / Scope Input */}
        <div>
          <label
            htmlFor="grading-context-notes"
            className="block text-xs font-semibold text-[#0B1F3A] dark:text-slate-200 mb-1.5"
          >
            Optional scope or marking notes
          </label>
          <input
            id="grading-context-notes"
            type="text"
            maxLength={1000}
            disabled={submitting}
            value={contextNotes}
            onChange={(e) => setContextNotes(e.target.value)}
            placeholder="e.g., Grade Paper 2 only; I skipped Q10"
            className="w-full h-11 px-3.5 text-sm bg-white dark:bg-[#0B1628] border border-[#CBD5E4] dark:border-[#243B61] text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0B1F3A] dark:focus:border-[#FACC15] transition-colors"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 leading-relaxed"
          >
            {error}
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="p-3.5 text-xs text-[#0B1F3A] dark:text-[#FACC15] bg-[#FEF9C3]/60 dark:bg-[#FACC15]/10 border border-[#EAB308]/60 dark:border-[#FACC15]/30 flex items-center gap-2.5"
          >
            <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-12 px-5 inline-flex items-center justify-center gap-2 text-sm font-bold bg-[#FACC15] text-[#0B1F3A] hover:bg-[#FDE047] border border-[#EAB308] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15]"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Grading {subject} Script…</span>
            </>
          ) : (
            <span>Upload &amp; Grade {subject} Paper</span>
          )}
        </button>
      </form>
    </div>
  );
};
