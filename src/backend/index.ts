import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleAuthProvider } from './firebase';
import {
  buildLongitudinalMemory,
  buildPaperSignature,
  calculateReadinessMetrics,
  filterPapersBySubject,
  inferPaperMetadata,
  normalizeMathSubject,
  sanitizeGradedPaperPayload,
  sanitizeOverallFeedbackPayload,
} from './analytics';
import {
  getFocusChapterNames,
  getSubjectCode,
  getSubjectShortLabel,
  matchCanonicalChapter,
  SEC_SYLLABUS,
} from './syllabus';
import {
  deleteGradedPaper,
  fetchCachedOverallFeedback,
  fetchUserProfile,
  getLocalCachedName,
  saveCachedOverallFeedback,
  saveGradedPaper,
  saveUserProfile,
  setLocalCachedName,
  subscribeGradedPapers,
} from './store';
import { SEED_OVERALL_FEEDBACK, SEED_PAPERS } from './seedData';
import type {
  AuthUserSession,
  DashboardAnalytics,
  GradedPaper,
  MathSubject,
  OverallFeedback,
  SubjectFilter,
} from './types';

export * from './types';
export type { SubjectCode, SyllabusChapter, SyllabusSubjectGroup } from './syllabus';
export {
  buildLongitudinalMemory,
  buildPaperSignature,
  calculateReadinessMetrics,
  filterPapersBySubject,
  getFocusChapterNames,
  getSubjectCode,
  getSubjectShortLabel,
  inferPaperMetadata,
  matchCanonicalChapter,
  normalizeMathSubject,
  SEC_SYLLABUS,
  SEED_OVERALL_FEEDBACK,
  SEED_PAPERS,
};

// --- Authentication & Profile Facade ---

export function subscribeAuthSession(
  onChange: (session: AuthUserSession | null) => void
): () => void {
  return onAuthStateChanged(auth, (firebaseUser) => {
    if (!firebaseUser) {
      onChange(null);
      return;
    }
    onChange({
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      displayName: firebaseUser.displayName,
      emailVerified: firebaseUser.emailVerified,
    });
  });
}

export async function signInWithGoogleAccount(): Promise<void> {
  try {
    await signInWithPopup(auth, googleAuthProvider);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-closed-by-user') {
      throw new Error('Sign-in popup was closed before completing.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'Browser blocked the sign-in popup. Please allow popups for this site and try again.'
      );
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      throw new Error(
        `Google sign-in is blocked because "${host}" is not in Firebase Authentication → Settings → Authorized domains. Add it in Firebase Console and try again.`
      );
    }
    throw new Error(err instanceof Error ? err.message : 'Unable to sign in with Google.');
  }
}

export async function signInWithEmailAccount(email: string, password: string): Promise<void> {
  try {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Email/Password sign-in is not yet enabled in this Firebase project. Use "Continue with Google" above.'
      );
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      throw new Error('Invalid email or password. Please verify your credentials.');
    }
    throw new Error(err instanceof Error ? err.message : 'Authentication failed.');
  }
}

export async function signUpWithEmailAccount(
  email: string,
  password: string
): Promise<{ verificationSent: boolean }> {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    try {
      await sendEmailVerification(cred.user);
      return { verificationSent: true };
    } catch {
      return { verificationSent: false };
    }
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Email/Password sign-in is not yet enabled in this Firebase project. Use "Continue with Google" above.'
      );
    }
    if (code === 'auth/email-already-in-use') {
      throw new Error('An account with this email already exists. Switch to Sign in.');
    }
    throw new Error(err instanceof Error ? err.message : 'Account creation failed.');
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const cleaned = email.trim();
  if (!cleaned) {
    throw new Error('Enter your email address first so we can send a reset link.');
  }
  try {
    await sendPasswordResetEmail(auth, cleaned);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/invalid-email') {
      throw new Error('Please enter a valid email address.');
    }
    throw new Error(err instanceof Error ? err.message : 'Unable to send password reset email.');
  }
}

export async function resendVerificationEmail(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in first to resend a verification email.');
  }
  if (currentUser.emailVerified) {
    return;
  }
  try {
    await sendEmailVerification(currentUser);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/too-many-requests') {
      throw new Error(
        'A verification email was recently sent. Please check your inbox and spam folder, or wait a minute before trying again.'
      );
    }
    throw new Error(
      err instanceof Error ? err.message : 'Unable to send verification email right now.'
    );
  }
}

export async function refreshAuthSession(): Promise<AuthUserSession | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  await currentUser.reload();
  // Force ID token refresh so Firestore security rules immediately see email_verified == true
  await currentUser.getIdToken(true);
  const refreshed = auth.currentUser;
  if (!refreshed) return null;
  return {
    uid: refreshed.uid,
    email: refreshed.email,
    displayName: refreshed.displayName,
    emailVerified: refreshed.emailVerified,
  };
}

export async function signOutSession(): Promise<void> {
  await signOut(auth);
}

export async function loadUserDisplayName(userId: string): Promise<string | null> {
  try {
    const profile = await fetchUserProfile(userId);
    if (profile?.displayName) {
      setLocalCachedName(userId, profile.displayName);
      return profile.displayName;
    }
  } catch {
    // Fall back to local cache if unverified or offline
  }
  return getLocalCachedName(userId);
}

export async function saveUserDisplayName(
  userId: string,
  rawName: string,
  emailVerified: boolean
): Promise<string> {
  const cleaned = rawName.trim().slice(0, 60);
  if (!cleaned) {
    throw new Error('Please enter your name so we can personalize your dashboard.');
  }
  setLocalCachedName(userId, cleaned);
  if (auth.currentUser) {
    try {
      await updateProfile(auth.currentUser, { displayName: cleaned });
    } catch {
      // Non-blocking Auth displayName update
    }
  }
  if (emailVerified) {
    await saveUserProfile(userId, cleaned);
  }
  return cleaned;
}

