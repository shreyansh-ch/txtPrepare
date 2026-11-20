import {
  collection,
  deleteDoc,
  doc,
  getDoc,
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
import type { MarkedPaper, TacticalPrescription } from '../types/exam';
import { sanitizeMarkedPaperPayload, sanitizePrescriptionPayload } from '../utils/readiness';

const USERS_COLLECTION = 'users';
const PAPERS_COLLECTION = 'marked_papers';
const PRESCRIPTIONS_COLLECTION = 'prescriptions';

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
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export function subscribeUserPapers(
  userId: string,
  onData: (papers: MarkedPaper[]) => void,
  onError: (err: Error) => void
): () => void {
  const papersRef = collection(db, PAPERS_COLLECTION);
  const q = query(
    papersRef,
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: MarkedPaper[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(data.userId || userId),
          title: String(data.title || 'Untitled Paper'),
          subject: data.subject,
          paperType: String(data.paperType || 'Standard Prelim'),
          difficultyWeight: Number(data.difficultyWeight) || 1.0,
          questionsCorrect: Number(data.questionsCorrect) || 0,
          questionsWrong: Number(data.questionsWrong) || 0,
          marksAwarded: Number(data.marksAwarded) || 0,
          maxMarks: Number(data.maxMarks) || 100,
          percentage: Number(data.percentage) || 0,
          weakChapters: Array.isArray(data.weakChapters) ? data.weakChapters : [],
          strictFeedback: String(data.strictFeedback || ''),
          questionBreakdown: Array.isArray(data.questionBreakdown) ? data.questionBreakdown : [],
          contextNotes: String(data.contextNotes || ''),
          createdAt: toIsoString(data.createdAt),
        };
      });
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

export async function saveMarkedPaper(
  userId: string,
  input: Partial<MarkedPaper>
): Promise<MarkedPaper> {
  const id = generateSafeId('paper');
  const sanitized = sanitizeMarkedPaperPayload(input, userId);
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

export async function removeMarkedPaper(paperId: string): Promise<void> {
  const path = `${PAPERS_COLLECTION}/${paperId}`;
  try {
    await deleteDoc(doc(db, PAPERS_COLLECTION, paperId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCachedPrescription(
  userId: string
): Promise<TacticalPrescription | null> {
  const path = `${PRESCRIPTIONS_COLLECTION}/${userId}`;
  try {
    const snap = await getDoc(doc(db, PRESCRIPTIONS_COLLECTION, userId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      paperCountSignature: String(data.paperCountSignature || ''),
      headline: String(data.headline || ''),
      nextPaperStrategy: String(data.nextPaperStrategy || ''),
      priorityChapters: Array.isArray(data.priorityChapters) ? data.priorityChapters : [],
      recurringHabits: Array.isArray(data.recurringHabits) ? data.recurringHabits : [],
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCachedPrescription(
  userId: string,
  prescription: Partial<TacticalPrescription>,
  paperCountSignature: string
): Promise<TacticalPrescription> {
  const path = `${PRESCRIPTIONS_COLLECTION}/${userId}`;
  const sanitized = sanitizePrescriptionPayload(prescription, paperCountSignature);
  try {
    await setDoc(doc(db, PRESCRIPTIONS_COLLECTION, userId), {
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
