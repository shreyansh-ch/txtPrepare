import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, updateProfile, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { DashboardTab } from './components/DashboardTab';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
import { MaterialTab } from './components/MaterialTab';
import { NameOnboarding } from './components/NameOnboarding';
import { PaperDrawer } from './components/PaperDrawer';
import { UploadTab } from './components/UploadTab';
import { SEED_PAPERS, SEED_PRESCRIPTION } from './data/seedPapers';
import { auth } from './lib/firebase';
import {
  fetchCachedPrescription,
  fetchUserProfile,
  removeMarkedPaper,
  saveCachedPrescription,
  saveMarkedPaper,
  saveUserProfile,
  subscribeUserPapers,
} from './lib/papersStore';
import type { ActiveTab, MarkedPaper, TacticalPrescription } from './types/exam';
import {
  buildPaperSignature,
  calculateReadinessMetrics,
  sanitizeMarkedPaperPayload,
  sanitizePrescriptionPayload,
} from './utils/readiness';

function getTabFromPathname(pathname: string): ActiveTab {
  if (pathname.startsWith('/upload')) return 'upload';
  if (pathname.startsWith('/material')) return 'material';
  return 'dashboard';
}

function getPathnameFromTab(tab: ActiveTab): string {
  if (tab === 'upload') return '/upload';
  if (tab === 'material') return '/material';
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

function getLocalCachedName(uid: string): string | null {
  try {
    const val = localStorage.getItem(`txtprepare_name_${uid}`);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

function setLocalCachedName(uid: string, name: string): void {
  try {
    localStorage.setItem(`txtprepare_name_${uid}`, name.trim());
  } catch {
    // ignore storage errors
  }
}

function WorkspaceApp() {
  const [previewMode, setPreviewMode] = useState<boolean>(() => isAutostartPreview());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(() => isAutostartPreview());

  // Unauthenticated view routing: Landing Page first -> Auth screen on CTA click
  const [unauthView, setUnauthView] = useState<'landing' | 'auth'>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'signup' | 'signin'>('signup');

  // Post-signup name onboarding state
  const [profileReady, setProfileReady] = useState<boolean>(() => isAutostartPreview());
  const [userName, setUserName] = useState<string | null>(() =>
    isAutostartPreview() ? (isOnboardingPreview() ? null : 'Mei Ling') : null
  );

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    typeof window !== 'undefined' ? getTabFromPathname(window.location.pathname) : 'dashboard'
  );

  const [papers, setPapers] = useState<MarkedPaper[]>(() =>
    isAutostartPreview() ? SEED_PAPERS : []
  );
  const [loadingPapers, setLoadingPapers] = useState<boolean>(() => !isAutostartPreview());
  const [selectedPaper, setSelectedPaper] = useState<MarkedPaper | null>(null);

  const [prescription, setPrescription] = useState<TacticalPrescription | null>(() =>
    isAutostartPreview() ? SEED_PRESCRIPTION : null
  );
  const [loadingPrescription, setLoadingPrescription] = useState<boolean>(false);
  const [prescriptionError, setPrescriptionError] = useState<string | null>(null);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const lastSynthesizedSigRef = useRef<string>(
    isAutostartPreview() ? SEED_PRESCRIPTION.paperCountSignature : ''
  );

  // Sync URL navigation cleanly
  useEffect(() => {
    const handlePopState = () => {
      setActiveTab(getTabFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleSelectTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    const nextPath = getPathnameFromTab(tab);
    const search = window.location.search;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', `${nextPath}${search}`);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Theme toggle
  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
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
      return next;
    });
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    if (previewMode) {
      setAuthReady(true);
      setProfileReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setUserName(null);
        setProfileReady(true);
      }
    });
    return () => unsubscribe();
  }, [previewMode]);

  // Load saved displayName profile for authenticated user (to decide if NameOnboarding is needed)
  useEffect(() => {
    if (previewMode) return;
    if (!authReady || !user) return;

    let cancelled = false;
    setProfileReady(false);

    (async () => {
      try {
        const profile = await fetchUserProfile(user.uid);
        if (cancelled) return;
        if (profile?.displayName) {
          setUserName(profile.displayName);
          setLocalCachedName(user.uid, profile.displayName);
        } else {
          const cached = getLocalCachedName(user.uid);
          setUserName(cached);
        }
      } catch {
        if (!cancelled) {
          const cached = getLocalCachedName(user.uid);
          setUserName(cached);
        }
      } finally {
        if (!cancelled) {
          setProfileReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, previewMode]);

  // Firestore real-time subscription to user's marked_papers
  useEffect(() => {
    if (previewMode) return;
    if (!authReady || !user) {
      setPapers([]);
      setPrescription(null);
      setLoadingPapers(false);
      return;
    }

    setLoadingPapers(true);
    setFirestoreError(null);

    const unsubscribe = subscribeUserPapers(
      user.uid,
      (docs) => {
        setPapers(docs);
        setLoadingPapers(false);
      },
      (err) => {
        setFirestoreError(err.message);
        setLoadingPapers(false);
      }
    );

    return () => unsubscribe();
  }, [authReady, user, previewMode]);

  const metrics = useMemo(() => calculateReadinessMetrics(papers), [papers]);
  const paperSignature = useMemo(() => buildPaperSignature(papers), [papers]);

  const synthesizePrescription = useCallback(
    async (forceRefresh = false) => {
      if (papers.length === 0) {
        setPrescription(null);
        setPrescriptionError(null);
        return;
      }

      if (!forceRefresh && lastSynthesizedSigRef.current === paperSignature && prescription) {
        return;
      }

      setLoadingPrescription(true);
      setPrescriptionError(null);

      try {
        if (!forceRefresh && !previewMode && user) {
          try {
            const cached = await fetchCachedPrescription(user.uid);
            if (cached && cached.paperCountSignature === paperSignature && cached.headline) {
              setPrescription(cached);
              lastSynthesizedSigRef.current = paperSignature;
              setLoadingPrescription(false);
              return;
            }
          } catch {
            // Fall through to live synthesis if cache lookup fails
          }
        }

        const res = await fetch('/api/prescription', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            papers,
            readinessPercentage: metrics.readinessPercentage,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            typeof data.error === 'string'
              ? data.error
              : `Prescription synthesis failed (${res.status})`
          );
        }

        const sanitized = sanitizePrescriptionPayload(data, paperSignature);
        const nextPrescription: TacticalPrescription = {
          ...sanitized,
          updatedAt: new Date().toISOString(),
        };

        setPrescription(nextPrescription);
        lastSynthesizedSigRef.current = paperSignature;

        if (!previewMode && user && user.emailVerified) {
          try {
            await saveCachedPrescription(user.uid, nextPrescription, paperSignature);
          } catch {
            // Non-blocking cache persistence failure
          }
        }
      } catch (err: unknown) {
        setPrescriptionError(
          err instanceof Error ? err.message : 'Unable to generate tactical prescription.'
        );
      } finally {
        setLoadingPrescription(false);
      }
    },
    [papers, paperSignature, metrics.readinessPercentage, previewMode, user, prescription]
  );

  // Auto-synthesize prescription when logged papers change
  useEffect(() => {
    if (loadingPapers) return;
    if (papers.length === 0) {
      setPrescription(null);
      lastSynthesizedSigRef.current = '';
      return;
    }
    if (lastSynthesizedSigRef.current !== paperSignature) {
      void synthesizePrescription(false);
    }
  }, [loadingPapers, papers.length, paperSignature, synthesizePrescription]);

  const handleCompleteOnboarding = useCallback(
    async (chosenName: string) => {
      const cleaned = chosenName.trim().slice(0, 60);
      if (previewMode) {
        setUserName(cleaned);
        return;
      }
      if (!user) return;

      setLocalCachedName(user.uid, cleaned);
      try {
        await updateProfile(user, { displayName: cleaned });
      } catch {
        // Non-blocking Auth profile update
      }
      if (user.emailVerified) {
        await saveUserProfile(user.uid, cleaned);
      }
      setUserName(cleaned);
    },
    [previewMode, user]
  );

  const handlePaperGraded = useCallback(
    async (gradedPayload: Partial<MarkedPaper>) => {
      if (previewMode) {
        const sanitized = sanitizeMarkedPaperPayload(gradedPayload, 'preview_student');
        const newRecord: MarkedPaper = {
          id: `preview_${Date.now()}`,
          ...sanitized,
          createdAt: new Date().toISOString(),
        };
        setPapers((prev) => [newRecord, ...prev]);
        handleSelectTab('dashboard');
        return;
      }

      if (!user) {
        throw new Error('You must be signed in to save graded papers.');
      }
      if (!user.emailVerified) {
        throw new Error(
          'Please verify your email address (or sign in with Google) before saving marked papers.'
        );
      }

      await saveMarkedPaper(user.uid, gradedPayload);
      handleSelectTab('dashboard');
    },
    [previewMode, user, handleSelectTab]
  );

  const handleDeletePaper = useCallback(
    async (paperId: string) => {
      if (previewMode) {
        setPapers((prev) => prev.filter((p) => p.id !== paperId));
        return;
      }
      await removeMarkedPaper(paperId);
    },
    [previewMode]
  );

  const handleSignOut = useCallback(async () => {
    if (previewMode) {
      setPreviewMode(false);
      setPapers([]);
      setPrescription(null);
      setUserName(null);
      setUnauthView('landing');
      const url = new URL(window.location.href);
      url.searchParams.delete('autostart');
      url.searchParams.delete('onboard');
      window.history.replaceState({}, '', url.pathname);
      return;
    }
    setUnauthView('landing');
    await signOut(auth);
  }, [previewMode]);

  if (!authReady || ((previewMode || user) && !profileReady)) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#060D1A] flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-[#0B1F3A] dark:text-[#FACC15]" aria-label="Loading session" />
      </div>
    );
  }

  // Unauthenticated Flow: Dedicated Landing Screen -> Account Creation / Sign In Screen
  if (!previewMode && !user) {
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

  // Post-Account Creation Name Onboarding Gate
  if (!userName) {
    const suggestedFirstName = user?.displayName ? user.displayName.split(' ')[0] : '';
    return (
      <NameOnboarding
        initialName={suggestedFirstName}
        email={user?.email}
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
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onSignOut={handleSignOut}
      />

      {firestoreError && (
        <div role="alert" className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="px-4 py-3 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60">
            Unable to sync papers with Firestore. Please verify your network connection and permissions.
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'dashboard' && (
          <DashboardTab
            userName={userName}
            papers={papers}
            loadingPapers={loadingPapers}
            metrics={metrics}
            prescription={prescription}
            loadingPrescription={loadingPrescription}
            prescriptionError={prescriptionError}
            onRefreshPrescription={() => void synthesizePrescription(true)}
            onSelectPaper={(paper) => setSelectedPaper(paper)}
            onNavigateUpload={() => handleSelectTab('upload')}
          />
        )}

        {activeTab === 'upload' && <UploadTab onPaperGraded={handlePaperGraded} />}

        {activeTab === 'material' && <MaterialTab papers={papers} />}
      </main>

      <PaperDrawer
        paper={selectedPaper}
        onClose={() => setSelectedPaper(null)}
        onDelete={handleDeletePaper}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
