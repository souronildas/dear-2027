import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import type {
  ConstellationTheme,
  FutureLetterRecord,
  JourneyKey,
  JourneyRecord,
  SecretMessageRecord,
  WishRecord,
} from '../types/index.ts';

const API_BASE = '/api';

async function postJson<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('The request timed out. Please check your connection and try again.');
    }
    throw new Error('Could not reach the server. Please check your internet connection and try again.');
  } finally {
    window.clearTimeout(timeoutId);
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? ((await response.json().catch(() => ({}))) as { error?: string } & T)
    : ({} as { error?: string } & T);

  if (!response.ok) {
    throw new Error(
      payload.error ||
        (response.status === 429
          ? 'Please pause a moment before saving again.'
          : 'Unable to save right now. Please try again.'),
    );
  }
  return payload;
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') return fn();
  }
  return null;
}

function mapWish(id: string, data: DocumentData): WishRecord {
  return {
    id,
    displayName: String(data.displayName || 'Anonymous'),
    message: String(data.message || ''),
    isAnonymous: Boolean(data.isAnonymous),
    isPublic: Boolean(data.isPublic),
    constellation: (data.constellation || 'hope') as ConstellationTheme,
    starX: Number(data.starX ?? 50),
    starY: Number(data.starY ?? 50),
    brightness: Number(data.brightness ?? 0.8),
    authorUid: typeof data.authorUid === 'string' ? data.authorUid : null,
    createdAt: toDate(data.createdAt),
  };
}

// ---------- Wishes (Shared Constellation) ----------

