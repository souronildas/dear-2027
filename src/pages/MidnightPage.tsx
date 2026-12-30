import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { IMAGE_ASSETS } from '../data/content.ts';
import { FireworksCanvas } from '../components/FireworksCanvas.tsx';
import type { CountdownState } from '../hooks/useCountdown.ts';

interface MidnightPageProps {
  recipientName: string | null;
  countdown: CountdownState;
  onNavigate: (path: string) => void;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function MidnightPage({ recipientName, countdown, onNavigate }: MidnightPageProps) {
  const [previewCelebration, setPreviewCelebration] = useState(false);
  const celebrating = countdown.isPastMidnight || previewCelebration;

  return (
    <div className="relative flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center overflow-hidden bg-[#1D1833] px-5 py-14 text-center text-[#F6F0E7]">
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src={celebrating ? IMAGE_ASSETS.celebration : IMAGE_ASSETS.heroSky}
          alt={
            celebrating
              ? 'Baby penguin and baby panda celebrating New Year 2027 beneath gentle pastel watercolor fireworks and confetti'
              : 'Star-filled twilight sky awaiting midnight'
          }
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover transition-opacity duration-1000 ${
            celebrating ? 'opacity-55' : 'opacity-45'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1D1833]/55 via-[#1D1833]/40 to-[#1D1833]/88" />
      </div>

      <FireworksCanvas active={celebrating} />

      <motion.div
        key={celebrating ? 'celebrate' : 'waiting'}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 mx-auto max-w-3xl"
      >
        {celebrating ? (
          <>
            <div className="mx-auto mb-5 w-full max-w-[360px] overflow-hidden rounded-3xl border border-[#E6C77A]/35 bg-[#FAF4E8]/95 p-2 shadow-[0_18px_48px_rgba(12,8,24,0.45)] sm:max-w-[440px]">
              <img
                src={IMAGE_ASSETS.celebration}
                alt="Baby penguin in a pastel-blue scarf and baby panda in a lavender scarf celebrating 2027 under soft pastel fireworks and confetti"
                referrerPolicy="no-referrer"
                className="aspect-[16/9] w-full rounded-2xl object-cover select-none"
              />
            </div>

            <p className="font-hand text-3xl text-[#E6C77A] sm:text-4xl">
              {recipientName ? `Welcome to 2027, ${recipientName}` : 'The new chapter has arrived'}
            </p>
            <h1 className="font-display mt-2 text-[clamp(2.4rem,9vw,4.75rem)] leading-[1.04] font-medium tracking-[0.03em] text-[#FFFFFF]">
              Happy New Year
              <span className="mt-1 block text-[#E6C77A]">2027</span>
            </h1>
            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-[#F6F0E7]/90 sm:text-lg">
              May this new chapter feel softer on your heart, bolder in your dreams, and filled with little surprises worth remembering.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onNavigate('/memory-card')}
                className="inline-flex min-h-[52px] w-full max-w-[290px] items-center justify-center gap-2 rounded-full bg-[#E6C77A] px-7 py-3 text-sm font-semibold text-[#1D1833] hover:bg-[#F2DA9C] sm:w-auto"
              >
                Create My 2027 Memory Card
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/constellation')}
                className="inline-flex min-h-[48px] w-full max-w-[290px] items-center justify-center rounded-full border border-[#F6F0E7]/35 px-7 py-3 text-sm font-medium text-[#F6F0E7] hover:border-[#E6C77A] sm:w-auto"
              >
                Make a Wish
              </button>
            </div>

            {!countdown.isPastMidnight && (
              <button
                type="button"
                onClick={() => setPreviewCelebration(false)}
                className="mt-7 min-h-[44px] text-xs text-[#F6F0E7]/70 underline underline-offset-4 hover:text-[#E6C77A]"
              >
                Return to live countdown
              </button>
            )}
          </>
        ) : (
          <>
            <p className="text-xs font-semibold tracking-[0.22em] text-[#E6C77A] uppercase">
              New Year Countdown
            </p>
            <h1 className="font-display mt-3 text-3xl text-[#FFFFFF] sm:text-5xl">
              Waiting for 2027 to begin
            </h1>

            <div className="mt-9 grid grid-cols-4 gap-2 border-y border-[#E6C77A]/25 py-6 sm:gap-8">
              {[
                { value: pad(countdown.days), label: 'Days' },
                { value: pad(countdown.hours), label: 'Hours' },
                { value: pad(countdown.minutes), label: 'Minutes' },
                { value: pad(countdown.seconds), label: 'Seconds' },
              ].map((u) => (
                <div key={u.label}>
                  <span className="font-display tabular-nums text-[clamp(1.75rem,6vw,3.5rem)] leading-none text-[#E6C77A]">
                    {u.value}
                  </span>
                  <span className="mt-2 block text-[11px] tracking-[0.12em] text-[#F6F0E7]/75 uppercase">
                    {u.label}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs text-[#F6F0E7]/65">
              {countdown.timeZone} · Switches to celebration automatically at midnight
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setPreviewCelebration(true)}
                className="inline-flex min-h-[52px] w-full max-w-[290px] items-center justify-center rounded-full bg-[#E6C77A] px-8 py-3 text-sm font-semibold text-[#1D1833] hover:bg-[#F2DA9C] sm:w-auto"
              >
                Preview celebration
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/memory-card')}
                className="inline-flex min-h-[48px] w-full max-w-[290px] items-center justify-center rounded-full border border-[#F6F0E7]/30 px-7 py-3 text-sm font-medium text-[#F6F0E7] hover:border-[#E6C77A] sm:w-auto"
              >
                Create a memory card
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
