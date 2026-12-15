import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  buildPaperSignature,
  deleteLoggedPaper,
  getDashboardAnalytics,
  getPaperDetails,
  loadUserDisplayName,
  refreshAuthSession,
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
import { OfflineIndicator } from './components/OfflineIndicator';
import { PaperDetailDrawer } from './components/PaperDetailDrawer';
import { AuthGate } from './pages/AuthGate';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { MaterialPage } from './pages/MaterialPage';
import { NameOnboarding } from './pages/NameOnboarding';
import { UploadPage } from './pages/UploadPage';

function getViewFromPathname(pathname: string): WorkspaceView {
  if (pathname.startsWith('/upload')) return 'upload';
  if (pathname.startsWith('/material')) return 'material';
  return 'dashboard';
}

function getPathnameFromView(view: WorkspaceView): string {
  if (view === 'upload') return '/upload';
  if (view === 'material') return '/material';
  return '/';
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

function isEmptyPreview(): boolean {
  return isAutostartPreview() && getQueryParam('empty') === '1';
}

function isLoadingPreview(): boolean {
  return isAutostartPreview() && getQueryParam('loading') === '1';
}

function getInitialWorkspaceView(): WorkspaceView {
  if (typeof window === 'undefined') return 'dashboard';
  const viewParam = getQueryParam('view');
  if (viewParam === 'upload' || viewParam === 'material' || viewParam === 'dashboard') {
    return viewParam;
  }
  return getViewFromPathname(window.location.pathname);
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

  const [activeView, setActiveView] = useState<WorkspaceView>(() => getInitialWorkspaceView());
  const [selectedPaperId, setSelectedPaperId] = useState<string | null>(null);
  const [materialFocusChapter, setMaterialFocusChapter] = useState<string | null>(null);

  const [papers, setPapers] = useState<GradedPaper[]>(() =>
    isAutostartPreview() && !isEmptyPreview() ? SEED_PAPERS : []
  );
  const [loadingPapers, setLoadingPapers] = useState<boolean>(() =>
    isAutostartPreview() ? isLoadingPreview() : true
  );
  const [storageError, setStorageError] = useState<string | null>(null);

  const subjectFilter: SubjectFilter = 'Combined';
  const [feedbackByFilter, setFeedbackByFilter] = useState<
    Partial<Record<SubjectFilter, OverallFeedback>>
  >(() => (isAutostartPreview() && !isEmptyPreview() ? SEED_OVERALL_FEEDBACK : {}));
  const [loadingFeedback, setLoadingFeedback] = useState<boolean>(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const lastSynthesizedSigRef = useRef<Partial<Record<SubjectFilter, string>>>(
    isAutostartPreview() && !isEmptyPreview()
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

  const handleSetTheme = useCallback((dark: boolean) => {
    setIsDark(dark);
    if (dark) {
      document.documentElement.classList.add('dark');
      try {
        localStorage.setItem('txtprepare_theme', 'dark');
      } catch {
        // ignore storage errors
      }
    } else {
      document.documentElement.classList.remove('dark');
      try {
        localStorage.setItem('txtprepare_theme', 'light');
      } catch {
        // ignore storage errors
      }
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', dark ? '#16120D' : '#FFEEDB');
    }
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

  const feedbackInFlightRef = useRef<boolean>(false);
  const attemptedSigRef = useRef<Partial<Record<SubjectFilter, string>>>(
    isAutostartPreview() && !isEmptyPreview()
      ? {
          Combined: SEED_OVERALL_FEEDBACK.Combined.paperCountSignature,
          'E Maths': SEED_OVERALL_FEEDBACK['E Maths'].paperCountSignature,
          'A Maths': SEED_OVERALL_FEEDBACK['A Maths'].paperCountSignature,
        }
      : {}
  );

  const runOverallFeedbackSynthesis = useCallback(
    async (forceRefresh = false, retryCount = 0) => {
      if (analytics.papers.length === 0) {
        setFeedbackError(null);
        return;
      }
      if (feedbackInFlightRef.current) {
        return;
      }
      if (
        !forceRefresh &&
        lastSynthesizedSigRef.current[subjectFilter] === paperSignature &&
        feedbackByFilter[subjectFilter]
      ) {
        return;
      }

      feedbackInFlightRef.current = true;
      attemptedSigRef.current[subjectFilter] = paperSignature;
      setLoadingFeedback(true);
      setFeedbackError(null);

      let scheduledRetry = false;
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
        const message =
          err instanceof Error ? err.message : 'Unable to refresh study recommendations.';
        const isTransientBusy =
          message.includes('temporarily busy') || message.includes('503');
        if (!forceRefresh && isTransientBusy && retryCount < 1) {
          scheduledRetry = true;
          window.setTimeout(() => {
            void runOverallFeedbackSynthesis(false, retryCount + 1);
          }, 2500);
        } else {
          setFeedbackError(message);
        }
      } finally {
        feedbackInFlightRef.current = false;
        if (!scheduledRetry) {
          setLoadingFeedback(false);
        }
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
      attemptedSigRef.current[subjectFilter] = '';
      return;
    }
    if (
      lastSynthesizedSigRef.current[subjectFilter] !== paperSignature &&
      attemptedSigRef.current[subjectFilter] !== paperSignature
    ) {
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
    async (params: {
      file: File;
      subject: MathSubject;
      contextNotes: string;
      signal?: AbortSignal;
    }) => {
      const gradedPaper = await uploadAndGradePaper({
        file: params.file,
        subject: params.subject,
        contextNotes: params.contextNotes,
        userId: session?.uid,
        emailVerified: session?.emailVerified,
        existingPapers: papers,
        previewMode,
        signal: params.signal,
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

  const handleOpenMaterialChapter = useCallback(
    (chapterKey: string) => {
      setMaterialFocusChapter(chapterKey);
      handleSelectView('material');
    },
    [handleSelectView]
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
      url.searchParams.delete('empty');
      url.searchParams.delete('loading');
      url.searchParams.delete('view');
      window.history.replaceState({}, '', url.pathname);
      return;
    }
    setUnauthView('landing');
    setSelectedPaperId(null);
    await signOutSession();
  }, [previewMode]);

  const handleRefreshVerification = useCallback(async (): Promise<boolean> => {
    if (previewMode) return true;
    const refreshed = await refreshAuthSession();
    if (refreshed) {
      setSession(refreshed);
      if (refreshed.emailVerified && userName) {
        try {
          await saveUserDisplayName(refreshed.uid, userName, true);
        } catch {
          // Non-blocking profile sync after verification
        }
      }
      return refreshed.emailVerified;
    }
    return false;
  }, [previewMode, userName]);

  const selectedPaper = useMemo(
    () => (selectedPaperId ? getPaperDetails(papers, selectedPaperId) : null),
    [papers, selectedPaperId]
  );

  if (!authReady || ((previewMode || session) && !profileReady)) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center">
        <Loader2
          className="w-5 h-5 animate-spin text-[var(--color-accent-ink)]"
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
          onBack={() => {
            setUnauthView('landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />
      );
    }

    return (
      <LandingPage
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
        onComplete={handleCompleteOnboarding}
        onSignOut={handleSignOut}
      />
    );
  }

  const displayEmail = session?.email ?? (previewMode ? 'mei.ling@school.edu.sg' : null);

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-fg)] flex flex-col">
      <Header
        activeView={activeView}
        onSelectView={handleSelectView}
        userName={userName}
        userEmail={displayEmail}
        isDark={isDark}
        onSetTheme={handleSetTheme}
        onSignOut={handleSignOut}
      />

      {storageError && (
        <div role="alert" className="max-w-[1040px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="rounded-[12px] px-4 py-3 text-[13px] text-[var(--color-danger-ink)] bg-[var(--color-danger-soft)]">
            Unable to sync graded papers right now. Please check your network connection and permissions.
          </div>
        </div>
      )}

      <main className="flex-1 pb-20 sm:pb-0">
        {activeView === 'upload' ? (
          <UploadPage
            existingPapers={papers}
            emailVerified={previewMode ? true : Boolean(session?.emailVerified)}
            userEmail={displayEmail}
            onRefreshVerification={handleRefreshVerification}
            onSubmitPaper={handleUploadAndGrade}
          />
        ) : activeView === 'material' ? (
          <MaterialPage
            papers={papers}
            initialChapterKey={materialFocusChapter}
            onConsumedInitialChapter={() => setMaterialFocusChapter(null)}
          />
        ) : (
          <DashboardPage
            userName={userName}
            analytics={analytics}
            loadingPapers={loadingPapers}
            loadingFeedback={loadingFeedback}
            feedbackError={feedbackError}
            onRefreshFeedback={() => void runOverallFeedbackSynthesis(true)}
            onSelectPaper={(paper) => setSelectedPaperId(paper.id)}
            onNavigateUpload={() => handleSelectView('upload')}
            onOpenMaterialChapter={handleOpenMaterialChapter}
          />
        )}
      </main>

      <PaperDetailDrawer
        paper={selectedPaper}
        onClose={() => setSelectedPaperId(null)}
        onDelete={handleDeletePaper}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceShell />
      <OfflineIndicator />
    </ErrorBoundary>
  );
}
