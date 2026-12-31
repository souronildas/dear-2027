import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './lib/firebase.ts';
import { useCountdown } from './hooks/useCountdown.ts';
import { useRouter } from './hooks/useRouter.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Header } from './components/Header.tsx';
import { StarfieldCanvas } from './components/StarfieldCanvas.tsx';
import { WelcomePage } from './pages/WelcomePage.tsx';
import { OpenLetterPage } from './pages/OpenLetterPage.tsx';
import { ReflectPage } from './pages/ReflectPage.tsx';
import { ExplorePage } from './pages/ExplorePage.tsx';
import { FutureLetterPage } from './pages/FutureLetterPage.tsx';
import { ConstellationPage } from './pages/ConstellationPage.tsx';
import { SecretsPage } from './pages/SecretsPage.tsx';
import { JourneysPage } from './pages/JourneysPage.tsx';
import { MidnightPage } from './pages/MidnightPage.tsx';
import { MemoryCardPage } from './pages/MemoryCardPage.tsx';
import {
  readLocalJson,
  STORAGE_KEYS,
  writeLocalJson,
  type StorageResult,
} from './utils/storage.ts';
import type { JourneyKey, ReflectionNotes } from './types/index.ts';

const VALID_JOURNEY_KEYS: JourneyKey[] = [
  'peaceful',
  'ambitious',
  'love',
  'adventure',
  'learning',
  'fresh-start',
];

function loadPrivateReflection(): ReflectionNotes {
  const parsed = readLocalJson<Partial<ReflectionNotes>>(STORAGE_KEYS.reflection, {});
  return {
    beautiful: typeof parsed.beautiful === 'string' ? parsed.beautiful : '',
    learned: typeof parsed.learned === 'string' ? parsed.learned : '',
    leaveBehind: typeof parsed.leaveBehind === 'string' ? parsed.leaveBehind : '',
    hopeFor2027: typeof parsed.hopeFor2027 === 'string' ? parsed.hopeFor2027 : '',
  };
}

function loadSavedJourney(): JourneyKey {
  const stored = readLocalJson<{ journeyKey?: string }>(STORAGE_KEYS.journey, {});
  return stored.journeyKey && VALID_JOURNEY_KEYS.includes(stored.journeyKey as JourneyKey)
    ? (stored.journeyKey as JourneyKey)
    : 'peaceful';
}

function loadLastWish(): string {
  const stored = readLocalJson<{ text?: string }>(STORAGE_KEYS.lastWish, {});
  return typeof stored.text === 'string' ? stored.text : '';
}

function Dear2027App() {
  const { route, navigate } = useRouter();
  const countdown = useCountdown();
  const [user, setUser] = useState<User | null>(null);

  const [reflectionNotes, setReflectionNotes] = useState<ReflectionNotes>(loadPrivateReflection);
  const [selectedJourney, setSelectedJourney] = useState<JourneyKey>(loadSavedJourney);
  const [savedWish, setSavedWish] = useState<string>(loadLastWish);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
    });
    return unsubscribe;
  }, []);

  const handleReflectionChange = (next: ReflectionNotes): StorageResult => {
    setReflectionNotes(next);
    return writeLocalJson(STORAGE_KEYS.reflection, next);
  };

  const handleSelectJourney = (key: JourneyKey) => {
    setSelectedJourney(key);
    const existing = readLocalJson<Record<string, unknown>>(STORAGE_KEYS.journey, {});
    writeLocalJson(STORAGE_KEYS.journey, { ...existing, journeyKey: key });
  };

  const handleWishSaved = (wishText: string) => {
    setSavedWish(wishText);
    writeLocalJson(STORAGE_KEYS.lastWish, { text: wishText });
  };

  const defaultName = route.recipientName || user?.displayName || '';
  const isStoryIntro = route.path === '/' || route.path === '/letter';
  const isMidnight = route.path === '/midnight';

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-[100svh] flex-col overflow-x-hidden bg-transparent text-[#2E241E]">
        {isMidnight && <StarfieldCanvas mode="twilight" />}

        {/* Keep Welcome and Envelope Delivery completely free of navigation clutter */}
        {!isStoryIntro && <Header currentPath={route.path} onNavigate={navigate} />}

        <main className="relative z-10 flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${route.path}-${route.param || ''}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {route.path === '/' && (
                <WelcomePage
                  recipientName={route.recipientName}
                  onOpenLetter={() => navigate('/letter')}
                />
              )}

              {route.path === '/letter' && (
                <OpenLetterPage
                  recipientName={route.recipientName}
                  onReflect={() => navigate('/reflect')}
                  onExplore={() => navigate('/explore')}
                />
              )}

              {route.path === '/reflect' && (
                <ReflectPage
                  notes={reflectionNotes}
                  onChangeNotes={handleReflectionChange}
                  onContinue={() => navigate('/explore')}
                />
              )}

              {route.path === '/explore' && (
                <ExplorePage
                  recipientName={route.recipientName}
                  countdown={countdown}
                  onNavigate={navigate}
                />
              )}

              {route.path === '/future-letter' && (
                <FutureLetterPage
                  tokenParam={route.param}
                  defaultName={defaultName}
                  user={user}
                  onNavigate={navigate}
                />
              )}

              {route.path === '/constellation' && (
                <ConstellationPage
                  defaultName={defaultName}
                  onWishSaved={handleWishSaved}
                />
              )}

              {route.path === '/secrets' && (
                <SecretsPage
                  codeParam={route.param}
                  defaultName={defaultName}
                  onNavigate={navigate}
                />
              )}

              {route.path === '/journeys' && (
                <JourneysPage
                  selectedJourney={selectedJourney}
                  visitorName={defaultName}
                  personalWish={savedWish}
                  onSelectJourney={handleSelectJourney}
                  onNavigate={navigate}
                />
              )}

              {route.path === '/midnight' && (
                <MidnightPage
                  recipientName={route.recipientName}
                  countdown={countdown}
                  onNavigate={navigate}
                />
              )}

              {route.path === '/memory-card' && (
                <MemoryCardPage
                  defaultName={defaultName}
                  selectedJourney={selectedJourney}
                  defaultWish={savedWish || reflectionNotes.hopeFor2027}
                  onSelectJourney={handleSelectJourney}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {!isStoryIntro && !isMidnight && (
          <footer className="relative z-10 border-t border-[#6E5A44]/12 px-5 py-7">
            <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 text-xs text-[#6B5B51] sm:flex-row">
              <p className="font-display text-sm text-[#2E241E]">Dear 2027</p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/letter')}
                  className="min-h-[40px] hover:text-[#2E241E]"
                >
                  Letter
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/explore')}
                  className="min-h-[40px] hover:text-[#2E241E]"
                >
                  Explore
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/memory-card')}
                  className="min-h-[40px] hover:text-[#2E241E]"
                >
                  Memory Card
                </button>
              </div>
              <p>A little reminder that your story isn&apos;t over.</p>
            </div>
          </footer>
        )}
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Dear2027App />
    </ErrorBoundary>
  );
}
