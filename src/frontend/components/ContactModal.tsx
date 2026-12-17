import React, { useEffect, useState } from 'react';
import { Check, Copy, Mail, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT, SPRING_GENTLE } from './motionPresets';

export const SUPPORT_EMAIL = 'shreyanshchowdhury0601@gmail.com';

export function buildSupportMailto(options?: { subject?: string; details?: string }): string {
  const subject = options?.subject || 'txtMaths — Bug report or feedback';
  const bodyLines = [
    'Hi Shreyansh,',
    '',
    'I ran into an issue / have feedback about txtMaths:',
    '',
    options?.details ? `Details: ${options.details}` : '',
    '',
    'Paper name or page (if relevant): ',
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

  const params = new URLSearchParams({
    subject,
    body: bodyLines.join('\n'),
  });

  // URLSearchParams encodes spaces as '+'; mailto clients expect '%20'
  return `mailto:${SUPPORT_EMAIL}?${params.toString().replace(/\+/g, '%20')}`;
}

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
  contextNote?: string;
}

export const ContactModal: React.FC<ContactModalProps> = ({ open, onClose, contextNote }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy for restricted clipboard environments
      const textarea = document.createElement('textarea');
      textarea.value = SUPPORT_EMAIL;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch {
        // Ignore if copy is blocked
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const mailtoHref = buildSupportMailto({ details: contextNote });

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            className="fixed inset-0 bg-[var(--color-scrim)] backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={SPRING_GENTLE}
            className="relative z-10 max-w-[496px] w-full rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] tm-shadow-float p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span
                  className="w-10 h-10 rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] inline-flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <Mail className="w-5 h-5" strokeWidth={1.8} />
                </span>
                <div>
                  <h2
                    id="contact-modal-title"
                    className="text-[19px] font-semibold tracking-[-0.015em] text-[var(--color-fg)]"
                  >
                    Contact &amp; bug reports
                  </h2>
                  <p className="text-[12.5px] text-[var(--color-muted)]">
                    Direct to the developer
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close contact dialog"
                className="tm-press w-9 h-9 rounded-[8px] inline-flex items-center justify-center text-[var(--color-muted)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.7} />
              </button>
            </div>

            <p className="text-[14px] text-[var(--color-muted)] leading-[1.6]">
              Faced a bug, an upload problem, or a weird marking result? Send me an email and
              I&apos;ll fix it as soon as I can.
            </p>

            <div className="rounded-[10px] border border-[var(--color-line)] bg-[var(--color-sunk)] px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <a
                href={mailtoHref}
                className="text-[13px] sm:text-[13.5px] font-medium text-[var(--color-fg)] hover:underline underline-offset-[3px] break-all"
              >
                {SUPPORT_EMAIL}
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="tm-press self-start sm:self-auto inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[7px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] text-[12px] font-medium text-[var(--color-fg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--color-well-ink)]" strokeWidth={2.2} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[var(--color-muted)]" strokeWidth={1.8} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[12.5px] text-[var(--color-muted)] leading-relaxed">
              Tip: include what you were doing or a screenshot if you can — it helps me track the
              bug down faster.
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="tm-press h-[40px] px-4 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:bg-[var(--color-hover)] text-[13.5px] font-medium text-[var(--color-fg)] transition-colors cursor-pointer"
              >
                Close
              </button>
              <a
                href={mailtoHref}
                className="tm-press inline-flex items-center gap-2 h-[40px] px-4 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[13.5px] font-medium hover:opacity-90 transition-opacity"
              >
                <Mail className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                <span>Send email</span>
              </a>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
