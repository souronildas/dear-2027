import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createFirestoreClient(): Firestore {
  try {
    // Auto-detect long polling and use in-memory cache for reliable iframe / mobile proxy behavior
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        localCache: memoryLocalCache(),
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId,
    );
  } catch {
    // Fallback if Firestore was already initialized in this JS context
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreClient();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const firestoreRestConfig = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
  apiKey: firebaseConfig.apiKey,
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function getFirestoreErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && code.trim()) return code.trim();
  }
  return 'unknown';
}

function getSafeDiagnosticText(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  return raw
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[redacted-email]')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[redacted-key]')
    .slice(0, 180);
}

function getFriendlyFirestoreMessage(error: unknown, operationType: OperationType): string {
  const code = getFirestoreErrorCode(error);
  const raw = error instanceof Error ? error.message : String(error);

  if (code === 'permission-denied' || raw.includes('insufficient permissions')) {
    return operationType === OperationType.GET || operationType === OperationType.LIST
      ? 'We could not access this saved item. Please check the link and try again.'
      : 'Saving was blocked by database permissions. Please check your entries and try again.';
  }
  if (
    code === 'unavailable' ||
    raw.toLowerCase().includes('offline') ||
    raw.toLowerCase().includes('network') ||
    raw.toLowerCase().includes('fetch')
  ) {
    return 'You appear to be offline or the database could not be reached. Please check your connection and try again.';
  }
  if (code === 'deadline-exceeded') {
    return 'The connection timed out while saving. Please try again.';
  }
  if (code === 'resource-exhausted') {
    return 'Too many requests right now. Please pause briefly and try again.';
  }
  if (code === 'invalid-argument') {
    return 'Some of the entered details could not be saved. Please review your text and try again.';
  }
  return 'We could not complete this request right now. Please check your connection and try again.';
}

/**
 * Logs only redacted, non-PII diagnostic context and throws a clean user-safe error message.
 * Never exposes emails, user IDs, provider details, or API keys.
 */
export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const code = getFirestoreErrorCode(error);
  const name = error instanceof Error ? error.name : typeof error;
  console.error('Database operation failed:', {
    operationType,
    code,
    name,
    detail: getSafeDiagnosticText(error),
    hasPath: Boolean(path),
  });
  throw new Error(getFriendlyFirestoreMessage(error, operationType));
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function logOut() {
  return signOut(auth);
}
