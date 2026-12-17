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
  calculateAveragePaperPercentage,
  countQuestionsForReview,
  deriveWeakChaptersFromPaper,
  filterPapersBySubject,
  formatMarksFraction,
  getPaperPercentage,
  getReadinessBandLabel,
  inferPaperMetadata,
  normalizeMathSubject,
  paperNeedsChecking,
  questionNeedsChecking,
} from './analytics';
import {
  API_BASE_URL,
  ApiError,
  deletePaperApi,
  fetchPaperByIdApi,
  fetchPapersApi,
  fetchStatsApi,
  gradePaperApi,
  updatePaperTitleApi,
} from './apiClient';
import {
  buildPageNotes,
  classifyUploadFile,
  formatBytesCompact,
  isAcceptedUploadFile,
  MAX_FILE_BYTES,
  MAX_TITLE_LENGTH,
  MAX_TOTAL_BYTES,
  MAX_TOTAL_FILES,
  prepareUploadFiles,
  validateUploadLimits,
} from './uploadHelpers';
import {
  getFocusChapterNames,
  getSubjectCode,
  getSubjectShortLabel,
  matchCanonicalChapter,
  SEC_SYLLABUS,
} from './syllabus';
import {
  fetchUserProfile,
  getLocalCachedName,
  saveUserProfile,
  setLocalCachedName,
} from './store';
import type {
  AuthUserSession,
  GradePaperPayload,
  Paper,
  StatsResponse,
  SubjectFilter,
} from './types';

export * from './types';
export type { SubjectCode, SyllabusChapter, SyllabusSubjectGroup } from './syllabus';
export {
  API_BASE_URL,
  ApiError,
  buildPageNotes,
  calculateAveragePaperPercentage,
  classifyUploadFile,
  countQuestionsForReview,
  deriveWeakChaptersFromPaper,
  filterPapersBySubject,
  formatBytesCompact,
  formatMarksFraction,
  getFocusChapterNames,
  getPaperPercentage,
  getReadinessBandLabel,
  getSubjectCode,
  getSubjectShortLabel,
  inferPaperMetadata,
  isAcceptedUploadFile,
  matchCanonicalChapter,
  MAX_FILE_BYTES,
  MAX_TITLE_LENGTH,
  MAX_TOTAL_BYTES,
  MAX_TOTAL_FILES,
  normalizeMathSubject,
  paperNeedsChecking,
  prepareUploadFiles,
  questionNeedsChecking,
  SEC_SYLLABUS,
  validateUploadLimits,
};

// --- Authentication & Profile Facade (Firebase Auth + Firestore users/{uid}) ---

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

// --- External REST API Facade (https://txtprepare-v2-server.onrender.com) ---

export async function listUserPapers(signal?: AbortSignal): Promise<Paper[]> {
  return fetchPapersApi(signal);
}

export async function loadPaperDetail(paperId: string, signal?: AbortSignal): Promise<Paper> {
  return fetchPaperByIdApi(paperId, signal);
}

export async function uploadAndGradePaper(params: GradePaperPayload): Promise<Paper> {
  return gradePaperApi(params);
}

export async function updateLoggedPaperTitle(
  paperId: string,
  title: string,
  signal?: AbortSignal
): Promise<Paper> {
  return updatePaperTitleApi(paperId, title, { signal });
}

export async function deleteLoggedPaper(paperId: string, signal?: AbortSignal): Promise<void> {
  await deletePaperApi(paperId, signal);
}

export async function loadUserStats(
  filter: SubjectFilter,
  signal?: AbortSignal
): Promise<StatsResponse> {
  return fetchStatsApi(filter, signal);
}
