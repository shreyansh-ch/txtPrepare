import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { EASE_OUT, SmoothCollapse, VIEW_TRANSITION } from './components/motionPresets';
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
import { ContactModal, SUPPORT_EMAIL } from './components/ContactModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type ThemePreference, type WorkspaceView } from './components/Header';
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

  const [themePreference, setThemePreference] = useState<ThemePreference>(() => {
    if (typeof window === 'undefined') return 'system';
    try {
      const forced = new URLSearchParams(window.location.search).get('theme');
      if (forced === 'dark' || forced === 'light') return forced;
      const stored = localStorage.getItem('txtmaths_theme');
      if (stored === 'dark' || stored === 'light' || stored === 'system') return stored;
    } catch {
      // ignore storage errors
    }
    return 'system';
  });

  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const isDark = themePreference === 'system' ? systemIsDark : themePreference === 'dark';

  const [contactOpen, setContactOpen] = useState<boolean>(false);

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

  // Listen to OS / browser theme changes so 'system' stays live-synced
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemIsDark(media.matches);
    const onChange = (event: MediaQueryListEvent) => {
      setSystemIsDark(event.matches);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  // Apply resolved light/dark class and theme-color meta tag
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0F1622' : '#F1F5F8');
    }
  }, [isDark]);

  const handleSetThemePreference = useCallback((pref: ThemePreference) => {
    setThemePreference(pref);
    try {
      if (pref === 'system') {
        localStorage.removeItem('txtmaths_theme');
      } else {
        localStorage.setItem('txtmaths_theme', pref);
      }
    } catch {
      // ignore storage errors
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
    return (
      <AnimatePresence mode="wait">
        {unauthView === 'auth' ? (
          <motion.div
            key="unauth-auth"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
          >
            <AuthGate
              initialMode={authInitialMode}
              onBack={() => {
                setUnauthView('landing');
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="unauth-landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            <LandingPage
              onGetStarted={(mode) => {
                setAuthInitialMode(mode);
                setUnauthView('auth');
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  if (!userName) {
    const suggestedFirstName = session.displayName ? session.displayName.split(' ')[0] : '';
    return (
      <motion.div
        key="onboarding"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: EASE_OUT }}
      >
        <NameOnboarding
          initialName={suggestedFirstName}
          onComplete={handleCompleteOnboarding}
          onSignOut={handleSignOut}
        />
      </motion.div>
    );
  }

  const showTopApiError = Boolean(
    apiError &&
      !(activeView === 'dashboard' && !loadingPapers && papers.length === 0 && papersError)
  );

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-fg)] flex flex-col">
      <Header
        activeView={activeView}
        onSelectView={handleSelectView}
        userName={userName}
        userEmail={session.email}
        themePreference={themePreference}
        isDark={isDark}
        onSetThemePreference={handleSetThemePreference}
        onOpenContact={() => setContactOpen(true)}
        onSignOut={handleSignOut}
      />

      <SmoothCollapse open={showTopApiError}>
        <div role="alert" className="max-w-[1040px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="rounded-[10px] px-4 py-3 text-[13px] text-[var(--color-red-ink)] bg-[var(--color-red-soft)] flex flex-wrap items-center justify-between gap-3">
            <span>{apiError}</span>
            <button
              type="button"
              onClick={handleRetrySync}
              className="tm-press inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--color-surface)] border border-[var(--color-line)] px-3 h-[34px] text-[12.5px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" strokeWidth={1.7} />
              Retry
            </button>
          </div>
        </div>
      </SmoothCollapse>

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activeView === 'upload' ? (
            <motion.div key="view-upload" {...VIEW_TRANSITION}>
              <UploadPage onSubmitPaper={handleUploadAndGrade} />
            </motion.div>
          ) : activeView === 'material' ? (
            <motion.div key="view-material" {...VIEW_TRANSITION}>
              <MaterialPage
                papers={papers}
                weakChapters={stats?.weakChapters ?? []}
                initialChapterKey={materialFocusChapter}
                onConsumedInitialChapter={() => setMaterialFocusChapter(null)}
              />
            </motion.div>
          ) : (
            <motion.div key="view-dashboard" {...VIEW_TRANSITION}>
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
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="w-full border-t border-[var(--color-line)]/50 mt-auto">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[var(--color-muted)]">
          <span>Faced a bug or issue on txtMaths?</span>
          <button
            type="button"
            onClick={() => setContactOpen(true)}
            className="font-medium text-[var(--color-fg)] hover:underline underline-offset-[3px] transition-colors cursor-pointer"
          >
            Contact {SUPPORT_EMAIL}
          </button>
        </div>
      </footer>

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

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <WorkspaceShell />
        <OfflineIndicator />
      </ErrorBoundary>
    </MotionConfig>
  );
}
