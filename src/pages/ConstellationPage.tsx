import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, RefreshCw, Shuffle, X } from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { CONSTELLATION_LABELS } from '../data/content.ts';
import { fetchWishCount, fetchWishesPage, submitWish } from '../services/sanctuaryApi.ts';
import type { ConstellationTheme, WishRecord } from '../types/index.ts';

interface ConstellationPageProps {
  defaultName: string;
  onWishSaved?: (wishText: string) => void;
}

const PAGE_SIZE = 60;

export function ConstellationPage({ defaultName, onWishSaved }: ConstellationPageProps) {
  const [wishes, setWishes] = useState<WishRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedWish, setSelectedWish] = useState<WishRecord | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [displayName, setDisplayName] = useState(defaultName);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [constellation, setConstellation] = useState<ConstellationTheme>('hope');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const page = await fetchWishesPage(PAGE_SIZE, null);
      setWishes(page.wishes);
      setCursor(page.lastCursor);
      setHasMore(page.hasMore);
      const count = await fetchWishCount().catch(() => page.wishes.length);
      setTotalCount(Math.max(count, page.wishes.length));
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to load the constellation right now. Please try again in a moment.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const handleLoadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchWishesPage(PAGE_SIZE, cursor);
      setWishes((prev) => {
        const seen = new Set(prev.map((w) => w.id));
        return [...prev, ...next.wishes.filter((w) => !seen.has(w.id))];
      });
      setCursor(next.lastCursor);
      setHasMore(next.hasMore);
    } catch {
      setLoadError('Could not load earlier stars. Please retry.');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleRandomWish = () => {
    if (wishes.length === 0) return;
    setSelectedWish(wishes[Math.floor(Math.random() * wishes.length)]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setSubmitError(null);
    setSubmitSuccess(null);
    if (message.trim().length < 3) {
      setSubmitError('Please write a wish of at least 3 characters.');
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const created = await submitWish({
        displayName: isAnonymous ? 'Anonymous' : displayName.trim(),
        message: message.trim(),
        isAnonymous,
        constellation,
      });
      setWishes((prev) => [created, ...prev.filter((w) => w.id !== created.id)]);
      setTotalCount((c) => c + 1);
      onWishSaved?.(created.message);
      setMessage('');
      setShowForm(false);
      setSelectedWish(created);
      setSubmitSuccess('Your star is saved to the shared 2027 constellation.');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save your wish right now.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const lines = useMemo(() => {
    const pairs: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
    for (let i = 0; i < wishes.length - 1; i++) {
      const a = wishes[i];
      const b = wishes[i + 1];
      if (Math.hypot(a.starX - b.starX, a.starY - b.starY) < 32) {
        pairs.push({ x1: a.starX, y1: a.starY, x2: b.starX, y2: b.starY, key: `${a.id}-${b.id}` });
      }
    }
    return pairs;
  }, [wishes]);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col justify-between gap-5 border-b border-[#6E5A44]/15 pb-7 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#7B6C9E] uppercase">
            Make a Wish
          </p>
          <h1 className="font-display mt-2 text-3xl text-[#2E241E] sm:text-5xl">
            One sky, every wish for 2027
          </h1>
          <p className="mt-2 text-sm text-[#6B5B51]">
            <span className="tabular-nums font-medium text-[#2E241E]">{totalCount} stars shining</span>
            <span className="mx-2">·</span>
            Tap any star to read a wish
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleRandomWish}
            disabled={wishes.length === 0}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-5 py-2.5 text-sm text-[#2E241E] hover:border-[#6F618F] disabled:opacity-45"
          >
            <Shuffle className="h-4 w-4" />
            Random wish
          </button>
          <button
            type="button"
            onClick={() => {
              setSubmitError(null);
              setSubmitSuccess(null);
              setShowForm(true);
            }}
            className="inline-flex min-h-[48px] items-center rounded-full bg-[#C27364] px-6 py-2.5 text-sm font-medium text-[#FFFDF8] hover:bg-[#AE6153]"
          >
            Add your star
          </button>
        </div>
      </div>

      {submitSuccess && (
        <div className="mt-5 rounded-xl border border-[#7E9A76]/35 bg-[#E5EFE2] px-4 py-3 text-sm text-[#3F5938]">
          {submitSuccess}
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C27364]/40 bg-[#F4E1DC] px-4 py-3 text-sm text-[#7D3A2D]"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={loadInitial}
            className="inline-flex items-center gap-1.5 font-medium underline underline-offset-4"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Dreamy Twilight Sky Frame */}
      <div className="relative mt-7 h-[380px] w-full overflow-hidden rounded-3xl border border-[#6E5A44]/18 bg-gradient-to-b from-[#1E1A36] via-[#2B2447] to-[#41355C] shadow-[0_18px_40px_rgba(46,36,30,0.16)] sm:h-[460px]">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {lines.map((line) => (
            <line
              key={line.key}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke="rgba(246, 228, 178, 0.24)"
              strokeWidth="0.2"
            />
          ))}
        </svg>

        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-[#F6F0E7]/80">
            <Loader2 className="h-6 w-6 animate-spin text-[#E6C77A]" />
            <p className="text-sm">Gathering stars...</p>
          </div>
        ) : wishes.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <p className="font-display text-2xl text-[#FFFFFF]">
              The sky is waiting for its first star
            </p>
            <p className="mt-2 max-w-sm text-sm text-[#F6F0E7]/75">
              Be the first to leave a wish for 2027 in our shared constellation.
            </p>
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="mt-6 min-h-[48px] rounded-full bg-[#E6C77A] px-7 py-2.5 text-sm font-medium text-[#1E1A36]"
            >
              Add the first star
            </button>
          </div>
        ) : (
          wishes.map((wish) => {
            const theme = CONSTELLATION_LABELS[wish.constellation] || CONSTELLATION_LABELS.hope;
            return (
              <button
                key={wish.id}
                type="button"
                aria-label={`Read wish by ${wish.displayName}`}
                onClick={() => setSelectedWish(wish)}
                style={{ left: `${wish.starX}%`, top: `${wish.starY}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 p-4 transition-transform active:scale-125 hover:scale-125"
              >
                <span
                  style={{
                    backgroundColor: theme.color,
                    opacity: wish.brightness,
                    boxShadow: `0 0 14px ${theme.color}, 0 0 4px #ffffff`,
                  }}
                  className="block h-3 w-3 rounded-full"
                />
              </button>
            );
          })
        )}
      </div>

      {/* Wishes list */}
      {wishes.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display mb-5 text-2xl text-[#2E241E]">Recent wishes</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wishes.map((wish) => {
              const theme = CONSTELLATION_LABELS[wish.constellation] || CONSTELLATION_LABELS.hope;
              return (
                <button
                  key={wish.id}
                  type="button"
                  onClick={() => setSelectedWish(wish)}
                  className="storybook-card flex flex-col rounded-2xl p-5 text-left transition-transform active:scale-[0.98] hover:-translate-y-0.5"
                >
                  <p className="text-xs text-[#6B5B51]">
                    <span className="font-medium text-[#6F618F]">{theme.label}</span>
                    <span className="mx-1.5">·</span>
                    <span>{wish.displayName}</span>
                  </p>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#2E241E]">
                    &ldquo;{wish.message}&rdquo;
                  </p>
                </button>
              );
            })}
          </div>

          {hasMore && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-7 py-2.5 text-sm font-medium text-[#2E241E] hover:border-[#6F618F] disabled:opacity-50"
              >
                {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                {loadingMore ? 'Loading...' : 'Load earlier stars'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Wish Detail Modal */}
      <AnimatePresence>
        {selectedWish && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedWish(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E241E]/55 p-5 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl border border-[#6E5A44]/18 bg-[#FFFDF8] p-7 shadow-2xl"
            >
              <button
                type="button"
                aria-label="Close wish"
                onClick={() => setSelectedWish(null)}
                className="absolute top-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-[#6B5B51] hover:bg-[#F3EAD9]"
              >
                <X className="h-5 w-5" />
              </button>

              <p className="text-xs font-medium tracking-[0.18em] text-[#6F618F] uppercase">
                {(CONSTELLATION_LABELS[selectedWish.constellation] || CONSTELLATION_LABELS.hope).label}
              </p>
              <p className="font-hand mt-4 text-3xl leading-snug text-[#2E241E]">
                &ldquo;{selectedWish.message}&rdquo;
              </p>
              <div className="mt-6 flex items-center justify-between border-t border-[#6E5A44]/12 pt-4 text-sm text-[#6B5B51]">
                <span className="font-medium text-[#C27364]">— {selectedWish.displayName}</span>
                <span className="text-xs">
                  {selectedWish.createdAt
                    ? selectedWish.createdAt.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Just added'}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Wish Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowForm(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E241E]/55 p-5 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[92svh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#6E5A44]/18 bg-[#FFFDF8] p-6 shadow-2xl sm:p-8"
            >
              <button
                type="button"
                aria-label="Close form"
                onClick={() => setShowForm(false)}
                className="absolute top-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-[#6B5B51] hover:bg-[#F3EAD9]"
              >
                <X className="h-5 w-5" />
              </button>

              <h2 className="font-display text-3xl text-[#2E241E]">Add your star</h2>
              <p className="mt-1.5 text-sm text-[#6B5B51]">
                Every wish shines publicly for visitors around the world.
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-[#2E241E]">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="h-4 w-4 accent-[#C27364]"
                  />
                  Post anonymously
                </label>

                {!isAnonymous && (
                  <div>
                    <label htmlFor="wish-name" className="block text-xs font-medium tracking-[0.12em] text-[#6B5B51] uppercase">
                      Your Name
                    </label>
                    <input
                      id="wish-name"
                      type="text"
                      maxLength={60}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="First name or initials"
                      className="mt-1.5 w-full rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8] px-4 py-3 text-base text-[#2E241E]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="wish-theme" className="block text-xs font-medium tracking-[0.12em] text-[#6B5B51] uppercase">
                    Constellation
                  </label>
                  <select
                    id="wish-theme"
                    value={constellation}
                    onChange={(e) => setConstellation(e.target.value as ConstellationTheme)}
                    className="mt-1.5 w-full rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8] px-4 py-3 text-base text-[#2E241E]"
                  >
                    {Object.entries(CONSTELLATION_LABELS).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="wish-message" className="text-xs font-medium tracking-[0.12em] text-[#6B5B51] uppercase">
                      One Wish for 2027
                    </label>
                    <span className="tabular-nums text-xs text-[#6B5B51]">{message.length}/300</span>
                  </div>
                  <textarea
                    id="wish-message"
                    required
                    rows={4}
                    maxLength={300}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="May 2027 bring..."
                    className="mt-1.5 w-full resize-none rounded-xl border border-[#6E5A44]/20 bg-[#FAF4E8] px-4 py-3 text-base leading-relaxed text-[#2E241E]"
                  />
                </div>

                {submitError && (
                  <p role="alert" className="rounded-xl bg-[#F4E1DC] px-3 py-2 text-xs text-[#7D3A2D]">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#C27364] px-6 py-3 text-base font-medium text-[#FFFDF8] hover:bg-[#AE6153] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Placing Star...' : 'Place My Star'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
