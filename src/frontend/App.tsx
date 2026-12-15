import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  buildPaperSignature,
  deleteLoggedPaper,
  getDashboardAnalytics,
  getPaperDetails,
  loadUserDisplayName,
  saveUserDisplayName,
  SEED_OVERALL_FEEDBACK,
  SEED_PAPERS,
  signOutSession,
  subscribeAuthSession,
  subscribeUserGradedPapers,
  synthesizeAllAroundFeedback,
  uploadAndGradePaper,
  type AuthUserSession,
  type GradedPaper,
  type MathSubject,
  type OverallFeedback,
  type SubjectFilter,
} from '../backend';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type WorkspaceView } from './components/Header';
import { AuthGate } from './pages/AuthGate';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { NameOnboarding } from './pages/NameOnboarding';
import { PaperDetailView } from './pages/PaperDetailView';
import { UploadPage } from './pages/UploadPage';

function getViewFromPathname(pathname: string): WorkspaceView {
  if (pathname.startsWith('/upload')) return 'upload';
  return 'dashboard';
}

function getPathnameFromView(view: WorkspaceView): string {
  return view === 'upload' ? '/upload' : '/';
}

function getQueryParam(key: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(key);
}

function isAutostartPreview(): boolean {
  return getQueryParam('autostart') === '1';
}

function isOnboardingPreview(): boolean {
  return isAutostartPreview() && getQueryParam('onboard') === '1';
}

