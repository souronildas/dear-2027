import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Download, Feather, Loader2, Lock } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  createFutureLetter,
  fetchFutureLetterByToken,
  fetchMyFutureLetters,
} from '../services/sanctuaryApi.ts';
import { logOut, signInWithGoogle } from '../lib/firebase.ts';
import { AntiqueBookSheet } from '../components/AntiqueBookSheet.tsx';
import {
  readLocalJson,
  removeLocalKey,
  STORAGE_KEYS,
  writeLocalJson,
} from '../utils/storage.ts';
import type { FutureLetterRecord } from '../types/index.ts';

interface LocalLetterSummary {
  token: string;
  name: string;
  openDate: string;
  createdAt: string;
}

interface FutureDraft {
  name?: string;
  hopes?: string;
  goals?: string;
  promise?: string;
  openDate?: string;
}

interface FutureLetterPageProps {
  tokenParam: string | null;
  defaultName: string;
  user: User | null;
  onNavigate: (path: string) => void;
}

function downloadLetterText(letter: FutureLetterRecord) {
  const dateLabel = letter.createdAt
    ? letter.createdAt.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : 'December 2026';
  const content = [
    `DEAR 2027 — LETTER TO MY FUTURE SELF`,
    `Written by: ${letter.name}`,
    `Sealed on: ${dateLabel}`,
    letter.openDate ? `Open on: ${letter.openDate}` : null,
    `Private Link: ${window.location.origin}/future-letter/${letter.token}`,
    ``,
    `MY HOPES FOR 2027`,
    letter.hopes,
    ``,
    `MY GOALS FOR 2027`,
    letter.goals,
    ``,
    `MY PERSONAL PROMISE`,
    letter.promise,
    ``,
    `— Sealed with Dear 2027`,
  ].filter((line): line is string => line !== null).join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dear-2027-letter-${letter.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'future'}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

export function FutureLetterPage({
  tokenParam,
  defaultName,
  user,
  onNavigate,
}: FutureLetterPageProps) {
  const initialDraft = readLocalJson<FutureDraft>(STORAGE_KEYS.futureDraft, {});
  const [name, setName] = useState(initialDraft.name || defaultName);
  const [hopes, setHopes] = useState(initialDraft.hopes || '');
  const [goals, setGoals] = useState(initialDraft.goals || '');
  const [promise, setPromise] = useState(initialDraft.promise || '');
  const [openDate, setOpenDate] = useState(initialDraft.openDate || '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdLetter, setCreatedLetter] = useState<FutureLetterRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [localHistory, setLocalHistory] = useState<LocalLetterSummary[]>(() =>
    readLocalJson<LocalLetterSummary[]>(STORAGE_KEYS.futureHistory, []),
  );
  const submittingRef = useRef(false);

  const [loadedLetter, setLoadedLetter] = useState<FutureLetterRecord | null>(null);
  const [loadingToken, setLoadingToken] = useState(false);
  const [openEarly, setOpenEarly] = useState(false);
  const [myLetters, setMyLetters] = useState<FutureLetterRecord[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);

  // Auto-save unsent draft locally so refreshing never wipes a visitor's writing
  useEffect(() => {
    if (tokenParam || createdLetter) return;
    if (!name && !hopes && !goals && !promise && !openDate) return;
    writeLocalJson(STORAGE_KEYS.futureDraft, { name, hopes, goals, promise, openDate });
  }, [name, hopes, goals, promise, openDate, tokenParam, createdLetter]);

  useEffect(() => {
    if (!tokenParam) {
      setLoadedLetter(null);
      return;
    }
    let cancelled = false;
    setLoadingToken(true);
    setError(null);
    fetchFutureLetterByToken(tokenParam)
      .then((res) => {
        if (!cancelled) setLoadedLetter(res);
      })
      .catch(() => {
        if (!cancelled) setError('We could not open this letter right now. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoadingToken(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tokenParam]);

  useEffect(() => {
    if (!user || tokenParam) return;
    let cancelled = false;
    setLoadingMine(true);
    fetchMyFutureLetters(user.uid)
      .then((rows) => {
        if (!cancelled) setMyLetters(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingMine(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, tokenParam, createdLetter]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    if (!name.trim() || hopes.trim().length < 5 || goals.trim().length < 5 || promise.trim().length < 5) {
      setError('Please share your name and a few thoughtful words in each field.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const saved = await createFutureLetter({
        name: name.trim(),
        hopes: hopes.trim(),
        goals: goals.trim(),
        promise: promise.trim(),
        openDate: openDate.trim(),
      });
      removeLocalKey(STORAGE_KEYS.futureDraft);
      const nextEntry: LocalLetterSummary = {
        token: saved.token,
        name: saved.name,
        openDate: saved.openDate || '',
        createdAt: new Date().toISOString(),
      };
      setLocalHistory((prev) => {
        const updated = [nextEntry, ...prev.filter((item) => item.token !== saved.token)].slice(0, 15);
        writeLocalJson(STORAGE_KEYS.futureHistory, updated);
        return updated;
      });
      setCreatedLetter(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to seal your letter right now.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleCopy = async (token: string) => {
    const shareUrl = `${window.location.origin}/future-letter/${token}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setError('Unable to copy automatically. Please copy the link manually below.');
    }
  };

  if (tokenParam) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {loadingToken ? (
          <div className="flex flex-col items-center gap-3 py-24 text-[#6B5B51]">
            <Loader2 className="h-6 w-6 animate-spin text-[#C27364]" />
            <p className="text-sm">Unsealing your letter...</p>
          </div>
        ) : loadedLetter ? (
          (() => {
            const todayIso = new Date().toISOString().slice(0, 10);
            const isFutureLocked =
              Boolean(loadedLetter.openDate) &&
              loadedLetter.openDate > todayIso &&
              !openEarly;
            if (isFutureLocked) {
              return (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="storybook-card mx-auto max-w-lg rounded-3xl px-7 py-12 text-center"
                >
                  <p className="text-xs font-semibold tracking-[0.2em] text-[#C27364] uppercase">
                    Sealed Time Capsule
                  </p>
                  <h1 className="font-display mt-3 text-3xl text-[#2E241E]">
                    For {loadedLetter.name}
                  </h1>
                  <p className="mt-3 text-sm leading-relaxed text-[#6B5B51]">
                    This letter was tucked away to be opened on{' '}
                    <span className="font-semibold text-[#2E241E]">
                      {loadedLetter.openDate}
                    </span>
                    . Wait for that day — or gently peek inside early if you need its words today.
                  </p>
                  <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                    <button
                      type="button"
                      onClick={() => setOpenEarly(true)}
                      className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#C27364] px-7 text-sm font-semibold text-[#FFFDF8] hover:bg-[#AE6153]"
                    >
                      Open early
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('/explore')}
                      className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-7 text-sm font-medium text-[#2E241E]"
                    >
                      Return to storybook
                    </button>
                  </div>
                </motion.div>
              );
            }
            return (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <AntiqueBookSheet
              leftHeader="Future Self Letter"
              rightHeader={
                loadedLetter.createdAt
                  ? loadedLetter.createdAt.toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  : 'Sealed for 2027'
              }
            >
              <h1 className="font-hand text-[32px] font-semibold text-[#23150D] sm:text-[38px]">
                Dear {loadedLetter.name},
              </h1>

              <div className="mt-6 space-y-6">
                <div>
                  <h2 className="mb-1.5 font-sans text-[11px] font-medium tracking-[0.18em] text-[#4E341D]/75 uppercase">
                    Hopes for 2027
                  </h2>
                  <p className="whitespace-pre-line">{loadedLetter.hopes}</p>
                </div>

                <div className="border-t border-[#5B3D22]/20 pt-5">
                  <h2 className="mb-1.5 font-sans text-[11px] font-medium tracking-[0.18em] text-[#4E341D]/75 uppercase">
                    Goals to Carry Forward
                  </h2>
                  <p className="whitespace-pre-line">{loadedLetter.goals}</p>
                </div>

                <div className="border-t border-[#5B3D22]/20 pt-5">
                  <h2 className="mb-1.5 font-sans text-[11px] font-medium tracking-[0.18em] text-[#4E341D]/75 uppercase">
                    Personal Promise
                  </h2>
                  <p className="whitespace-pre-line text-[26px] font-semibold text-[#23150D] sm:text-[30px]">
                    {loadedLetter.promise}
                  </p>
                </div>
              </div>
            </AntiqueBookSheet>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => downloadLetterText(loadedLetter)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#C27364] px-6 py-2.5 text-sm font-medium text-[#FFFDF8] hover:bg-[#AE6153]"
              >
                <Download className="h-4 w-4" />
                Download Letter
              </button>
              <button
                type="button"
                onClick={() => handleCopy(loadedLetter.token)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-6 py-2.5 text-sm text-[#2E241E] hover:border-[#C27364]"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Link Copied' : 'Copy Private Link'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/future-letter')}
                className="min-h-[48px] px-4 text-sm text-[#6B5B51] underline underline-offset-4 hover:text-[#2E241E]"
              >
                Write another
              </button>
            </div>
          </motion.div>
            );
          })()
        ) : (
          <div className="mx-auto max-w-md py-20 text-center">
            <h1 className="font-display text-3xl text-[#2E241E]">Letter Not Found</h1>
            <p className="mt-3 text-sm text-[#6B5B51]">
              {error || 'This private letter link appears invalid or incomplete.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/future-letter')}
              className="mt-6 inline-flex min-h-[48px] items-center rounded-full bg-[#C27364] px-7 py-2.5 text-sm font-medium text-[#FFFDF8]"
            >
              Write Your Letter
            </button>
          </div>
        )}
      </div>
    );
  }

  if (createdLetter) {
    const shareUrl = `${window.location.origin}/future-letter/${createdLetter.token}`;
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-14 text-center">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <p className="font-hand text-3xl text-[#C27364]">Sealed for 2027</p>
          <h1 className="font-display mt-1 text-3xl text-[#2E241E] sm:text-4xl">
            Your letter is safely kept
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#6B5B51]">
            Save this private link somewhere safe. Only people with this unique token can open it.
          </p>

          <div className="storybook-card mt-8 rounded-2xl p-6 text-left">
            <label className="text-xs font-medium tracking-[0.12em] text-[#6B5B51] uppercase">
              Private Access Link
            </label>
            <input
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="mt-2 w-full rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8] px-3.5 py-3 text-sm text-[#2E241E]"
            />
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => handleCopy(createdLetter.token)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#C27364] px-6 py-2.5 text-sm font-medium text-[#FFFDF8] hover:bg-[#AE6153]"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={() => downloadLetterText(createdLetter)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-5 py-2.5 text-sm text-[#2E241E] hover:border-[#C27364]"
              >
                <Download className="h-4 w-4" />
                Download Letter
              </button>
              <button
                type="button"
                onClick={() => onNavigate(`/future-letter/${createdLetter.token}`)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full px-5 py-2.5 text-sm text-[#6B5B51] underline underline-offset-4 hover:text-[#2E241E]"
              >
                Open Saved Letter
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreatedLetter(null);
              setHopes('');
              setGoals('');
              setPromise('');
              setOpenDate('');
              removeLocalKey(STORAGE_KEYS.futureDraft);
            }}
            className="mt-8 min-h-[44px] text-sm text-[#6B5B51] hover:text-[#2E241E]"
          >
            Write another letter
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 text-center">
        <p className="text-xs tracking-[0.2em] text-[#C27364] uppercase">Time Capsule</p>
        <h1 className="font-display mt-2 text-3xl text-[#2E241E] sm:text-4xl">
          A Letter to My Future Self
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#6B5B51] sm:text-base">
          Write honestly to the person you will become. Optionally pick a future date to open it, and receive a private link to keep it safe.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="storybook-card space-y-6 rounded-2xl p-5 sm:p-8">
        <div>
          <label htmlFor="letter-name" className="block text-sm font-medium text-[#2E241E]">
            Your name
          </label>
          <input
            id="letter-name"
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="How should your future self remember this signature?"
            className="mt-1.5 w-full rounded-xl border border-[#6E5A44]/18 bg-[#FAF4E8]/75 px-4 py-3 text-base text-[#2E241E] placeholder:text-[#6B5B51]/55 focus:border-[#C27364] focus:bg-[#FFFDF8]"
          />
        </div>

        <div>
          <label htmlFor="letter-hopes" className="block text-sm font-medium text-[#2E241E]">
            Hopes for 2027
          </label>
          <textarea
            id="letter-hopes"
            required
            rows={4}
            maxLength={1500}
            value={hopes}
            onChange={(e) => setHopes(e.target.value)}
            placeholder="What feelings, mornings, or breakthroughs do you hope find you?"
            className="mt-1.5 w-full resize-y rounded-xl border border-[#6E5A44]/18 bg-[#FAF4E8]/75 px-4 py-3 text-base leading-relaxed text-[#2E241E] placeholder:text-[#6B5B51]/55 focus:border-[#C27364] focus:bg-[#FFFDF8]"
          />
        </div>

        <div>
          <label htmlFor="letter-goals" className="block text-sm font-medium text-[#2E241E]">
            Goals
          </label>
          <textarea
            id="letter-goals"
            required
            rows={4}
            maxLength={1500}
            value={goals}
            onChange={(e) => setGoals(e.target.value)}
            placeholder="What would make you quietly proud when December 2027 arrives?"
            className="mt-1.5 w-full resize-y rounded-xl border border-[#6E5A44]/18 bg-[#FAF4E8]/75 px-4 py-3 text-base leading-relaxed text-[#2E241E] placeholder:text-[#6B5B51]/55 focus:border-[#C27364] focus:bg-[#FFFDF8]"
          />
        </div>

        <div>
          <label htmlFor="letter-promise" className="block text-sm font-medium text-[#2E241E]">
            Personal promise
          </label>
          <textarea
            id="letter-promise"
            required
            rows={3}
            maxLength={1000}
            value={promise}
            onChange={(e) => setPromise(e.target.value)}
            placeholder="One promise you intend to honor even on hard days."
            className="mt-1.5 w-full resize-y rounded-xl border border-[#6E5A44]/18 bg-[#FAF4E8]/75 px-4 py-3 text-base leading-relaxed text-[#2E241E] placeholder:text-[#6B5B51]/55 focus:border-[#C27364] focus:bg-[#FFFDF8]"
          />
        </div>

        <div>
          <label htmlFor="letter-open-date" className="block text-sm font-medium text-[#2E241E]">
            When should you open it? <span className="font-normal text-[#6B5B51]">(Optional)</span>
          </label>
          <input
            id="letter-open-date"
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            value={openDate}
            onChange={(e) => setOpenDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#6E5A44]/18 bg-[#FAF4E8]/75 px-4 py-3 text-base text-[#2E241E] focus:border-[#C27364] focus:bg-[#FFFDF8]"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-[#C27364]/40 bg-[#F4E1DC] px-4 py-3 text-sm text-[#7D3A2D]">
            {error}
          </p>
        )}

        <div className="flex flex-col items-center justify-between gap-4 border-t border-[#6E5A44]/12 pt-5 sm:flex-row">
          <div className="flex items-center gap-2 text-xs text-[#6B5B51]">
            <Lock className="h-3.5 w-3.5 text-[#C27364]" />
            <span>Private link · Not publicly listed</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#C27364] px-8 py-3 text-base font-medium text-[#FFFDF8] hover:bg-[#AE6153] disabled:opacity-60 sm:w-auto"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Feather className="h-4 w-4" />}
            {submitting ? 'Sealing Letter...' : 'Seal My Letter'}
          </button>
        </div>
      </form>

      {/* Private letters saved on this device */}
      {localHistory.length > 0 && (
        <div className="mt-10 border-t border-[#6E5A44]/12 pt-7">
          <h2 className="font-display text-xl text-[#2E241E]">Your sealed letters on this device</h2>
          <p className="mt-1 text-xs text-[#6B5B51]">
            Saved links so you can revisit them anytime from this browser.
          </p>
          <div className="mt-3 divide-y divide-[#6E5A44]/12">
            {localHistory.map((item) => (
              <button
                key={item.token}
                type="button"
                onClick={() => onNavigate(`/future-letter/${item.token}`)}
                className="flex min-h-[48px] w-full items-center justify-between py-2 text-left text-sm text-[#2E241E] hover:text-[#C27364]"
              >
                <span>Letter for {item.name}</span>
                <span className="text-xs text-[#6B5B51]">
                  {item.openDate ? `Opens ${item.openDate}` : new Date(item.createdAt).toLocaleDateString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Optional Google sync */}
      <div className="mt-10 border-t border-[#6E5A44]/12 pt-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl text-[#2E241E]">Keep your letters together</h2>
            <p className="mt-1 text-xs text-[#6B5B51]">
              {user
                ? `Signed in as ${user.email}`
                : 'Optional: sign in with Google to find your sealed letters across devices.'}
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => logOut()}
              className="min-h-[44px] rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-5 text-xs font-medium text-[#2E241E] hover:border-[#C27364]"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => signInWithGoogle().catch(() => {})}
              className="min-h-[44px] rounded-full border border-[#C27364]/45 bg-[#FFFDF8] px-5 text-xs font-medium text-[#C27364] hover:bg-[#F4E1DC]"
            >
              Sign in with Google
            </button>
          )}
        </div>

        {user && (
          <div className="mt-4">
            {loadingMine ? (
              <p className="text-xs text-[#6B5B51]">Loading your sealed letters...</p>
            ) : myLetters.length > 0 ? (
              <div className="divide-y divide-[#6E5A44]/12">
                {myLetters.map((item) => (
                  <button
                    key={item.token}
                    type="button"
                    onClick={() => onNavigate(`/future-letter/${item.token}`)}
                    className="flex min-h-[48px] w-full items-center justify-between py-2 text-left text-sm text-[#2E241E] hover:text-[#C27364]"
                  >
                    <span>Letter for {item.name}</span>
                    <span className="text-xs text-[#6B5B51]">
                      {item.createdAt ? item.createdAt.toLocaleDateString() : 'Sealed'}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#6B5B51]">
                Letters you seal while signed in will appear here.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
