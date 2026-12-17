import React, { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  requestPasswordReset,
  signInWithEmailAccount,
  signInWithGoogleAccount,
  signUpWithEmailAccount,
} from '../../backend';
import { ContactModal } from '../components/ContactModal';
import { EASE_OUT, SmoothCollapse, SPRING_GENTLE } from '../components/motionPresets';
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
  const [contactOpen, setContactOpen] = useState(false);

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
        <div className="max-w-[1040px] mx-auto px-5 sm:px-6 h-16 flex items-center justify-between">
          <TxtPrepareLogo size="sm" />
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 h-[44px] sm:h-9 px-3 rounded-[8px] text-[14px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.7} aria-hidden="true" />
              <span>Back</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-start lg:items-center">
        <div className="max-w-[1040px] w-full mx-auto px-5 sm:px-6 pt-8 sm:pt-12 pb-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left column: Form */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease: EASE_OUT }}
            className="lg:col-span-5 w-full max-w-[420px] flex flex-col gap-6"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
                className="space-y-1.5"
              >
                <h1 className="text-[28px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-fg)]">
                  {isSignUp ? 'Create your account' : 'Welcome back'}
                </h1>
                <p className="text-[15px] text-[var(--color-muted)]">
                  {isSignUp
                    ? 'Free for Sec 4 students. It takes a minute.'
                    : 'Sign in to see your papers and readiness.'}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Google Sign In */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loadingGoogle || loadingEmail}
              className="tm-press w-full h-[46px] px-5 rounded-[8px] bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-fg)] text-[15px] font-medium inline-flex items-center justify-center gap-2.5 hover:bg-[var(--color-hover)] disabled:opacity-40 transition-colors duration-150 cursor-pointer"
            >
              {loadingGoogle ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <span
                  aria-hidden="true"
                  className="w-5 h-5 rounded-full border-[1.5px] border-current inline-flex items-center justify-center text-[11px] font-semibold leading-none"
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
              <div className="flex flex-col gap-1.5">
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
                  className="tm-input"
                />
              </div>

              <div className="flex flex-col gap-1.5">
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
                      className="text-[13px] font-medium text-[var(--color-fg)] underline underline-offset-[4px] decoration-[var(--color-line)] hover:decoration-[var(--color-fg)] disabled:opacity-50 cursor-pointer"
                    >
                      {loadingReset ? 'Sending…' : 'Forgot it?'}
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
                  className="tm-input"
                />
                <SmoothCollapse open={isSignUp}>
                  <span id="auth-pw-hint" className="block text-[13px] text-[var(--color-muted)]">
                    At least 8 characters.
                  </span>
                </SmoothCollapse>
              </div>

              <SmoothCollapse open={Boolean(error)}>
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-[8px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] text-[13px] leading-relaxed"
                >
                  {error}
                </div>
              </SmoothCollapse>

              <SmoothCollapse open={Boolean(infoMessage)}>
                <div
                  role="status"
                  className="px-3.5 py-2.5 rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] text-[13px] leading-relaxed"
                >
                  {infoMessage}
                </div>
              </SmoothCollapse>

              <button
                type="submit"
                disabled={loadingEmail || loadingGoogle}
                className="tm-press w-full h-[46px] mt-1 px-5 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[15px] font-medium inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-40 transition-opacity duration-150 cursor-pointer"
              >
                {loadingEmail && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{isSignUp ? 'Create account' : 'Sign in'}</span>
              </button>
            </form>

            <div className="space-y-2 text-[14px] text-[var(--color-muted)]">
              <p>
                {isSignUp ? 'Already have an account? ' : 'New to txtMaths? '}
                <button
                  type="button"
                  onClick={() => {
                    setMode(isSignUp ? 'signin' : 'signup');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className="font-semibold text-[var(--color-fg)] underline underline-offset-[4px] decoration-[var(--color-line)] hover:decoration-[var(--color-fg)] cursor-pointer"
                >
                  {isSignUp ? 'Sign in' : 'Create an account'}
                </button>
              </p>

              <SmoothCollapse open={isSignUp}>
                <p className="text-[12.5px] text-[var(--color-muted)]">
                  By creating an account you agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="font-medium text-[var(--color-fg)] hover:underline underline-offset-[3px] cursor-pointer"
                  >
                    Terms
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="font-medium text-[var(--color-fg)] hover:underline underline-offset-[3px] cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                  .
                </p>
              </SmoothCollapse>
              <p className="text-[12.5px] text-[var(--color-muted)] pt-1">
                Having trouble or spotted a bug?{' '}
                <button
                  type="button"
                  onClick={() => setContactOpen(true)}
                  className="font-medium text-[var(--color-fg)] hover:underline underline-offset-[3px] cursor-pointer"
                >
                  Contact us
                </button>
              </p>
            </div>
          </motion.div>

          {/* Right column: Desktop preview panel */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.08, ease: EASE_OUT }}
            className="hidden lg:flex lg:col-span-7 justify-end"
          >
            <div className="w-full max-w-[490px] rounded-[16px] bg-[var(--color-sunk)] border border-[var(--color-line)]/70 p-9 space-y-8">
              <p className="text-[13px] font-medium text-[var(--color-muted)]">
                What a marked paper looks like
              </p>

              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                whileHover={{ y: -4, rotate: 0 }}
                transition={{ duration: 0.42, delay: 0.14, ease: EASE_OUT }}
                className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-line)] p-6 tm-shadow-float -rotate-[1.5deg] space-y-4 will-change-transform"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[16px] font-semibold text-[var(--color-fg)]">
                      WA3 Revision, A Maths
                    </p>
                    <p className="text-[13px] text-[var(--color-muted)] mt-0.5">
                      Marked 16 Dec, 16 questions
                    </p>
                  </div>
                  <span className="text-[26px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums shrink-0 leading-none">
                    37 / 42
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] text-[12px] font-medium">
                    Logarithms strong
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-[8px] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] text-[12px] font-medium">
                    Binomial: 2 slips
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-[8px] bg-[var(--color-taupe-soft)] text-[var(--color-taupe-ink)] text-[12px] font-medium">
                    Worksheet
                  </span>
                </div>
              </motion.div>

              <p className="text-[14px] text-[var(--color-muted)] leading-relaxed max-w-[340px]">
                Every lost mark comes with a reason, so you know exactly what to fix.
              </p>
            </div>
          </motion.div>
        </div>
      </main>

      <AnimatePresence>
        {legalModal && (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center p-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-legal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
              className="fixed inset-0 bg-[var(--color-scrim)] backdrop-blur-[2px]"
              onClick={() => setLegalModal(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={SPRING_GENTLE}
              className="relative z-10 max-w-md w-full rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] tm-shadow-float p-6 sm:p-7 space-y-4"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 id="auth-legal-title" className="text-[20px] font-semibold tracking-[-0.015em]">
                  {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Use'}
                </h2>
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  aria-label="Close dialog"
                  className="tm-press w-9 h-9 rounded-[8px] inline-flex items-center justify-center text-[var(--color-muted)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.7} />
                </button>
              </div>
              <p className="text-[14px] text-[var(--color-muted)] leading-relaxed">
                {legalModal === 'privacy'
                  ? 'Your uploaded papers and marking history stay private to your account and are used solely to compute your readiness score and weak chapters.'
                  : 'txtMaths supports Sec 4 students preparing for the 2027 SEC K310 and K341 syllabuses. Marking feedback is for practice and is not affiliated with SEAB.'}
              </p>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  className="tm-press h-9 px-4 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[13px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
};
