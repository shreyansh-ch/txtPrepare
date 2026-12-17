import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { EASE_OUT, SmoothCollapse } from '../components/motionPresets';
import { TxtPrepareLogo } from '../components/TxtPrepareLogo';

interface NameOnboardingProps {
  initialName?: string;
  onComplete: (name: string) => Promise<void>;
  onSignOut: () => void;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Morning';
  if (hour < 18) return 'Afternoon';
  return 'Evening';
}

export const NameOnboarding: React.FC<NameOnboardingProps> = ({
  initialName = '',
  onComplete,
  onSignOut,
}) => {
  const [name, setName] = useState(initialName);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const greeting = getTimeGreeting();
  const previewName = name.trim() || 'Mei Ling';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name so we can personalize your dashboard.');
      return;
    }
    if (trimmed.length > 60) {
      setError('Please keep your name under 60 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await onComplete(trimmed);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to save your name right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-fg)] flex flex-col">
      <header className="w-full">
        <div className="max-w-[1040px] mx-auto px-5 sm:px-6 h-16 flex items-center justify-between">
          <TxtPrepareLogo size="sm" />
          <div className="flex items-center gap-4">
            <span className="text-[13px] text-[var(--color-muted)]">Step 1 of 1</span>
            <button
              type="button"
              onClick={onSignOut}
              className="text-[13px] font-medium text-[var(--color-muted)] hover:text-[var(--color-fg)] transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex justify-center px-5 pt-16 sm:pt-28 pb-20">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: EASE_OUT }}
          onSubmit={handleSubmit}
          className="w-full max-w-[440px] flex flex-col gap-6"
          noValidate
        >
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[28px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-fg)]">
              <label htmlFor="ob-name">What should we call you?</label>
            </h1>
            <p className="text-[15px] text-[var(--color-muted)]">
              Your first name is fine. You can change it later.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <input
              id="ob-name"
              type="text"
              autoComplete="given-name"
              autoFocus
              maxLength={60}
              value={name}
              disabled={submitting}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mei Ling"
              className="tm-input !h-[50px] !text-[16px]"
            />

            <p className="text-[13px] text-[var(--color-muted)]">
              Your dashboard will say:{' '}
              <motion.span
                key={previewName}
                initial={{ opacity: 0.6 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
                className="font-medium text-[var(--color-fg)]"
              >
                {greeting}, {previewName}.
              </motion.span>
            </p>

            <SmoothCollapse open={Boolean(error)}>
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-[8px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] text-[13px]"
              >
                {error}
              </div>
            </SmoothCollapse>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="tm-press h-[46px] px-7 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[15px] font-medium inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-40 transition-opacity duration-150 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <span>Continue</span>
                )}
              </button>
            </div>
          </div>
        </motion.form>
      </main>
    </div>
  );
};
