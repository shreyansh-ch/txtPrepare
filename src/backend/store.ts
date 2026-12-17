import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

const USERS_COLLECTION = 'users';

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