// --- Core Exam Grader & Analytics Backend API ---

export function subscribeUserGradedPapers(
  userId: string,
  onData: (papers: GradedPaper[]) => void,
  onError: (err: Error) => void
): () => void {
  return subscribeGradedPapers(userId, onData, onError);
}

export async function uploadAndGradePaper(params: {
  file: File;
  subject: MathSubject;
  contextNotes?: string;
  userId?: string;
  emailVerified?: boolean;
  existingPapers: GradedPaper[];
  previewMode?: boolean;
  signal?: AbortSignal;
}): Promise<GradedPaper> {
  const {
    file,
    subject,
    contextNotes = '',
    userId,
    emailVerified,
    existingPapers,
    previewMode,
    signal,
  } = params;

  const safeSubject = normalizeMathSubject(subject);
  const longitudinalMemory = buildLongitudinalMemory(existingPapers, safeSubject);

  const formData = new FormData();
  formData.append('paper', file);
  formData.append('subject', safeSubject);
  formData.append('contextNotes', contextNotes.trim());
  formData.append('longitudinalMemory', JSON.stringify(longitudinalMemory));

  const response = await fetch('/api/grade', {
    method: 'POST',
    body: formData,
    signal,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (typeof data.error === 'string' && data.error.trim()) {
      throw new Error(data.error);
    }
    if (response.status === 404) {
      throw new Error(
        'The grading server (/api/grade) is not reachable on this URL. Reload the app or make sure the Node backend server is running.'
      );
    }
    throw new Error(`Grading failed with status ${response.status}.`);
  }

  if (previewMode) {
    const sanitized = sanitizeGradedPaperPayload(
      { ...data, subject: safeSubject, fileName: file.name, contextNotes: contextNotes.trim() },
      'preview_student'
    );
    return {
      id: `preview_${Date.now()}`,
      ...sanitized,
      createdAt: new Date().toISOString(),
    };
  }

  if (!userId) {
    throw new Error('You must be signed in to save graded papers.');
  }

  let isVerified = Boolean(emailVerified);
  if (!isVerified && auth.currentUser) {
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      isVerified = Boolean(auth.currentUser.emailVerified);
    } catch {
      // Fall through to verification error message
    }
  }
  if (!isVerified) {
    throw new Error(
      'Please verify your email address (or sign in with Google) before saving marked papers.'
    );
  }

  return saveGradedPaper(userId, {
    ...data,
    subject: safeSubject,
    fileName: file.name,
    contextNotes: contextNotes.trim(),
  });
}

export function getDashboardAnalytics(
  allPapers: GradedPaper[],
  filter: SubjectFilter,
  overallFeedback: OverallFeedback | null = null
): DashboardAnalytics {
  const papers = filterPapersBySubject(allPapers, filter);
  const metrics = calculateReadinessMetrics(allPapers, filter);
  const memorySummary = buildLongitudinalMemory(allPapers, filter);

  return {
    filter,
    metrics,
    papers,
    memorySummary,
    overallFeedback,
  };
}

export async function synthesizeAllAroundFeedback(params: {
  papers: GradedPaper[];
  filter: SubjectFilter;
  userId?: string;
  emailVerified?: boolean;
  previewMode?: boolean;
  forceRefresh?: boolean;
}): Promise<OverallFeedback | null> {
  const { papers, filter, userId, emailVerified, previewMode, forceRefresh } = params;
  const scopedPapers = filterPapersBySubject(papers, filter);
  if (scopedPapers.length === 0) {
    return null;
  }

  const signature = buildPaperSignature(papers, filter);

  if (previewMode && !forceRefresh) {
    const seeded = SEED_OVERALL_FEEDBACK[filter];
    if (seeded && seeded.paperCountSignature === signature) {
      return seeded;
    }
  }

  if (!forceRefresh && !previewMode && userId) {
    try {
      const cached = await fetchCachedOverallFeedback(userId, filter);
      if (cached && cached.paperCountSignature === signature && cached.headline) {
        return cached;
      }
    } catch {
      // Fall through to live Gemini synthesis
    }
  }

  const metrics = calculateReadinessMetrics(papers, filter);
  const memorySummary = buildLongitudinalMemory(papers, filter);

  const response = await fetch('/api/overall-feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filter,
      papers: scopedPapers,
      metrics,
      memorySummary,
    }),
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : {};
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(
        'The study insights API (/api/overall-feedback) is unavailable in this environment. Please ensure the full-stack server is running and try again.'
      );
    }
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Unable to refresh study recommendations right now (status ${response.status}).`
    );
  }

  const sanitized = sanitizeOverallFeedbackPayload(data, filter, signature);
  const result: OverallFeedback = {
    ...sanitized,
    updatedAt: new Date().toISOString(),
  };

  if (!previewMode && userId && emailVerified && data.synthesizedBy !== 'analytics') {
    try {
      await saveCachedOverallFeedback(userId, filter, result, signature);
    } catch {
      // Non-blocking cache persistence failure
    }
  }

  return result;
}

export function getPaperDetails(papers: GradedPaper[], id: string): GradedPaper | null {
  return papers.find((p) => p.id === id) ?? null;
}

export async function deleteLoggedPaper(paperId: string, previewMode?: boolean): Promise<void> {
  if (previewMode) return;
  await deleteGradedPaper(paperId);
}
