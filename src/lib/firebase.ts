import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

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

function getFriendlyFirestoreMessage(error: unknown, operationType: OperationType): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const raw = error instanceof Error ? error.message : String(error);

  if (code === 'permission-denied' || raw.includes('insufficient permissions')) {
    return operationType === OperationType.GET || operationType === OperationType.LIST
      ? 'We could not access this saved item. Please check the link and try again.'
      : 'Saving was blocked by database permissions. Please check your entries and try again.';
  }
  if (
    code === 'unavailable' ||
    raw.toLowerCase().includes('offline') ||
    raw.toLowerCase().includes('network')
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
  return 'We could not save this right now. Please check your connection and try again.';
}

/**
 * Logs only non-PII diagnostic context and throws a clean user-safe error message.
 * Never exposes emails, user IDs, provider details, or API keys.
 */
export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || 'unknown')
      : 'unknown';
  console.error('Database operation failed:', { operationType, code, hasPath: Boolean(path) });
  throw new Error(getFriendlyFirestoreMessage(error, operationType));
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function logOut() {
  return signOut(auth);
}
