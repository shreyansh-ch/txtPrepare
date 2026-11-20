import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { ArrowLeft, Loader2, Moon, Sun } from 'lucide-react';
import { auth, googleAuthProvider } from '../lib/firebase';
import { TxtPrepareLogo } from './TxtPrepareLogo';

interface AuthGateProps {
  initialMode?: 'signin' | 'signup';
  isDark: boolean;
  onToggleTheme: () => void;
  onBack?: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  initialMode = 'signup',
  isDark,
  onToggleTheme,
  onBack,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMessage(null);
    setLoadingGoogle(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed before completing.');
      } else if (code === 'auth/popup-blocked') {
        setError('Browser blocked the sign-in popup. Please allow popups for this site and try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
      }
    } finally {
      setLoadingGoogle(false);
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
    if (mode === 'signup' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoadingEmail(true);
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        try {
          await sendEmailVerification(cred.user);
          setInfoMessage(
            'Account created. Check your inbox to verify your email address before logging papers.'
          );
        } catch {
          // Account created; verification email may be throttled
        }
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Email/Password sign-in is not yet enabled in this Firebase project. Use "Continue with Google" above, or enable Email/Password under Authentication > Sign-in method in the Firebase Console.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Invalid email or password. Please verify your credentials.');
      } else if (code === 'auth/email-already-in-use') {
        setError('An account with this email already exists. Switch to Sign In.');
      } else {
        setError(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setLoadingEmail(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#060D1A] text-[#0B1F3A] dark:text-slate-100 flex flex-col">
      <div className="h-14 px-4 sm:px-6 flex items-center justify-between border-b border-[#DCE3EE] dark:border-[#1B2C4A] bg-white/80 dark:bg-[#060D1A]/90">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to overview</span>
          </button>
        ) : (
          <TxtPrepareLogo size="sm" />
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-8 h-8 inline-flex items-center justify-center border border-[#DCE3EE] dark:border-[#1B2C4A] text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[430px] border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-8 sm:p-10">
          <div className="mb-7">
            <TxtPrepareLogo size="md" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#0B1F3A] dark:text-white leading-snug mb-2">
            {mode === 'signup' ? 'Create your txtPrepare account' : 'Sign in to txtPrepare'}
          </h1>
          <p className="text-sm text-[#4B6382] dark:text-slate-400 leading-relaxed mb-7">
            {mode === 'signup'
              ? 'Start tracking your Singapore O-Level and 2027 SEC (G3) readiness with uncompromising SEAB-standard PDF grading.'
              : 'Welcome back. Sign in to view your readiness score, tactical directives, and marked scripts.'}
          </p>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loadingGoogle || loadingEmail}
            className="w-full h-11 px-4 inline-flex items-center justify-center gap-2.5 text-sm font-semibold bg-[#0B1F3A] text-[#FACC15] dark:bg-[#FACC15] dark:text-[#0B1F3A] hover:bg-[#132B4D] dark:hover:bg-[#FDE047] disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15]"
          >
            {loadingGoogle ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.94 2.29-1.99 2.99v2.48h3.22c1.89-1.74 2.98-4.3 2.98-7.35 0-.7-.06-1.38-.18-2.04h-.12Z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 22c2.7 0 4.96-.9 6.62-2.43l-3.22-2.48c-.9.6-2.04.96-3.4.96-2.61 0-4.83-1.76-5.62-4.13H3.22v2.56A9.99 9.99 0 0 0 12.17 22Z"
                />
                <path
                  fill="currentColor"
                  d="M6.55 13.92a5.98 5.98 0 0 1 0-3.84V7.52H3.22a10 10 0 0 0 0 8.96l3.33-2.56Z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 5.95c1.47 0 2.79.5 3.83 1.5l2.87-2.87C17.13 2.96 14.87 2 12.17 2a9.99 9.99 0 0 0-8.95 5.52l3.33 2.56c.79-2.37 3.01-4.13 5.62-4.13Z"
                />
              </svg>
            )}
            <span>Continue with Google</span>
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#DCE3EE] dark:bg-[#1B2C4A]" />
            <span className="text-xs text-[#647B99] dark:text-slate-500">or with email</span>
            <div className="h-px flex-1 bg-[#DCE3EE] dark:bg-[#1B2C4A]" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3.5" noValidate>
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-[#0B1F3A] dark:text-slate-200 mb-1.5"
              >
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@school.edu.sg"
                className="w-full h-10 px-3 text-sm bg-[#F7F9FC] dark:bg-[#060D1A] border border-[#CBD5E4] dark:border-[#243B61] text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0B1F3A] dark:focus:border-[#FACC15] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-[#0B1F3A] dark:text-slate-200 mb-1.5"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 text-sm bg-[#F7F9FC] dark:bg-[#060D1A] border border-[#CBD5E4] dark:border-[#243B61] text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0B1F3A] dark:focus:border-[#FACC15] transition-colors"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 leading-relaxed"
              >
                {error}
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="p-3 text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 leading-relaxed"
              >
                {infoMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loadingEmail || loadingGoogle}
              className="w-full h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold border border-[#0B1F3A] dark:border-[#FACC15]/70 text-[#0B1F3A] dark:text-[#FACC15] hover:bg-[#FACC15] hover:text-[#0B1F3A] hover:border-[#EAB308] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loadingEmail && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{mode === 'signin' ? 'Sign in with Email' : 'Create Account'}</span>
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-[#DCE3EE] dark:border-[#1B2C4A] flex items-center justify-between text-xs text-[#4B6382] dark:text-slate-400">
            <span>{mode === 'signin' ? 'New to txtPrepare?' : 'Already have an account?'}</span>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError(null);
                setInfoMessage(null);
              }}
              className="font-semibold text-[#0B1F3A] dark:text-[#FACC15] hover:underline cursor-pointer"
            >
              {mode === 'signin' ? 'Create an account' : 'Sign in instead'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