export interface WishPageResult {
  wishes: WishRecord[];
  lastCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchWishCount(): Promise<number> {
  const path = 'wishes';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true));
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchWishesPage(
  pageSize = 60,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null,
): Promise<WishPageResult> {
  const path = 'wishes';
  try {
    const q = cursor
      ? query(
          collection(db, path),
          where('isPublic', '==', true),
          startAfter(cursor),
          limit(pageSize),
        )
      : query(
          collection(db, path),
          where('isPublic', '==', true),
          limit(pageSize),
        );
    const snapshot = await getDocs(q);
    const wishes = snapshot.docs
      .map((d) => mapWish(d.id, d.data()))
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
    return {
      wishes,
      lastCursor: snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null,
      hasMore: snapshot.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitWish(input: {
  displayName: string;
  message: string;
  isAnonymous: boolean;
  constellation: ConstellationTheme;
}): Promise<WishRecord> {
  const prepared = await postJson<{
    id: string;
    data: {
      displayName: string;
      message: string;
      isAnonymous: boolean;
      isPublic: boolean;
      constellation: ConstellationTheme;
      starX: number;
      starY: number;
      brightness: number;
    };
  }>('/wishes/prepare', input);

  const path = `wishes/${prepared.id}`;
  const uid = auth.currentUser?.uid ?? null;
  try {
    await setDoc(doc(db, 'wishes', prepared.id), {
      displayName: prepared.data.displayName,
      message: prepared.data.message,
      isAnonymous: prepared.data.isAnonymous,
      isPublic: true,
      constellation: prepared.data.constellation,
      starX: prepared.data.starX,
      starY: prepared.data.starY,
      brightness: prepared.data.brightness,
      authorUid: uid,
      createdAt: serverTimestamp(),
    });
    return {
      id: prepared.id,
      ...prepared.data,
      authorUid: uid,
      createdAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Future Letters ----------

export async function createFutureLetter(input: {
  name: string;
  hopes: string;
  goals: string;
  promise: string;
  openDate?: string;
}): Promise<FutureLetterRecord> {
  const prepared = await postJson<{
    token: string;
    data: {
      name: string;
      hopes: string;
      goals: string;
      promise: string;
      openDate: string;
      tokenHash: string;
    };
  }>('/letters/prepare', { ...input, openDate: input.openDate || '' });

  const path = `future_letters/${prepared.token}`;
  const uid = auth.currentUser?.uid ?? null;
  try {
    await setDoc(doc(db, 'future_letters', prepared.token), {
      name: prepared.data.name,
      hopes: prepared.data.hopes,
      goals: prepared.data.goals,
      promise: prepared.data.promise,
      openDate: prepared.data.openDate || '',
      tokenHash: prepared.data.tokenHash,
      authorUid: uid,
      createdAt: serverTimestamp(),
    });
    return {
      token: prepared.token,
      ...prepared.data,
      openDate: prepared.data.openDate || '',
      authorUid: uid,
      createdAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchFutureLetterByToken(token: string): Promise<FutureLetterRecord | null> {
  const trimmed = token.trim();
  if (!/^[a-zA-Z0-9_-]{24,64}$/.test(trimmed)) return null;
  const path = `future_letters/${trimmed}`;
  try {
    const snap = await getDoc(doc(db, 'future_letters', trimmed));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      token: snap.id,
      name: String(data.name || ''),
      hopes: String(data.hopes || ''),
      goals: String(data.goals || ''),
      promise: String(data.promise || ''),
      openDate: typeof data.openDate === 'string' ? data.openDate : '',
      tokenHash: String(data.tokenHash || snap.id),
      authorUid: typeof data.authorUid === 'string' ? data.authorUid : null,
      createdAt: toDate(data.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchMyFutureLetters(uid: string): Promise<FutureLetterRecord[]> {
  const path = 'future_letters';
  try {
    const q = query(
      collection(db, path),
      where('authorUid', '==', uid),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          token: d.id,
          name: String(data.name || ''),
          hopes: String(data.hopes || ''),
          goals: String(data.goals || ''),
          promise: String(data.promise || ''),
          openDate: typeof data.openDate === 'string' ? data.openDate : '',
          tokenHash: String(data.tokenHash || d.id),
          authorUid: typeof data.authorUid === 'string' ? data.authorUid : null,
          createdAt: toDate(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------- Secret Messages ----------

export async function createSecretMessage(input: {
  senderName: string;
  recipientName: string;
  isAnonymous: boolean;
  message: string;
}): Promise<SecretMessageRecord> {
  const prepared = await postJson<{
    accessCode: string;
    data: {
      senderName: string;
      recipientName: string;
      isAnonymous: boolean;
      message: string;
      accessCode: string;
    };
  }>('/secrets/prepare', input);

  const path = `secret_messages/${prepared.accessCode}`;
  try {
    await setDoc(doc(db, 'secret_messages', prepared.accessCode), {
      senderName: prepared.data.senderName,
      recipientName: prepared.data.recipientName,
      isAnonymous: prepared.data.isAnonymous,
      message: prepared.data.message,
      accessCode: prepared.data.accessCode,
      createdAt: serverTimestamp(),
    });
    return {
      ...prepared.data,
      createdAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSecretMessageByCode(code: string): Promise<SecretMessageRecord | null> {
  const trimmed = code.trim();
  if (!/^[a-zA-Z0-9_-]{16,64}$/.test(trimmed)) return null;
  const path = `secret_messages/${trimmed}`;
  try {
    const snap = await getDoc(doc(db, 'secret_messages', trimmed));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      accessCode: snap.id,
      senderName: String(data.senderName || 'Anonymous'),
      recipientName: String(data.recipientName || ''),
      isAnonymous: Boolean(data.isAnonymous),
      message: String(data.message || ''),
      createdAt: toDate(data.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// ---------- Journeys ----------

export async function saveJourney(input: {
  visitorName: string;
  journeyKey: JourneyKey;
  personalWish: string;
  goals: string[];
}): Promise<JourneyRecord> {
  const prepared = await postJson<{
    id: string;
    data: {
      visitorName: string;
      journeyKey: JourneyKey;
      personalWish: string;
      goals: string[];
      isPublic: boolean;
    };
  }>('/journeys/prepare', input);

  const path = `journeys/${prepared.id}`;
  const uid = auth.currentUser?.uid ?? null;
  try {
    await setDoc(doc(db, 'journeys', prepared.id), {
      visitorName: prepared.data.visitorName,
      journeyKey: prepared.data.journeyKey,
      personalWish: prepared.data.personalWish,
      goals: prepared.data.goals,
      isPublic: true,
      authorUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: prepared.id,
      ...prepared.data,
      authorUid: uid,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
