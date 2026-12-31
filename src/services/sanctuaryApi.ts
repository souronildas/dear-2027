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
import {
  auth,
  db,
  firestoreRestConfig,
  getFirestoreErrorCode,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase.ts';
import type {
  ConstellationTheme,
  FutureLetterRecord,
  JourneyKey,
  JourneyRecord,
  SecretMessageRecord,
  WishRecord,
} from '../types/index.ts';

const API_BASE = '/api';
const FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${firestoreRestConfig.projectId}/databases/${firestoreRestConfig.databaseId}/documents`;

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
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') return fn();
  }
  return null;
}

function isTransportOrUnknownError(error: unknown): boolean {
  const code = getFirestoreErrorCode(error);
  return code === 'unknown' || code === 'unavailable' || code === 'deadline-exceeded' || code === 'internal';
}

interface FirestoreRestValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  nullValue?: null;
}

interface FirestoreRestDocument {
  name?: string;
  fields?: Record<string, FirestoreRestValue>;
}

function unwrapRestValue(val?: FirestoreRestValue): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('doubleValue' in val) return val.doubleValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  return undefined;
}

function unwrapRestDoc(docObj: FirestoreRestDocument): { id: string; data: Record<string, unknown> } {
  const fullName = docObj.name || '';
  const id = fullName.split('/').pop() || '';
  const data: Record<string, unknown> = {};
  if (docObj.fields) {
    for (const [key, val] of Object.entries(docObj.fields)) {
      data[key] = unwrapRestValue(val);
    }
  }
  return { id, data };
}

async function restGetDocument(collectionName: string, docId: string): Promise<{ id: string; data: Record<string, unknown> } | null> {
  const url = `${FIRESTORE_REST_BASE}/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}?key=${encodeURIComponent(firestoreRestConfig.apiKey)}`;
  const res = await fetch(url, { method: 'GET' });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`REST get failed with HTTP ${res.status}`);
  }
  const json = (await res.json()) as FirestoreRestDocument;
  return unwrapRestDoc(json);
}

async function restListPublicWishes(pageSize: number): Promise<WishRecord[]> {
  const url = `${FIRESTORE_REST_BASE}:runQuery?key=${encodeURIComponent(firestoreRestConfig.apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'wishes' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'isPublic' },
            op: 'EQUAL',
            value: { booleanValue: true },
          },
        },
        limit: pageSize,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`REST query failed with HTTP ${res.status}`);
  }
  const rows = (await res.json()) as { document?: FirestoreRestDocument }[];
  return rows
    .filter((r): r is { document: FirestoreRestDocument } => Boolean(r.document))
    .map((r) => {
      const { id, data } = unwrapRestDoc(r.document);
      return mapWish(id, data);
    })
    .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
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
    if (isTransportOrUnknownError(error)) {
      try {
        const list = await restListPublicWishes(200);
        return list.length;
      } catch {}
    }
    throw error;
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
    if (!cursor && isTransportOrUnknownError(error)) {
      try {
        const wishes = await restListPublicWishes(pageSize);
        return { wishes, lastCursor: null, hasMore: false };
      } catch {}
    }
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

function mapFutureLetter(id: string, data: Record<string, unknown>): FutureLetterRecord {
  return {
    token: id,
    name: String(data.name || ''),
    hopes: String(data.hopes || ''),
    goals: String(data.goals || ''),
    promise: String(data.promise || ''),
    openDate: typeof data.openDate === 'string' ? data.openDate : '',
    tokenHash: String(data.tokenHash || id),
    authorUid: typeof data.authorUid === 'string' ? data.authorUid : null,
    createdAt: toDate(data.createdAt),
  };
}

export async function fetchFutureLetterByToken(token: string): Promise<FutureLetterRecord | null> {
  const trimmed = token.trim();
  if (!/^[a-zA-Z0-9_-]{24,64}$/.test(trimmed)) return null;
  const path = `future_letters/${trimmed}`;
  try {
    const snap = await getDoc(doc(db, 'future_letters', trimmed));
    if (!snap.exists()) return null;
    return mapFutureLetter(snap.id, snap.data());
  } catch (error) {
    if (isTransportOrUnknownError(error)) {
      try {
        const restDoc = await restGetDocument('future_letters', trimmed);
        return restDoc ? mapFutureLetter(restDoc.id, restDoc.data) : null;
      } catch {}
    }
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
      .map((d) => mapFutureLetter(d.id, d.data()))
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

function mapSecretMessage(id: string, data: Record<string, unknown>): SecretMessageRecord {
  return {
    accessCode: id,
    senderName: String(data.senderName || 'Anonymous'),
    recipientName: String(data.recipientName || ''),
    isAnonymous: Boolean(data.isAnonymous),
    message: String(data.message || ''),
    createdAt: toDate(data.createdAt),
  };
}

export async function fetchSecretMessageByCode(code: string): Promise<SecretMessageRecord | null> {
  const trimmed = code.trim();
  if (!/^[a-zA-Z0-9_-]{16,64}$/.test(trimmed)) return null;
  const path = `secret_messages/${trimmed}`;
  try {
    const snap = await getDoc(doc(db, 'secret_messages', trimmed));
    if (!snap.exists()) return null;
    return mapSecretMessage(snap.id, snap.data());
  } catch (error) {
    if (isTransportOrUnknownError(error)) {
      try {
        const restDoc = await restGetDocument('secret_messages', trimmed);
        return restDoc ? mapSecretMessage(restDoc.id, restDoc.data) : null;
      } catch {}
    }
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
