import React, { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, X } from 'lucide-react';
import {
  requestPasswordReset,
  signInWithEmailAccount,
  signInWithGoogleAccount,
  signUpWithEmailAccount,
} from '../../backend';
import { TxtPrepareLogo } from '../components/TxtPrepareLogo';

interface AuthGateProps {
  initialMode?: 'signin' | 'signup';
  onBack?: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  initialMode = 'signup',
  onBack,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [loadingReset, setLoadingReset] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMessage(null);
    setLoadingGoogle(true);
    try {
      await signInWithGoogleAccount();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    setInfoMessage(null);
    setLoadingReset(true);
    try {
      await requestPasswordReset(email);
      setInfoMessage(`Password reset link sent to ${email.trim()}. Check your inbox.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    } finally {
      setLoadingReset(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoadingEmail(true);
    try {
      if (mode === 'signin') {
        await signInWithEmailAccount(trimmedEmail, password);
      } else {
        const result = await signUpWithEmailAccount(trimmedEmail, password);
        if (result.verificationSent) {
          setInfoMessage(
            'Account created. Check your inbox to verify your email address before logging papers.'
          );
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoadingEmail(false);
    }
  };

  const isSignUp = mode === 'signup';

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-fg)] flex flex-col">
      <header className="w-full">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 h-16 flex items-center">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 h-[44px] sm:h-9 pl-2 pr-3.5 rounded-full text-[15px] sm:text-[13px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 cursor-pointer"
            >
              <ArrowLeft className="w-[18px] h-[18px]" strokeWidth={1.5} aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : (
            <TxtPrepareLogo size="sm" />
          )}
        </div>
      </header>

      <main className="flex-1 flex justify-center px-5 pt-6 sm:pt-10 pb-20">
        <div className="w-full max-w-[420px] flex flex-col gap-8">
          <div className="flex flex-col items-center text-center gap-3">
            <TxtPrepareLogo size="md" />
            <h1 className="text-[28px] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--color-fg)]">
              {isSignUp ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="text-[15px] text-[var(--color-muted)]">
              {isSignUp
                ? 'Free for Sec 4 students. Takes a minute.'
                : 'Sign in to see your readiness and papers.'}
            </p>
          </div>

          <div className="rounded-[12px] bg-[var(--color-surface)] tp-shadow-soft p-7 flex flex-col gap-5">
            {/* Segmented Mode Switcher */}
            <div
              role="group"
              aria-label="Account"
              className="flex p-[3px] rounded-full bg-[var(--color-hover)]"
            >
              <button
                type="button"
                aria-pressed={isSignUp}
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setInfoMessage(null);
                }}
                className={`flex-1 h-[38px] rounded-full text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                  isSignUp
                    ? 'bg-[var(--color-surface)] text-[var(--color-fg)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                }`}
              >
                Create account
              </button>
              <button
                type="button"
                aria-pressed={!isSignUp}
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setInfoMessage(null);
                }}
                className={`flex-1 h-[38px] rounded-full text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                  !isSignUp
                    ? 'bg-[var(--color-surface)] text-[var(--color-fg)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                }`}
              >
                Sign in
              </button>
            </div>

            {/* Google Sign In */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loadingGoogle || loadingEmail}
              className="w-full h-[44px] px-5 rounded-full bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-fg)] text-[15px] font-medium inline-flex items-center justify-center gap-2.5 hover:bg-[var(--color-hover)] disabled:opacity-40 transition-colors duration-150 cursor-pointer"
            >
              {loadingGoogle ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <span
                  aria-hidden="true"
                  className="w-5 h-5 rounded-full border-[1.5px] border-current inline-flex items-center justify-center text-[12px] font-semibold leading-none"
                >
                  G
                </span>
              )}
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3">
              <span className="flex-1 h-px bg-[var(--color-line)]" />
              <span className="text-[13px] text-[var(--color-muted)]">or with email</span>
              <span className="flex-1 h-px bg-[var(--color-line)]" />
            </div>

            <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4" noValidate>
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="auth-email"
                  className="text-[13px] font-medium text-[var(--color-fg)]"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@school.edu.sg"
                  className="tp-input"
                />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="auth-password"
                    className="text-[13px] font-medium text-[var(--color-fg)]"
                  >
                    Password
                  </label>
                  {!isSignUp && (
                    <button
                      type="button"
                      disabled={loadingReset}
                      onClick={() => void handleForgotPassword()}
                      className="text-[13px] font-medium text-[var(--color-accent-ink)] hover:underline underline-offset-[3px] disabled:opacity-50 cursor-pointer"
                    >
                      {loadingReset ? 'Sending…' : 'Forgot password?'}
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  aria-describedby={isSignUp ? 'auth-pw-hint' : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="tp-input"
                />
                {isSignUp && (
                  <span id="auth-pw-hint" className="text-[13px] text-[var(--color-muted)]">
                    At least 8 characters.
                  </span>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-[8px] bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)] text-[13px] leading-relaxed"
                >
                  {error}
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  className="px-3.5 py-2.5 rounded-[8px] bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] text-[13px] leading-relaxed"
                >
                  {infoMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={loadingEmail || loadingGoogle}
                className="w-full h-[44px] mt-1 px-5 rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] text-[15px] font-medium inline-flex items-center justify-center gap-2 hover:opacity-85 disabled:opacity-40 transition-opacity duration-150 cursor-pointer"
              >
                {loadingEmail && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{isSignUp ? 'Create account' : 'Sign in'}</span>
              </button>
            </form>
          </div>

          {isSignUp && (
            <p className="text-[13px] text-[var(--color-muted)] text-center">
              By creating an account you agree to the{' '}
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="font-medium text-[var(--color-accent-ink)] hover:underline underline-offset-[3px] cursor-pointer"
              >
                Terms
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="font-medium text-[var(--color-accent-ink)] hover:underline underline-offset-[3px] cursor-pointer"
              >
                Privacy Policy
              </button>
              .
            </p>
          )}
        </div>
      </main>

      {legalModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-legal-title"
        >
          <div
            className="fixed inset-0 bg-[var(--color-scrim)] tp-animate-fade"
            onClick={() => setLegalModal(null)}
          />
          <div className="relative z-10 max-w-md w-full rounded-[12px] bg-[var(--color-surface)] tp-shadow-soft p-6 sm:p-7 space-y-4 tp-animate-fade">
            <div className="flex items-center justify-between gap-4">
              <h2 id="auth-legal-title" className="text-[20px] font-semibold tracking-[-0.01em]">
                {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Use'}
              </h2>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close dialog"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[var(--color-muted)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <p className="text-[15px] text-[var(--color-muted)] leading-relaxed">
              {legalModal === 'privacy'
                ? 'Your uploaded papers and marking history stay private to your account and are used solely to compute your readiness score and focus chapters.'
                : 'txtPrepare supports Sec 4 students preparing for the 2027 SEC K310 and K341 syllabuses. Marking feedback is for practice and is not affiliated with SEAB.'}
            </p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="h-9 px-4 rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] text-[13px] font-medium hover:opacity-85 transition-opacity cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
