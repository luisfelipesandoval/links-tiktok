import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { ClipItem } from './utils/clipParser';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connection check required by Firebase Integration Skill
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

// Blueprint validation constants
const MAX_NUMBER_LEN = 32;
const MAX_TITLE_LEN = 240;
const MAX_DESC_LEN = 4000;
const MAX_HASHTAGS = 20;
const MAX_HASHTAG_LEN = 100;
const MAX_OPTIONS = 10;
const MAX_OPTION_LABEL_LEN = 60;
const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function sanitizeClipDocId(rawId: string, fallbackIndex = 0): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 90);
  if (cleaned && ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `clip-${fallbackIndex}-${Date.now().toString(36)}`;
}

function sanitizeHashtagList(tags: string[] | undefined): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .slice(0, MAX_HASHTAGS)
    .map((t) => String(t).trim().slice(0, MAX_HASHTAG_LEN))
    .filter(Boolean);
}

export function buildValidatedClipPayload(clip: ClipItem, ownerId: string) {
  const safeNumber = String(clip.number || '1').trim().slice(0, MAX_NUMBER_LEN) || '1';
  const safeTitle =
    String(clip.title || `Clip ${safeNumber}`).trim().slice(0, MAX_TITLE_LEN) ||
    `Clip ${safeNumber}`;
  const safeDesc =
    String(clip.description || safeTitle).trim().slice(0, MAX_DESC_LEN) || safeTitle;
  const safeTags = sanitizeHashtagList(clip.hashtags);

  const safeOptions =
    Array.isArray(clip.options) && clip.options.length > 0
      ? clip.options.slice(0, MAX_OPTIONS).map((opt, idx) => ({
          label:
            String(opt.label || `Opción ${idx + 1}`)
              .trim()
              .slice(0, MAX_OPTION_LABEL_LEN) || `Opción ${idx + 1}`,
          description:
            String(opt.description || safeDesc).trim().slice(0, MAX_DESC_LEN) ||
            safeDesc,
          hashtags: sanitizeHashtagList(opt.hashtags),
        }))
      : [
          {
            label: 'Opción 1',
            description: safeDesc,
            hashtags: safeTags,
          },
        ];

  const safeCopiedCount = Math.max(
    0,
    Math.min(1000000, Math.floor(Number(clip.copiedCount ?? 0) || 0))
  );

  return {
    ownerId,
    number: safeNumber,
    title: safeTitle,
    description: safeOptions[0].description,
    hashtags: safeOptions[0].hashtags,
    options: safeOptions,
    copiedCount: safeCopiedCount,
  };
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}

export async function syncClipsBatchToCloud(
  clips: ClipItem[],
  ownerId: string,
  replaceExisting = false
): Promise<void> {
  const path = 'clips';
  try {
    const batch = writeBatch(db);

    if (replaceExisting) {
      const existingQuery = query(collection(db, path), where('ownerId', '==', ownerId));
      const snap = await getDocs(existingQuery);
      snap.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
    }

    clips.forEach((clip, idx) => {
      const baseId = sanitizeClipDocId(clip.id || `clip-${clip.number}-${idx}`, idx);
      const docId = `${ownerId.slice(0, 20)}_${baseId}`.slice(0, 120);
      const ref = doc(db, path, docId);
      const payload = buildValidatedClipPayload(clip, ownerId);

      batch.set(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function incrementClipCopiedInCloud(
  clipId: string,
  newCount: number
): Promise<void> {
  const path = `clips/${clipId}`;
  try {
    const safeCount = Math.max(0, Math.min(1000000, Math.floor(newCount)));
    await updateDoc(doc(db, 'clips', clipId), {
      copiedCount: safeCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateClipFieldsInCloud(
  clipId: string,
  updates: {
    title: string;
    description: string;
    hashtags: string[];
    options?: ClipItem['options'];
  }
): Promise<void> {
  const path = `clips/${clipId}`;
  try {
    const safeTitle = updates.title.trim().slice(0, MAX_TITLE_LEN) || 'Clip';
    const safeDesc = updates.description.trim().slice(0, MAX_DESC_LEN) || safeTitle;
    const safeTags = sanitizeHashtagList(updates.hashtags);

    const payload: Record<string, unknown> = {
      title: safeTitle,
      description: safeDesc,
      hashtags: safeTags,
      updatedAt: serverTimestamp(),
    };

    if (Array.isArray(updates.options) && updates.options.length > 0) {
      payload.options = updates.options.slice(0, MAX_OPTIONS).map((opt, idx) => ({
        label:
          String(opt.label || `Opción ${idx + 1}`)
            .trim()
            .slice(0, MAX_OPTION_LABEL_LEN) || `Opción ${idx + 1}`,
        description:
          String(opt.description || safeDesc).trim().slice(0, MAX_DESC_LEN) ||
          safeDesc,
        hashtags: sanitizeHashtagList(opt.hashtags),
      }));
    }

    await updateDoc(doc(db, 'clips', clipId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClipFromCloud(clipId: string): Promise<void> {
  const path = `clips/${clipId}`;
  try {
    await deleteDoc(doc(db, 'clips', clipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllClipsInCloud(ownerId: string): Promise<void> {
  const path = 'clips';
  try {
    const existingQuery = query(collection(db, path), where('ownerId', '==', ownerId));
    const snap = await getDocs(existingQuery);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createSingleClipInCloud(
  clip: ClipItem,
  ownerId: string
): Promise<void> {
  const baseId = sanitizeClipDocId(clip.id || `clip-${clip.number}`);
  const docId = `${ownerId.slice(0, 20)}_${baseId}`.slice(0, 120);
  const path = `clips/${docId}`;
  try {
    const payload = buildValidatedClipPayload(clip, ownerId);
    await setDoc(doc(db, 'clips', docId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
