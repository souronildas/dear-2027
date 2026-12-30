import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  Feather,
  Image as ImageIcon,
  Mail,
  Sparkles,
  Star,
} from 'lucide-react';
import { IMAGE_ASSETS } from '../data/content.ts';
import type { CountdownState } from '../hooks/useCountdown.ts';

interface ExplorePageProps {
  recipientName: string | null;
  countdown: CountdownState;
  onNavigate: (path: string) => void;
}

const EXPERIENCES = [
  {
    title: 'Make a Wish',
    desc: 'Add a glowing star to our shared sky and read gentle wishes left by visitors everywhere.',
    path: '/constellation',
    bg: '#EFEBF6',
    accent: '#7B6C9E',
    guide: 'Baby Panda',
    icon: Star,
  },
  {
    title: 'A Letter to My Future Self',
    desc: 'Seal your hopes, goals, and a promise — with an optional date to open it in the future.',
    path: '/future-letter',
    bg: '#F9EBEE',
    accent: '#B56E78',
    guide: 'Baby Penguin',
    icon: Feather,
  },
  {
    title: 'Little Secrets',
    desc: 'Send a warm anonymous or named New Year note using a unique shareable link.',
    path: '/secrets',
    bg: '#E3EFF7',
    accent: '#6187A1',
    guide: 'Baby Penguin',
    icon: Mail,
  },
  {
    title: 'My 2027 Journey',
    desc: 'Choose Peace, Love, Adventure, Ambition, Learning, or Fresh Start to shape your year.',
    path: '/journeys',
    bg: '#E6F2EA',
    accent: '#5B7C5E',
    guide: 'Baby Panda',
    icon: Compass,
  },
  {
    title: 'A Memory to Keep',
    desc: 'Design and download a personalized pastel PNG keepsake card with your favorite friends.',
    path: '/memory-card',
    bg: '#F7ECD4',
    accent: '#9C732B',
    guide: 'Both Friends',
    icon: ImageIcon,
  },
  {
    title: 'New Year Countdown',
    desc: 'Count down in your local timezone until pastel fireworks welcome 2027.',
    path: '/midnight',
    bg: '#F2ECE3',
    accent: '#7A5E46',
    guide: 'Both Friends',
    icon: Sparkles,
  },
];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function ExplorePage({ recipientName, countdown, onNavigate }: ExplorePageProps) {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-6 sm:py-14">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="mx-auto max-w-lg text-center">
          <div className="mx-auto mb-3 flex items-center justify-center gap-3">
            <img
              src={IMAGE_ASSETS.welcomeGarden}
              alt="Baby penguin in a pastel-blue scarf and baby panda in a lavender scarf in the storybook garden"
              referrerPolicy="no-referrer"
              className="watercolor-blend h-32 w-auto object-contain select-none sm:h-40"
            />
          </div>
          <p className="font-hand text-3xl text-[#7B6C9E] sm:text-4xl">
            {recipientName ? `Explore the storybook, ${recipientName}` : 'Explore the storybook'}
          </p>
          <h1 className="font-display mt-1 text-3xl text-[#2E241E] sm:text-5xl">
            Little chapters for 2027
          </h1>

          {!countdown.isPastMidnight ? (
            <p className="tabular-nums mt-4 text-sm font-medium text-[#6B5B51]">
              {pad(countdown.days)}d · {pad(countdown.hours)}h · {pad(countdown.minutes)}m ·{' '}
              {pad(countdown.seconds)}s until 2027
            </p>
          ) : (
            <p className="mt-4 text-sm font-semibold text-[#C27364]">
              Happy New Year 2027 — your new chapter has begun.
            </p>
          )}
        </div>

        {/* Mobile-first storybook experience cards */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EXPERIENCES.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                style={{ backgroundColor: item.bg }}
                className="flex min-h-[180px] flex-col justify-between rounded-2xl border border-[#6E5A44]/10 p-6 text-left shadow-[0_6px_18px_rgba(74,52,30,0.05)] transition-transform active:scale-[0.98] hover:-translate-y-0.5"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <span
                      style={{ color: item.accent }}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/80"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-[11px] font-semibold tracking-[0.1em] text-[#6B5B51]/85 uppercase">
                      {item.guide}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl text-[#2E241E]">{item.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#574940]">{item.desc}</p>
                </div>

                <span
                  style={{ color: item.accent }}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold"
                >
                  Open chapter
                  <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Final Closing Scene with both characters together */}
        <section className="storybook-card mt-16 overflow-hidden rounded-3xl px-6 py-10 text-center sm:px-10 sm:py-14">
          <div className="mx-auto w-full max-w-[340px] sm:max-w-[400px]">
            <img
              src={IMAGE_ASSETS.closingFarewell}
              alt="The watercolor baby penguin in a pastel-blue scarf holding an envelope beside the baby panda in a lavender scarf waving warmly goodbye"
              referrerPolicy="no-referrer"
              className="watercolor-blend mx-auto aspect-[4/3] w-full object-contain select-none"
            />
          </div>

          <p className="font-display mx-auto mt-4 max-w-xl text-xl leading-relaxed text-[#2E241E] sm:text-2xl">
            Here&apos;s to the stories you haven&apos;t lived yet, the people you haven&apos;t met yet, and the beautiful surprises waiting for you.
          </p>

          <button
            type="button"
            onClick={() => onNavigate('/memory-card')}
            className="mt-7 inline-flex min-h-[54px] w-full max-w-[310px] items-center justify-center gap-2 rounded-full bg-[#C27364] px-8 py-3.5 text-base font-semibold text-[#FFFDF8] shadow-[0_12px_28px_rgba(194,115,100,0.24)] transition-colors hover:bg-[#AE6153] sm:w-auto"
          >
            Create My 2027 Memory Card
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="font-hand mt-5 text-2xl text-[#6B5B51] sm:text-3xl">
            May your next chapter be a beautiful one.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-sm text-[#6B5B51]">
            <button
              type="button"
              onClick={() => onNavigate('/letter')}
              className="min-h-[44px] underline underline-offset-4 hover:text-[#2E241E]"
            >
              Re-read your letter
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate('/reflect')}
              className="min-h-[44px] underline underline-offset-4 hover:text-[#2E241E]"
            >
              Open personal reflection
            </button>
          </div>
        </section>
      </motion.div>
    </div>
  );
}
