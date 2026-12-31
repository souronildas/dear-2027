import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { JOURNEYS } from '../data/content.ts';
import { saveJourney } from '../services/sanctuaryApi.ts';
import { readLocalJson, STORAGE_KEYS, writeLocalJson } from '../utils/storage.ts';
import type { JourneyKey } from '../types/index.ts';

interface JourneysPageProps {
  selectedJourney: JourneyKey;
  visitorName: string;
  personalWish: string;
  onSelectJourney: (key: JourneyKey) => void;
  onNavigate: (path: string) => void;
}

interface StoredJourneyState {
  journeyKey?: JourneyKey;
  checkedGoals?: Record<string, boolean>;
  lastSavedId?: string;
  lastSavedAt?: string;
}

export function JourneysPage({
  selectedJourney,
  visitorName,
  personalWish,
  onSelectJourney,
  onNavigate,
}: JourneysPageProps) {
  const initialStored = readLocalJson<StoredJourneyState>(STORAGE_KEYS.journey, {});
  const [activeKey, setActiveKey] = useState<JourneyKey>(selectedJourney);
  const [checkedGoals, setCheckedGoals] = useState<Record<string, boolean>>(
    initialStored.checkedGoals && typeof initialStored.checkedGoals === 'object'
      ? initialStored.checkedGoals
      : {},
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savingRef = useRef(false);

  const journey = JOURNEYS.find((j) => j.key === activeKey) || JOURNEYS[0];

  const handleChoose = (key: JourneyKey) => {
    setActiveKey(key);
    onSelectJourney(key);
    const current = readLocalJson<StoredJourneyState>(STORAGE_KEYS.journey, {});
    writeLocalJson(STORAGE_KEYS.journey, { ...current, journeyKey: key });
    setSavedNotice(false);
    setError(null);
  };

  const toggleGoal = (goal: string) => {
    setCheckedGoals((prev) => {
      const next = { ...prev, [goal]: !prev[goal] };
      const current = readLocalJson<StoredJourneyState>(STORAGE_KEYS.journey, {});
      writeLocalJson(STORAGE_KEYS.journey, { ...current, journeyKey: activeKey, checkedGoals: next });
      return next;
    });
    setSavedNotice(false);
  };

  const handleSaveJourney = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    const chosenGoals = journey.suggestedGoals.filter((g) => checkedGoals[g]).slice(0, 6);
    try {
      const saved = await saveJourney({
        visitorName: visitorName.trim() || 'Traveler',
        journeyKey: journey.key,
        personalWish: personalWish.trim().slice(0, 300),
        goals: chosenGoals.length > 0 ? chosenGoals : journey.suggestedGoals.slice(0, 3),
      });
      writeLocalJson(STORAGE_KEYS.journey, {
        journeyKey: journey.key,
        checkedGoals,
        lastSavedId: saved.id,
        lastSavedAt: new Date().toISOString(),
      });
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save your journey right now.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-6 sm:py-14">
      <div className="mb-10 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#6E9172] uppercase">My 2027 Journey</p>
        <h1 className="font-display mt-2 text-3xl text-[#2E241E] sm:text-5xl">
          What kind of year will 2027 be?
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#6B5B51] sm:text-base">
          Choose the single intention you want to live by. It will also personalize your Memory Card.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {JOURNEYS.map((item) => {
          const active = item.key === activeKey;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleChoose(item.key)}
              style={{
                backgroundColor: active ? item.softBg : 'rgba(255,253,248,0.9)',
                borderColor: active ? item.accentTint : 'rgba(110,90,68,0.14)',
              }}
              className="flex flex-col justify-between rounded-2xl border p-6 text-left shadow-[0_6px_18px_rgba(74,52,30,0.04)] transition-transform active:scale-[0.98]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span style={{ color: item.accentTint }} className="font-display tabular-nums text-sm">
                    {item.numeral}
                  </span>
                  {active && <Check style={{ color: item.accentTint }} className="h-4 w-4" />}
                </div>
                <h2 className="font-display mt-3 text-2xl text-[#2E241E]">{item.title}</h2>
                <p className="mt-1 text-sm text-[#6B5B51]">{item.subtitle}</p>
              </div>
              <p style={{ color: item.accentTint }} className="mt-4 text-xs leading-relaxed font-medium">
                {item.essence}
              </p>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={journey.key}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3 }}
          className="storybook-card mt-10 rounded-3xl p-6 sm:p-10"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p style={{ color: journey.accentTint }} className="text-xs font-medium tracking-[0.18em] uppercase">
                Your 2027 Reading
              </p>
              <h3 className="font-display mt-2 text-3xl text-[#2E241E]">{journey.title}</h3>
              <p className="mt-4 text-[15px] leading-[1.8] text-[#4E4037] sm:text-base">
                {journey.message}
              </p>
              <p style={{ color: journey.accentTint }} className="font-hand mt-5 text-2xl">
                &ldquo;{journey.promise}&rdquo;
              </p>
            </div>

            <div className="lg:col-span-6">
              <p className="text-xs font-medium tracking-[0.18em] text-[#6B5B51] uppercase">
                Suggested Goals
              </p>
              <div className="mt-3 divide-y divide-[#6E5A44]/12">
                {journey.suggestedGoals.map((goal) => {
                  const checked = Boolean(checkedGoals[goal]);
                  return (
                    <label
                      key={goal}
                      className="flex min-h-[48px] cursor-pointer items-start gap-3 py-3 text-sm leading-relaxed text-[#2E241E]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleGoal(goal)}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#7E9A76]"
                      />
                      <span className={checked ? 'font-medium text-[#4F6D48]' : ''}>{goal}</span>
                    </label>
                  );
                })}
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-[#C27364]/40 bg-[#F4E1DC] px-4 py-2.5 text-sm text-[#7D3A2D]"
                >
                  {error}
                </p>
              )}
              {savedNotice && !error && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#4F6D48]">
                  <Check className="h-4 w-4" />
                  Your 2027 journey is saved.
                </p>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleSaveJourney}
                  disabled={saving}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-6 py-2.5 text-sm font-medium text-[#2E241E] hover:border-[#7E9A76] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {saving ? 'Saving...' : 'Save my journey'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/memory-card')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#C27364] px-6 py-2.5 text-sm font-medium text-[#FFFDF8] hover:bg-[#AE6153]"
                >
                  Create memory card
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