function WorkspaceShell() {
  const [previewMode, setPreviewMode] = useState<boolean>(() => isAutostartPreview());
  const [session, setSession] = useState<AuthUserSession | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(() => isAutostartPreview());

  const [unauthView, setUnauthView] = useState<'landing' | 'auth'>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'signup' | 'signin'>('signup');

  const [profileReady, setProfileReady] = useState<boolean>(() => isAutostartPreview());
  const [userName, setUserName] = useState<string | null>(() =>
    isAutostartPreview() ? (isOnboardingPreview() ? null : 'Mei Ling') : null
  );

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const [activeView, setActiveView] = useState<WorkspaceView>(() =>
    typeof window !== 'undefined' ? getViewFromPathname(window.location.pathname) : 'dashboard'
  );
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('Combined');
  const [selectedPaperId, setSelectedPaperId] = useState<string | null>(null);

  const [papers, setPapers] = useState<GradedPaper[]>(() =>
    isAutostartPreview() ? SEED_PAPERS : []
  );
  const [loadingPapers, setLoadingPapers] = useState<boolean>(() => !isAutostartPreview());
  const [storageError, setStorageError] = useState<string | null>(null);

  const [feedbackByFilter, setFeedbackByFilter] = useState<
    Partial<Record<SubjectFilter, OverallFeedback>>
  >(() => (isAutostartPreview() ? SEED_OVERALL_FEEDBACK : {}));
  const [loadingFeedback, setLoadingFeedback] = useState<boolean>(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const lastSynthesizedSigRef = useRef<Partial<Record<SubjectFilter, string>>>(
    isAutostartPreview()
      ? {
          Combined: SEED_OVERALL_FEEDBACK.Combined.paperCountSignature,
          'E Maths': SEED_OVERALL_FEEDBACK['E Maths'].paperCountSignature,
          'A Maths': SEED_OVERALL_FEEDBACK['A Maths'].paperCountSignature,
        }
      : {}
  );

  useEffect(() => {
    const handlePopState = () => {
      setActiveView(getViewFromPathname(window.location.pathname));
      setSelectedPaperId(null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleSelectView = useCallback((view: WorkspaceView) => {
    setActiveView(view);
    setSelectedPaperId(null);
    const nextPath = getPathnameFromView(view);
    const search = window.location.search;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', `${nextPath}${search}`);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        try {
          localStorage.setItem('txtprepare_theme', 'dark');
        } catch {
          // ignore
        }
      } else {
        document.documentElement.classList.remove('dark');
        try {
          localStorage.setItem('txtprepare_theme', 'light');
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, []);

  // Auth subscription via backend facade
  useEffect(() => {
    if (previewMode) {
      setAuthReady(true);
      setProfileReady(true);
      return;
    }
    return subscribeAuthSession((nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
      if (!nextSession) {
        setUserName(null);
        setProfileReady(true);
      }
    });
  }, [previewMode]);

  // Display name lookup via backend facade
  useEffect(() => {
    if (previewMode || !authReady || !session) return;
    let cancelled = false;
    setProfileReady(false);

    (async () => {
      const savedName = await loadUserDisplayName(session.uid);
      if (!cancelled) {
        setUserName(savedName);
        setProfileReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, session, previewMode]);

  // Graded papers subscription via backend facade
  useEffect(() => {
    if (previewMode) return;
    if (!authReady || !session) {
      setPapers([]);
      setFeedbackByFilter({});
      setLoadingPapers(false);
      return;
    }

    setLoadingPapers(true);
    setStorageError(null);

    return subscribeUserGradedPapers(
      session.uid,
      (items) => {
        setPapers(items);
        setLoadingPapers(false);
      },
      (err) => {
        setStorageError(err.message);
        setLoadingPapers(false);
      }
    );
  }, [authReady, session, previewMode]);

  const currentFeedback = feedbackByFilter[subjectFilter] ?? null;

  const analytics = useMemo(
    () => getDashboardAnalytics(papers, subjectFilter, currentFeedback),
    [papers, subjectFilter, currentFeedback]
  );

  const paperSignature = useMemo(
    () => buildPaperSignature(papers, subjectFilter),
    [papers, subjectFilter]
  );

  const runOverallFeedbackSynthesis = useCallback(
    async (forceRefresh = false) => {
      if (analytics.papers.length === 0) {
        setFeedbackError(null);
        return;
      }
      if (
        !forceRefresh &&
        lastSynthesizedSigRef.current[subjectFilter] === paperSignature &&
        feedbackByFilter[subjectFilter]
      ) {
        return;
      }

      setLoadingFeedback(true);
      setFeedbackError(null);

      try {
        const result = await synthesizeAllAroundFeedback({
          papers,
          filter: subjectFilter,
          userId: session?.uid,
          emailVerified: session?.emailVerified,
          previewMode,
          forceRefresh,
        });
        if (result) {
          setFeedbackByFilter((prev) => ({ ...prev, [subjectFilter]: result }));
          lastSynthesizedSigRef.current[subjectFilter] = paperSignature;
        }
      } catch (err: unknown) {
        setFeedbackError(
          err instanceof Error ? err.message : 'Unable to synthesize all-around feedback.'
        );
      } finally {
        setLoadingFeedback(false);
      }
    },
    [
      analytics.papers.length,
      subjectFilter,
      paperSignature,
      feedbackByFilter,
      papers,
      session,
      previewMode,
    ]
  );

  useEffect(() => {
    if (loadingPapers) return;
    if (analytics.papers.length === 0) {
      lastSynthesizedSigRef.current[subjectFilter] = '';
      return;
    }
    if (lastSynthesizedSigRef.current[subjectFilter] !== paperSignature) {
      void runOverallFeedbackSynthesis(false);
    }
  }, [
    loadingPapers,
    analytics.papers.length,
    subjectFilter,
    paperSignature,
    runOverallFeedbackSynthesis,
  ]);

  const handleCompleteOnboarding = useCallback(
    async (chosenName: string) => {
      if (previewMode) {
        setUserName(chosenName.trim().slice(0, 60));
        return;
      }
      if (!session) return;
      const saved = await saveUserDisplayName(session.uid, chosenName, session.emailVerified);
      setUserName(saved);
    },
    [previewMode, session]
  );

  const handleUploadAndGrade = useCallback(
    async (params: { file: File; subject: MathSubject; contextNotes: string }) => {
      const gradedPaper = await uploadAndGradePaper({
        file: params.file,
        subject: params.subject,
        contextNotes: params.contextNotes,
        userId: session?.uid,
        emailVerified: session?.emailVerified,
        existingPapers: papers,
        previewMode,
      });

      if (previewMode) {
        setPapers((prev) => [gradedPaper, ...prev]);
      }

      setActiveView('dashboard');
      setSelectedPaperId(gradedPaper.id);
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', `/${window.location.search}`);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [session, papers, previewMode]
  );

  const handleDeletePaper = useCallback(
    async (paperId: string) => {
      await deleteLoggedPaper(paperId, previewMode);
      if (previewMode) {
        setPapers((prev) => prev.filter((p) => p.id !== paperId));
      }
      setSelectedPaperId(null);
    },
    [previewMode]
  );

  const handleSignOut = useCallback(async () => {
    if (previewMode) {
      setPreviewMode(false);
      setPapers([]);
      setFeedbackByFilter({});
      setUserName(null);
      setSelectedPaperId(null);
      setUnauthView('landing');
      const url = new URL(window.location.href);
      url.searchParams.delete('autostart');
      url.searchParams.delete('onboard');
      window.history.replaceState({}, '', url.pathname);
      return;
    }
    setUnauthView('landing');
    setSelectedPaperId(null);
    await signOutSession();
  }, [previewMode]);

  const selectedPaper = useMemo(
    () => (selectedPaperId ? getPaperDetails(papers, selectedPaperId) : null),
    [papers, selectedPaperId]
  );

  if (!authReady || ((previewMode || session) && !profileReady)) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#060D1A] flex items-center justify-center">
        <Loader2
          className="w-5 h-5 animate-spin text-[#0B1F3A] dark:text-[#FACC15]"
          aria-label="Loading session"
        />
      </div>
    );
  }

  if (!previewMode && !session) {
    if (unauthView === 'auth') {
      return (
        <AuthGate
          initialMode={authInitialMode}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onBack={() => {
            setUnauthView('landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />
      );
    }

    return (
      <LandingPage
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onGetStarted={(mode) => {
          setAuthInitialMode(mode);
          setUnauthView('auth');
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
      />
    );
  }

  if (!userName) {
    const suggestedFirstName = session?.displayName ? session.displayName.split(' ')[0] : '';
    return (
      <NameOnboarding
        initialName={suggestedFirstName}
        email={session?.email}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onComplete={handleCompleteOnboarding}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#060D1A] text-[#0B1F3A] dark:text-slate-100 flex flex-col">
      <Header
        activeView={activeView}
        onSelectView={handleSelectView}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onSignOut={handleSignOut}
      />

      {storageError && (
        <div role="alert" className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="px-4 py-3 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60">
            Unable to sync graded papers with Firestore. Please check your network connection and permissions.
          </div>
        </div>
      )}

      <main className="flex-1">
        {selectedPaper ? (
          <PaperDetailView
            paper={selectedPaper}
            onBack={() => {
              setSelectedPaperId(null);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onDelete={handleDeletePaper}
          />
        ) : activeView === 'upload' ? (
          <UploadPage
            existingPapers={papers}
            onSubmitPaper={handleUploadAndGrade}
          />
        ) : (
          <DashboardPage
            userName={userName}
            analytics={analytics}
            loadingPapers={loadingPapers}
            loadingFeedback={loadingFeedback}
            feedbackError={feedbackError}
            onChangeFilter={setSubjectFilter}
            onRefreshFeedback={() => void runOverallFeedbackSynthesis(true)}
            onSelectPaper={(paper) => {
              setSelectedPaperId(paper.id);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onNavigateUpload={() => handleSelectView('upload')}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceShell />
    </ErrorBoundary>
  );
}
