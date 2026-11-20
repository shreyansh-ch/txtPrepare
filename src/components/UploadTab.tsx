import React, { useRef, useState } from 'react';
import { FileText, Loader2, Upload, X } from 'lucide-react';
import type { MarkedPaper } from '../types/exam';

interface UploadTabProps {
  onPaperGraded: (gradedPaper: Partial<MarkedPaper>) => Promise<void>;
}

const MAX_SIZE_BYTES = 25 * 1024 * 1024;

export const UploadTab: React.FC<UploadTabProps> = ({ onPaperGraded }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [contextNotes, setContextNotes] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndSetFile = (file: File | null) => {
    setError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Only PDF files (.pdf) are accepted. Export your handwritten or iPad-annotated paper as a PDF.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('File exceeds the 25 MB limit. Please compress or split the PDF before uploading.');
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] || null;
    validateAndSetFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedFile) {
      setError('Attach a completed practice or exam paper PDF before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('paper', selectedFile);
      formData.append('contextNotes', contextNotes.trim());

      const response = await fetch('/api/grade', {
        method: 'POST',
        body: formData,
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof payload.error === 'string'
            ? payload.error
            : `Strict marking failed with status ${response.status}.`
        );
      }

      await onPaperGraded(payload);
      setSelectedFile(null);
      setContextNotes('');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to grade the uploaded PDF right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* 1. Large Drag-and-Drop PDF Upload Field */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`relative border border-dashed transition-colors ${
            isDragging
              ? 'border-[#EAB308] dark:border-[#FACC15] bg-[#FEF9C3]/40 dark:bg-[#FACC15]/10'
              : 'border-[#B8C7DC] dark:border-[#243B61] bg-white dark:bg-[#0B1628] hover:border-[#0B1F3A] dark:hover:border-[#FACC15]'
          }`}
        >
          <input
            ref={fileInputRef}
            id="exam-pdf-upload"
            type="file"
            accept="application/pdf,.pdf"
            disabled={submitting}
            onChange={(e) => validateAndSetFile(e.target.files?.[0] || null)}
            className="sr-only"
          />

          {selectedFile ? (
            <div className="min-h-[240px] p-8 flex flex-col items-center justify-center text-center">
              <FileText
                className="w-7 h-7 text-[#0B1F3A] dark:text-[#FACC15] mb-3"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white break-all max-w-md">
                {selectedFile.name}
              </p>
              <p className="mt-1 text-xs font-mono tabular-nums text-[#4B6382] dark:text-slate-400">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · PDF ready for strict marking
              </p>
              {!submitting && (
                <div className="mt-5 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-semibold text-[#0B1F3A] dark:text-[#FACC15] hover:underline cursor-pointer"
                  >
                    Replace PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[#4B6382] dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <label
              htmlFor="exam-pdf-upload"
              className="min-h-[240px] p-8 flex flex-col items-center justify-center text-center cursor-pointer"
            >
              <Upload
                className="w-6 h-6 text-[#0B1F3A] dark:text-[#FACC15] mb-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                Drop your practice or exam paper PDF here
              </span>
              <span className="mt-1.5 text-xs text-[#4B6382] dark:text-slate-400 max-w-sm leading-relaxed">
                Handwritten scans and iPad-annotated workings supported · PDF up to 25 MB
              </span>
              <span className="mt-5 px-3.5 py-1.5 text-xs font-semibold border border-[#0B1F3A] dark:border-[#FACC15]/70 text-[#0B1F3A] dark:text-[#FACC15]">
                Select PDF file
              </span>
            </label>
          )}
        </div>

        {/* 2. Optional Context / Comments Input Bar */}
        <div>
          <label htmlFor="marking-context" className="sr-only">
            Additional marking context or comments (optional)
          </label>
          <input
            id="marking-context"
            type="text"
            value={contextNotes}
            disabled={submitting}
            onChange={(e) => setContextNotes(e.target.value)}
            maxLength={1000}
            placeholder='Optional context — e.g. "Mark Paper 2 only, skipped Q11" or "2027 SEC G3 standards"'
            className="w-full h-11 px-4 text-sm bg-white dark:bg-[#0B1628] border border-[#CBD5E4] dark:border-[#243B61] text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0B1F3A] dark:focus:border-[#FACC15] transition-colors"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="px-4 py-3 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 leading-relaxed"
          >
            {error}
          </div>
        )}

        {/* 3. Primary Submit Button */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 px-6 inline-flex items-center justify-center gap-2.5 text-sm font-bold bg-[#FACC15] text-[#0B1F3A] hover:bg-[#FDE047] border border-[#EAB308] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15]"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Grading script under SEAB Chief Examiner standards...</span>
            </>
          ) : (
            <span>Submit for Strict Marking</span>
          )}
        </button>
      </form>
    </div>
  );
};
