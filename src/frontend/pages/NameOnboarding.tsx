import React, { useState } from 'react';
import { ArrowRight, Loader2, Moon, Sun } from 'lucide-react';
import { TxtPrepareLogo } from '../components/TxtPrepareLogo';

interface NameOnboardingProps {
  initialName?: string;
  email?: string | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onComplete: (name: string) => Promise<void>;
  onSignOut: () => void;
}

export const NameOnboarding: React.FC<NameOnboardingProps> = ({
  initialName = '',
  email,
  isDark,
  onToggleTheme,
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
    <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#060D1A] text-[#0B1F3A] dark:text-slate-100 flex flex-col">
      <div className="h-14 px-6 flex items-center justify-between border-b border-[#DCE3EE] dark:border-[#1B2C4A] bg-white/80 dark:bg-[#060D1A]/90">
        <TxtPrepareLogo size="sm" />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 inline-flex items-center justify-center border border-[#DCE3EE] dark:border-[#1B2C4A] text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="px-2.5 h-8 text-xs font-medium border border-[#DCE3EE] dark:border-[#1B2C4A] text-[#334E73] dark:text-slate-300 hover:border-[#0B1F3A] dark:hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[440px] border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-8 sm:p-10">
          <div className="mb-6">
            <TxtPrepareLogo size="md" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#0B1F3A] dark:text-white leading-snug mb-2">
            What should we call you?
          </h1>
          <p className="text-sm text-[#4B6382] dark:text-slate-400 leading-relaxed mb-7">
            Your name will greet you on your E Maths &amp; A Maths readiness dashboard every time you log in.
            {email ? ` Signed in as ${email}.` : ''}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="student-name-input"
                className="block text-xs font-semibold text-[#0B1F3A] dark:text-slate-200 mb-1.5"
              >
                Your first name or preferred name
              </label>
              <input
                id="student-name-input"
                type="text"
                autoFocus
                maxLength={60}
                value={name}
                disabled={submitting}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ryan, Mei Ling, Shreyansh"
                className="w-full h-11 px-3.5 text-sm bg-[#F7F9FC] dark:bg-[#060D1A] border border-[#CBD5E4] dark:border-[#243B61] text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0B1F3A] dark:focus:border-[#FACC15] transition-colors"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold bg-[#FACC15] text-[#0B1F3A] hover:bg-[#FDE047] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15]"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <>
                  <span>Continue to Dashboard</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
