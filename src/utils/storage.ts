export type StorageResult<T = void> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export const STORAGE_KEYS = {
  reflection: 'dear2027_private_reflection_v1',
  journey: 'dear2027_journey_state_v1',
  lastWish: 'dear2027_last_wish_v1',
  futureDraft: 'dear2027_future_letter_draft_v1',
  futureHistory: 'dear2027_future_letter_history_v1',
  secretDraft: 'dear2027_secret_draft_v1',
  secretHistory: 'dear2027_secret_history_v1',
  memoryDraft: 'dear2027_memory_card_draft_v1',
} as const;

export function readLocalJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Persists JSON to browser localStorage and verifies read-back before reporting success.
 * Never swallows quota/sandbox errors silently.
 */
export function writeLocalJson<T>(key: string, value: T): StorageResult {
  if (typeof window === 'undefined') {
    return { ok: false, error: 'Browser storage is unavailable right now.' };
  }
  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    const verify = window.localStorage.getItem(key);
    if (verify !== serialized) {
      return {
        ok: false,
        error: 'Your browser could not confirm this save. Please check storage permissions or private browsing mode.',
      };
    }
    return { ok: true, value: undefined };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'QuotaExceededError') {
      return {
        ok: false,
        error: 'Your browser storage is full. Please free up some space and try again.',
      };
    }
    return {
      ok: false,
      error: 'Unable to save in this browser (storage may be disabled in private browsing mode).',
    };
  }
}

export function removeLocalKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {}
}
