import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import {
  deleteLoggedPaper,
  filterPapersBySubject,
  listUserPapers,
  loadPaperDetail,
  loadUserDisplayName,
  loadUserStats,
  saveUserDisplayName,
  signOutSession,
  subscribeAuthSession,
  updateLoggedPaperTitle,
  uploadAndGradePaper,
  type AuthUserSession,
  type GradePaperPayload,
  type Paper,
  type StatsResponse,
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

function getInitialWorkspaceView(): WorkspaceView {
  if (typeof window === 'undefined') return 'dashboard';
  return getViewFromPathname(window.location.pathname);
}

function WorkspaceShell() {
  const [session, setSession] = useState<AuthUserSession | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const [unauthView, setUnauthView] = useState<'landing' | 'auth'>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'signup' | 'signin'>('signup');

  const [profileReady, setProfileReady] = useState<boolean>(false);
  const [userName, setUserName] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const [activeView, setActiveView] = useState<WorkspaceView>(() => getInitialWorkspaceView());
  const [selectedPaperId, setSelectedPaperId] = useState<string | null>(null);
  const [selectedPaperDetail, setSelectedPaperDetail] = useState<Paper | null>(null);
  const [loadingPaperDetail, setLoadingPaperDetail] = useState<boolean>(false);
  const [paperDetailError, setPaperDetailError] = useState<string | null>(null);
  const [materialFocusChapter, setMaterialFocusChapter] = useState<string | null>(null);

  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('Combined');
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loadingPapers, setLoadingPapers] = useState<boolean>(true);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loadingStats, setLoadingStats] = useState<boolean>(true);
  const [papersError, setPapersError] = useState<string | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const apiError = papersError || statsError;

  const statsRefreshTokenRef = useRef<number>(0);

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
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleSetTheme = useCallback((dark: boolean) => {
    setIsDark(dark);
    if (dark) {
      document.documentElement.classList.add('dark');
      try {
        localStorage.setItem('txtmaths_theme', 'dark');
      } catch {
        // ignore storage errors
      }
    } else {
      document.documentElement.classList.remove('dark');
      try {
        localStorage.setItem('txtmaths_theme', 'light');
      } catch {
        // ignore storage errors
      }
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', dark ? '#0F1622' : '#F1F5F8');
    }
  }, []);

  // Firebase Auth subscription
  useEffect(() => {
    return subscribeAuthSession((nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
      if (!nextSession) {
        setUserName(null);
        setProfileReady(true);
      }
    });
  }, []);

  // Firestore users/{uid} profile lookup
  useEffect(() => {
    if (!authReady || !session) return;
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
  }, [authReady, session]);

  const fetchAllPapers = useCallback(async (signal?: AbortSignal) => {
    setLoadingPapers(true);
    setPapersError(null);
    try {
      const items = await listUserPapers(signal);
      if (!signal?.aborted) {
        setPapers(items);
        setPapersError(null);
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError' || signal?.aborted) return;
      setPapersError(
        err instanceof Error ? err.message : 'Unable to load your papers from the server.'
      );
    } finally {
      if (!signal?.aborted) {
        setLoadingPapers(false);
      }
    }
  }, []);

  const fetchScopedStats = useCallback(
    async (filter: SubjectFilter, signal?: AbortSignal) => {
      const reqId = ++statsRefreshTokenRef.current;
      setLoadingStats(true);
      setStatsError(null);
      try {
        const result = await loadUserStats(filter, signal);
        if (!signal?.aborted && reqId === statsRefreshTokenRef.current) {
          setStats(result);
          setStatsError(null);
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError' || signal?.aborted) return;
        if (reqId === statsRefreshTokenRef.current) {
          setStatsError(
            err instanceof Error ? err.message : 'Unable to load your readiness stats.'
          );
        }
      } finally {
        if (!signal?.aborted && reqId === statsRefreshTokenRef.current) {
          setLoadingStats(false);
        }
      }
    },
    []
  );

  // Load papers from external REST API when signed in
  useEffect(() => {
    if (!authReady || !session) {
      setPapers([]);
      setStats(null);
      setPapersError(null);
      setStatsError(null);
      setLoadingPapers(false);
      setLoadingStats(false);
      return;
    }

    const controller = new AbortController();
    void fetchAllPapers(controller.signal);
    return () => controller.abort();
  }, [authReady, session, fetchAllPapers]);

  // Load stats from external REST API when signed in or subject filter changes
  useEffect(() => {
    if (!authReady || !session) return;
    const controller = new AbortController();
    void fetchScopedStats(subjectFilter, controller.signal);
    return () => controller.abort();
  }, [authReady, session, subjectFilter, fetchScopedStats]);

  // Load full paper detail via GET /api/papers/:id when drawer opens
  useEffect(() => {
    if (!selectedPaperId || !session) {
      setSelectedPaperDetail(null);
      setLoadingPaperDetail(false);
      setPaperDetailError(null);
      return;
    }

    const cached = papers.find((p) => p.id === selectedPaperId) ?? null;
    setSelectedPaperDetail(cached);
    setPaperDetailError(null);

    const controller = new AbortController();
    setLoadingPaperDetail(true);

    (async () => {
      try {
        const fresh = await loadPaperDetail(selectedPaperId, controller.signal);
        if (!controller.signal.aborted) {
          const merged: Paper = {
            ...fresh,
            warnings: fresh.warnings.length > 0 ? fresh.warnings : (cached?.warnings ?? []),
          };
          setSelectedPaperDetail(merged);
          setPapers((prev) => prev.map((p) => (p.id === merged.id ? merged : p)));
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError' || controller.signal.aborted) return;
        setPaperDetailError(
          err instanceof Error ? err.message : 'Unable to refresh paper details.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingPaperDetail(false);
        }
      }
    })();

    return () => controller.abort();
  }, [selectedPaperId, session]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRetrySync = useCallback(() => {
    if (!session) return;
    setPapersError(null);
    setStatsError(null);
    void fetchAllPapers();
    void fetchScopedStats(subjectFilter);
  }, [session, fetchAllPapers, fetchScopedStats, subjectFilter]);

  // Auto-retry failed sync when device network reconnects
  useEffect(() => {
    if (!session || !apiError) return;
    const handleOnline = () => {
      handleRetrySync();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [session, apiError, handleRetrySync]);

  const handleCompleteOnboarding = useCallback(
    async (chosenName: string) => {
      if (!session) return;
      const saved = await saveUserDisplayName(session.uid, chosenName, session.emailVerified);
      setUserName(saved);
    },
    [session]
  );

  const handleUploadAndGrade = useCallback(
    async (payload: GradePaperPayload) => {
      const gradedPaper = await uploadAndGradePaper(payload);

      setPapers((prev) => [gradedPaper, ...prev.filter((p) => p.id !== gradedPaper.id)]);
      setSelectedPaperDetail(gradedPaper);
      setSelectedPaperId(gradedPaper.id);
      setActiveView('dashboard');
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', '/');
      }
      window.scrollTo({ top: 0, behavior: 'instant' });

      // Refresh readiness & weak chapters from /api/stats after grading
      void fetchScopedStats(subjectFilter);
    },
    [fetchScopedStats, subjectFilter]
  );

  const handleRenamePaperTitle = useCallback(async (paperId: string, nextTitle: string) => {
    const updated = await updateLoggedPaperTitle(paperId, nextTitle);
    setPapers((prev) =>
      prev.map((p) =>
        p.id === paperId
          ? {
              ...p,
              ...updated,
              title: updated.title || nextTitle,
              warnings: updated.warnings.length > 0 ? updated.warnings : p.warnings,
            }
          : p
      )
    );
    setSelectedPaperDetail((prev) =>
      prev && prev.id === paperId
        ? {
            ...prev,
            ...updated,
            title: updated.title || nextTitle,
            warnings: updated.warnings.length > 0 ? updated.warnings : prev.warnings,
          }
        : prev
    );
  }, []);

  const handleDeletePaper = useCallback(
    async (paperId: string) => {
      await deleteLoggedPaper(paperId);
      setPapers((prev) => prev.filter((p) => p.id !== paperId));
      setSelectedPaperId(null);
      setSelectedPaperDetail(null);
      void fetchScopedStats(subjectFilter);
    },
    [fetchScopedStats, subjectFilter]
  );

  const handleOpenMaterialChapter = useCallback(
    (chapterKey: string) => {
      setMaterialFocusChapter(chapterKey);
      handleSelectView('material');
    },
    [handleSelectView]
  );

  const handleSignOut = useCallback(async () => {
    setUnauthView('landing');
    setSelectedPaperId(null);
    setSelectedPaperDetail(null);
    setPapers([]);
    setStats(null);
    setPapersError(null);
    setStatsError(null);
    await signOutSession();
  }, []);

  const filteredPapers = useMemo(
    () => filterPapersBySubject(papers, subjectFilter),
    [papers, subjectFilter]
  );

  const selectedPaper = useMemo(() => {
    if (!selectedPaperId) return null;
    if (selectedPaperDetail && selectedPaperDetail.id === selectedPaperId) {
      return selectedPaperDetail;
    }
    return papers.find((p) => p.id === selectedPaperId) ?? null;
  }, [selectedPaperId, selectedPaperDetail, papers]);

  if (!authReady || (session && !profileReady)) {
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center">
        <Loader2
          className="w-5 h-5 animate-spin text-[var(--color-fg)]"
          aria-label="Loading session"
        />
      </div>
    );
  }

  if (!session) {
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
    const suggestedFirstName = session.displayName ? session.displayName.split(' ')[0] : '';
    return (
      <NameOnboarding
        initialName={suggestedFirstName}
        onComplete={handleCompleteOnboarding}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-fg)] flex flex-col">
      <Header
        activeView={activeView}
        onSelectView={handleSelectView}
        userName={userName}
        userEmail={session.email}
        isDark={isDark}
        onSetTheme={handleSetTheme}
        onSignOut={handleSignOut}
      />

      {apiError &&
        !(activeView === 'dashboard' && !loadingPapers && papers.length === 0 && papersError) && (
        <div role="alert" className="max-w-[1040px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="rounded-[10px] px-4 py-3 text-[13px] text-[var(--color-red-ink)] bg-[var(--color-red-soft)] flex flex-wrap items-center justify-between gap-3">
            <span>{apiError}</span>
            <button
              type="button"
              onClick={handleRetrySync}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--color-surface)] border border-[var(--color-line)] px-3 h-[34px] text-[12.5px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" strokeWidth={1.7} />
              Retry
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'upload' ? (
          <UploadPage onSubmitPaper={handleUploadAndGrade} />
        ) : activeView === 'material' ? (
          <MaterialPage
            papers={papers}
            weakChapters={stats?.weakChapters ?? []}
            initialChapterKey={materialFocusChapter}
            onConsumedInitialChapter={() => setMaterialFocusChapter(null)}
          />
        ) : (
          <DashboardPage
            userName={userName}
            papers={filteredPapers}
            totalPapersCount={papers.length}
            stats={stats}
            subjectFilter={subjectFilter}
            onChangeSubjectFilter={setSubjectFilter}
            loadingPapers={loadingPapers}
            loadingStats={loadingStats}
            loadError={papersError}
            onRetry={handleRetrySync}
            onSelectPaper={(paper) => setSelectedPaperId(paper.id)}
            onNavigateUpload={() => handleSelectView('upload')}
            onNavigateMaterial={() => handleSelectView('material')}
            onOpenMaterialChapter={handleOpenMaterialChapter}
          />
        )}
      </main>

      <PaperDetailDrawer
        paper={selectedPaper}
        loadingDetail={loadingPaperDetail}
        detailError={paperDetailError}
        onClose={() => setSelectedPaperId(null)}
        onRenameTitle={handleRenamePaperTitle}
        onDelete={handleDeletePaper}
        onUploadAgain={() => {
          setSelectedPaperId(null);
          handleSelectView('upload');
        }}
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
