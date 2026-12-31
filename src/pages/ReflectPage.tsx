import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Lock } from 'lucide-react';
import { IMAGE_ASSETS } from '../data/content.ts';
import type { StorageResult } from '../utils/storage.ts';
import type { ReflectionNotes } from '../types/index.ts';

interface ReflectPageProps {
  notes: ReflectionNotes;
  onChangeNotes: (next: ReflectionNotes) => StorageResult;
  onContinue: () => void;
}

const PROMPTS: {
  key: keyof ReflectionNotes;
  num: string;
  label: string;
  placeholder: string;
}[] = [
  {
    key: 'beautiful',
    num: '01',
    label: 'Something beautiful I experienced',
    placeholder: 'A warm afternoon, a laugh you almost forgot, or a quiet moment of relief...',
  },
  {
    key: 'learned',
    num: '02',
    label: 'Something I learned',
    placeholder: 'A gentle truth about yourself, others, or what really matters...',
  },
  {
    key: 'leaveBehind',
    num: '03',
    label: 'Something I want to leave behind',
    placeholder: 'A heavy worry, an unfair expectation, or a chapter that is done...',
  },
  {
    key: 'hopeFor2027',
    num: '04',
    label: 'Something I hope for in 2027',
    placeholder: 'A feeling, a beginning, or something kind you wish for yourself...',
  },
];

export function ReflectPage({ notes, onChangeNotes, onContinue }: ReflectPageProps) {
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleFieldChange = (key: keyof ReflectionNotes, value: string) => {
    setSavedNotice(false);
    const result = onChangeNotes({ ...notes, [key]: value });
    if (!result.ok) {
      setSaveError(result.error);
    } else {
      setSaveError(null);
    }
  };

  const handleSave = () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    setSavedNotice(false);
    const result = onChangeNotes({ ...notes });
    if (result.ok) {
      setSavedNotice(true);
    } else {
      setSaveError(result.error);
    }
    setSaving(false);
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-10 sm:px-6 sm:py-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        {/* Baby panda wearing soft lavender scarf */}
        <div className="mx-auto mb-5 w-60 sm:w-72">
          <img
            src={IMAGE_ASSETS.pandaLavender}
            alt="A gentle watercolor baby panda wearing a soft lavender scarf beside a teacup and open journal"
            referrerPolicy="no-referrer"
            className="watercolor-blend aspect-[4/3] w-full object-contain select-none"
          />
        </div>

        <div className="text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#7B6C9E] uppercase">
            Optional Reflection · 2026
          </p>
          <h1 className="font-display mt-2 text-3xl text-[#2E241E] sm:text-4xl">
            A little moment with yourself.
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#6B5B51] sm:text-base">
            Before stepping into another year, perhaps take a moment to appreciate how far you&apos;ve come.
          </p>
        </div>

        <div className="storybook-card mt-8 space-y-6 rounded-2xl p-5 sm:p-8">
          {PROMPTS.map((prompt) => (
            <div key={prompt.key} className="space-y-2">
              <label
                htmlFor={prompt.key}
                className="flex items-baseline gap-2.5 text-base font-medium text-[#2E241E]"
              >
                <span className="font-display tabular-nums text-sm text-[#7B6C9E]">
                  {prompt.num}
                </span>
                <span className="font-display text-lg sm:text-xl">{prompt.label}</span>
              </label>
              <textarea
                id={prompt.key}
                rows={3}
                maxLength={500}
                value={notes[prompt.key]}
                onChange={(e) => handleFieldChange(prompt.key, e.target.value)}
                placeholder={prompt.placeholder}
                className="w-full resize-none rounded-xl border border-[#C5B8DC]/50 bg-[#FAF4E8]/70 px-4 py-3 text-base leading-relaxed text-[#2E241E] placeholder:text-[#6B5B51]/55 focus:border-[#7B6C9E] focus:bg-[#FFFDF8]"
              />
            </div>
          ))}

          <div className="flex items-start gap-2 pt-1 text-xs leading-relaxed text-[#6B5B51]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7B6C9E]" />
            <span>
              Your personal reflections are completely private and stay only on this device — never published or shared.
            </span>
          </div>
        </div>

        {saveError && (
          <p
            role="alert"
            className="mt-5 rounded-2xl border border-[#C27364]/40 bg-[#F4E1DC] px-5 py-3.5 text-sm text-[#7D3A2D]"
          >
            {saveError}
          </p>
        )}

        {savedNotice && !saveError && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#BFE0CA] bg-[#E6F2EA] px-5 py-4 text-sm text-[#3F5C43] sm:flex-row"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <Check className="h-4 w-4" />
              Saved quietly on this device.
            </span>
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#6E9172] px-5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#5B7C5E]"
            >
              Explore the storybook
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>
        )}

        <div className="mt-8 flex flex-col-reverse items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex min-h-[50px] w-full items-center justify-center rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-7 py-3 text-sm font-semibold text-[#6B5B51] transition-colors hover:text-[#2E241E] sm:w-auto"
          >
            Maybe Later
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#7B6C9E] px-8 py-3 text-base font-semibold text-[#FFFDF8] shadow-[0_10px_24px_rgba(123,108,158,0.24)] transition-colors hover:bg-[#66588A] disabled:opacity-60 sm:w-auto"
          >
            {saving ? 'Saving...' : 'Save My Reflection'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
