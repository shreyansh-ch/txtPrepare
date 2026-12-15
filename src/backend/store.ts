import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { GradedPaper, OverallFeedback, SubjectFilter } from './types';
import {
  isSupportedMathSubject,
  normalizeMathSubject,
  normalizeMistakeType,
  sanitizeGradedPaperPayload,
  sanitizeOverallFeedbackPayload,
} from './analytics';

const USERS_COLLECTION = 'users';
const PAPERS_COLLECTION = 'marked_papers';
const OVERALL_FEEDBACK_COLLECTION = 'overall_feedback';

function generateSafeId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}_${random}`.slice(0, 64);
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function feedbackDocId(userId: string, filter: SubjectFilter): string {
  const suffix =
    filter === 'E Maths' ? 'emaths' : filter === 'A Maths' ? 'amaths' : 'combined';
  return `${userId}_${suffix}`;
}

export function getLocalCachedName(uid: string): string | null {
  try {
    const val = localStorage.getItem(`txtprepare_name_${uid}`);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function setLocalCachedName(uid: string, name: string): void {
  try {
    localStorage.setItem(`txtprepare_name_${uid}`, name.trim());
  } catch {
    // ignore storage errors
  }
}

export async function fetchUserProfile(
  userId: string
): Promise<{ displayName: string } | null> {
  const path = `${USERS_COLLECTION}/${userId}`;
  try {
    const snap = await getDoc(doc(db, USERS_COLLECTION, userId));
    if (!snap.exists()) return null;
    const data = snap.data();
    const displayName = String(data.displayName || '').trim();
    return displayName ? { displayName } : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  userId: string,
  rawName: string
): Promise<{ displayName: string }> {
  const displayName = rawName.trim().slice(0, 60);
  if (!displayName) {
    throw new Error('Please enter your name to continue.');
  }
  const path = `${USERS_COLLECTION}/${userId}`;
  const ref = doc(db, USERS_COLLECTION, userId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { displayName };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function mapFirestorePaper(
  docId: string,
  data: Record<string, unknown>,
  fallbackUserId: string
): GradedPaper | null {
  if (!isSupportedMathSubject(data.subject)) {
    return null;
  }

  const rawBreakdown = Array.isArray(data.questionBreakdown)
    ? (data.questionBreakdown as Record<string, unknown>[])
    : [];

  const questionBreakdown = rawBreakdown.map((item, idx) => {
    const isCorrect = Boolean(item.isCorrect);
    return {
      qNumber: String(item.qNumber || `Q${idx + 1}`),
      topic: String(item.topic || 'General Mathematics'),
      marksAwarded: Number(item.marksAwarded) || 0,
      maxMarks: Math.max(1, Number(item.maxMarks) || 1),
      isCorrect,
      mistakeType: isCorrect ? ('None' as const) : normalizeMistakeType(item.mistakeType, false),
      handwritingObservation: String(item.handwritingObservation || ''),
      whyItHappened: String(item.whyItHappened || item.diagnosis || ''),
      targetedCorrection: String(item.targetedCorrection || ''),
    };
  });

  const questionsCorrect = Number(data.questionsCorrect) || 0;
  const questionsWrong = Number(data.questionsWrong) || 0;
  const totalQuestionsAttempted =
    Number(data.totalQuestionsAttempted) ||
    Math.max(questionsCorrect + questionsWrong, questionBreakdown.length);

  const mistakeSummary = Array.isArray(data.mistakeSummary)
    ? (data.mistakeSummary as Record<string, unknown>[]).map((m) => ({
        chapter: String(m.chapter || 'General Mathematics'),
        mistakeType: normalizeMistakeType(m.mistakeType, false),
        count: Math.max(1, Number(m.count) || 1),
        explanation: String(m.explanation || ''),
      }))
    : [];

  return {
    id: docId,
    userId: String(data.userId || fallbackUserId),
    title: String(data.title || 'Graded Mathematics Paper'),
    subject: normalizeMathSubject(data.subject),
    fileName: String(data.fileName || 'exam-paper.pdf'),
    totalQuestionsAttempted,
    questionsCorrect,
    questionsWrong,
    marksAwarded: Number(data.marksAwarded) || 0,
    maxMarks: Math.max(1, Number(data.maxMarks) || 100),
    percentage: Number(data.percentage) || 0,
    weakChapters: Array.isArray(data.weakChapters)
      ? data.weakChapters.map((w) => String(w)).filter(Boolean)
      : [],
    mistakeSummary,
    longitudinalTrendNote: String(data.longitudinalTrendNote || ''),
    overallPaperFeedback: String(data.overallPaperFeedback || data.strictFeedback || ''),
    questionBreakdown,
    contextNotes: String(data.contextNotes || ''),
    createdAt: toIsoString(data.createdAt),
  };
}

export function subscribeGradedPapers(
  userId: string,
  onData: (papers: GradedPaper[]) => void,
  onError: (err: Error) => void
): () => void {
  const papersRef = collection(db, PAPERS_COLLECTION);
  const q = query(
    papersRef,
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: GradedPaper[] = [];
      for (const docSnap of snapshot.docs) {
        const mapped = mapFirestorePaper(
          docSnap.id,
          docSnap.data() as Record<string, unknown>,
          userId
        );
        if (mapped) {
          items.push(mapped);
        }
      }
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PAPERS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveGradedPaper(
  userId: string,
  input: Partial<GradedPaper>
): Promise<GradedPaper> {
  const id = generateSafeId('paper');
  const sanitized = sanitizeGradedPaperPayload(input, userId);
  const path = `${PAPERS_COLLECTION}/${id}`;

  try {
    await setDoc(doc(db, PAPERS_COLLECTION, id), {
      ...sanitized,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      ...sanitized,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteGradedPaper(paperId: string): Promise<void> {
  const path = `${PAPERS_COLLECTION}/${paperId}`;
  try {
    await deleteDoc(doc(db, PAPERS_COLLECTION, paperId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCachedOverallFeedback(
  userId: string,
  filter: SubjectFilter
): Promise<OverallFeedback | null> {
  const docId = feedbackDocId(userId, filter);
  const path = `${OVERALL_FEEDBACK_COLLECTION}/${docId}`;
  try {
    const snap = await getDoc(doc(db, OVERALL_FEEDBACK_COLLECTION, docId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      filter,
      paperCountSignature: String(data.paperCountSignature || ''),
      headline: String(data.headline || ''),
      allAroundSummary: String(data.allAroundSummary || ''),
      topWeakChapters: Array.isArray(data.topWeakChapters) ? data.topWeakChapters : [],
      longitudinalTrends: Array.isArray(data.longitudinalTrends) ? data.longitudinalTrends : [],
      studyPlan: Array.isArray(data.studyPlan) ? data.studyPlan : [],
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCachedOverallFeedback(
  userId: string,
  filter: SubjectFilter,
  feedback: Partial<OverallFeedback>,
  paperCountSignature: string
): Promise<OverallFeedback> {
  const docId = feedbackDocId(userId, filter);
  const path = `${OVERALL_FEEDBACK_COLLECTION}/${docId}`;
  const sanitized = sanitizeOverallFeedbackPayload(feedback, filter, paperCountSignature);
  try {
    await setDoc(doc(db, OVERALL_FEEDBACK_COLLECTION, docId), {
      userId,
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
    return {
      ...sanitized,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
