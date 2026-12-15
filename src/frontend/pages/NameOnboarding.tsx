import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { TxtPrepareLogo } from '../components/TxtPrepareLogo';

interface NameOnboardingProps {
  initialName?: string;
  onComplete: (name: string) => Promise<void>;
  onSignOut: () => void;
}

export const NameOnboarding: React.FC<NameOnboardingProps> = ({
  initialName = '',
  onComplete,
  onSignOut,
}) => {
  const [name, setName] = useState(initialName);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <TxtPrepareLogo size="sm" />
          <button
            type="button"
            onClick={onSignOut}
            className="h-9 px-3 rounded-full text-[13px] font-medium text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="flex-1 flex justify-center px-5 pt-20 sm:pt-28 pb-20">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-[420px] flex flex-col gap-8"
          noValidate
        >
          <div className="flex flex-col gap-2">
            <h1 className="text-[28px] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--color-fg)]">
              <label htmlFor="ob-name">What should we call you?</label>
            </h1>
            <p className="text-[15px] text-[var(--color-muted)]">
              We&apos;ll use this on your dashboard.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <input
              id="ob-name"
              type="text"
              autoComplete="given-name"
              autoFocus
              maxLength={60}
              value={name}
              disabled={submitting}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mei Ling"
              className="tp-input !h-[52px] !text-[17px]"
            />

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-[8px] bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)] text-[13px]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-[44px] px-5 rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] text-[15px] font-medium inline-flex items-center justify-center gap-2 hover:opacity-85 disabled:opacity-40 transition-opacity duration-150 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <span>Continue</span>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
