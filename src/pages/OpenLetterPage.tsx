import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Heart } from 'lucide-react';
import { IMAGE_ASSETS, NEW_YEAR_LETTER_BLOCKS, type LetterBlock } from '../data/content.ts';
import { AntiqueBookSheet } from '../components/AntiqueBookSheet.tsx';

interface OpenLetterPageProps {
  recipientName: string | null;
  onReflect: () => void;
  onExplore: () => void;
}

type Stage = 'delivering' | 'desk' | 'cracking' | 'opening' | 'reading';

function renderBlock(block: LetterBlock, text: string, idx: number, showCursor: boolean) {
  if (block.kind === 'signatureSlot') {
    return (
      <div
        key={`sig-${idx}`}
        data-signature-slot="anonymous-original"
        aria-label="Reserved space for the original handwritten signature"
        className="my-3 h-14 w-48 border-b border-dashed border-[#5B3D22]/30"
      />
    );
  }

  const cursor = showCursor ? (
    <span
      aria-hidden="true"
      className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-[#5B3D22] align-middle"
    />
  ) : null;

  if (block.kind === 'greeting') {
    return (
      <p key={idx} className="text-[31px] font-bold text-[#23150D] sm:text-[36px]">
        {text}
        {cursor}
      </p>
    );
  }

  if (block.kind === 'emphasis') {
    return (
      <p
        key={idx}
        className="text-[24px] font-bold leading-[1.42] text-[#22140C] sm:text-[28px]"
      >
        {text}
        {cursor}
      </p>
    );
  }

  if (block.kind === 'closing') {
    return (
      <p key={idx} className="pt-3 text-[23px] text-[#3A2416]/90 italic sm:text-[26px]">
        {text}
        {cursor}
      </p>
    );
  }

  if (block.kind === 'sender') {
    return (
      <p key={idx} className="text-[25px] font-semibold text-[#23150D] sm:text-[29px]">
        {text}
        {cursor}
      </p>
    );
  }

  if (block.kind === 'postscript') {
    return (
      <p key={idx} className="pt-4 text-[29px] font-bold text-[#7A352A] sm:text-[34px]">
        {text}
        {cursor}
      </p>
    );
  }

  return (
    <p key={idx}>
      {text}
      {cursor}
    </p>
  );
}

export function OpenLetterPage({
  recipientName,
  onReflect,
  onExplore,
}: OpenLetterPageProps) {
  const [stage, setStage] = useState<Stage>('delivering');
  const [charProgress, setCharProgress] = useState(0);

  const blocks = useMemo(
    () => NEW_YEAR_LETTER_BLOCKS(recipientName || undefined),
    [recipientName],
  );

  // Build cumulative character offsets for smooth handwritten reveal while preserving block styles & signature slot
  const { blockRanges, totalChars } = useMemo(() => {
    let cursor = 0;
    const ranges = blocks.map((block) => {
      const start = cursor;
      const len = block.kind === 'signatureSlot' ? 0 : block.text.length;
      cursor += len;
      return { start, end: cursor };
    });
    return { blockRanges: ranges, totalChars: cursor };
  }, [blocks]);

  const isFinished = charProgress >= totalChars;

  // Stage 1: Baby penguin walks in carrying the envelope and places it on the desk
  useEffect(() => {
    if (stage !== 'delivering') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setStage('desk'), reduced ? 450 : 2200);
    return () => window.clearTimeout(timer);
  }, [stage]);

  // Stage 3: Wax seal cracks and fades cleanly before flap lifts
  useEffect(() => {
    if (stage !== 'cracking') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setStage('opening'), reduced ? 60 : 620);
    return () => window.clearTimeout(timer);
  }, [stage]);

  // Stage 4 -> 5: 3D flap flips back and paper slides upward, then unfolds into full letter
  useEffect(() => {
    if (stage !== 'opening') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setStage('reading'), reduced ? 120 : 1380);
    return () => window.clearTimeout(timer);
  }, [stage]);

  // Gentle handwritten ink reveal on the antique book page
  useEffect(() => {
    if (stage !== 'reading') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setCharProgress(totalChars);
      return;
    }

    const timer = window.setInterval(() => {
      setCharProgress((prev) => {
        if (prev >= totalChars) {
          window.clearInterval(timer);
          return totalChars;
        }
        return Math.min(totalChars, prev + 6);
      });
    }, 24);

    return () => window.clearInterval(timer);
  }, [stage, totalChars]);

  const handleOpenEnvelope = () => {
    if (stage === 'desk') {
      setStage('cracking');
    }
  };

  const handleSkipAnimation = () => {
    setStage('reading');
    setCharProgress(totalChars);
  };

  const isEnvelopeVisible = stage === 'desk' || stage === 'cracking' || stage === 'opening';
  const isFlapOpen = stage === 'opening';

  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-3xl flex-col items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
      <AnimatePresence mode="wait">
        {/* Stage 1: Penguin delivers the envelope */}
        {stage === 'delivering' && (
          <motion.div
            key="delivering"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.45 }}
            className="flex w-full max-w-md flex-col items-center text-center"
          >
            <motion.div
              initial={{ x: -42, rotate: -2 }}
              animate={{
                x: 0,
                rotate: [0, 2.5, -2.5, 1.5, 0],
                y: [0, -6, 0, -4, 0],
              }}
              transition={{ duration: 1.9, ease: 'easeOut' }}
              className="w-full max-w-[300px] sm:max-w-[360px]"
            >
              <img
                src={IMAGE_ASSETS.penguinDelivery}
                alt="A baby watercolor penguin wearing a pastel-blue scarf carrying your envelope"
                referrerPolicy="no-referrer"
                className="watercolor-blend aspect-[4/3] w-full object-contain select-none"
              />
            </motion.div>

            <p className="font-hand mt-3 text-3xl text-[#2E241E] sm:text-4xl">
              Bringing your letter to the desk...
            </p>

            <button
              type="button"
              onClick={handleSkipAnimation}
              className="mt-5 min-h-[44px] px-4 text-xs font-medium text-[#6B5B51] underline underline-offset-4 hover:text-[#2E241E]"
            >
              Skip animation
            </button>
          </motion.div>
        )}

        {/* Stage 2-4: Layered envelope resting on watercolor wooden desk */}
        {isEnvelopeVisible && (
          <motion.div
            key="desk-scene"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -10 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full max-w-[540px] flex-col items-center text-center"
          >
            <p className="font-hand mb-4 text-3xl text-[#6187A1] sm:text-4xl">
              {stage === 'desk'
                ? recipientName
                  ? `For ${recipientName} — tap the wax seal`
                  : 'Tap the wax seal to open'
                : stage === 'cracking'
                  ? 'Breaking the seal...'
                  : 'Unfolding your letter...'}
            </p>

            {/* Wooden desk surface carrying the layered 3D envelope */}
            <div className="relative w-full overflow-hidden rounded-3xl border border-[#6E5A44]/18 bg-[#EFE3CF] p-6 shadow-[0_22px_50px_rgba(74,52,30,0.16)] sm:p-10">
              <img
                src={IMAGE_ASSETS.woodenDesk}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85 select-none"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,250,242,0.18)_0%,rgba(66,44,24,0.28)_100%)]"
              />

              {/* Settled envelope with soft desk drop shadow */}
              <motion.button
                type="button"
                onClick={handleOpenEnvelope}
                disabled={stage !== 'desk'}
                aria-label="Tap the sealed envelope to open your letter"
                initial={{ y: -24, rotate: -1.5, scale: 0.95 }}
                animate={{ y: 0, rotate: 0, scale: 1 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="envelope-stage relative mx-auto my-8 block w-full max-w-[360px] cursor-pointer focus-visible:outline-offset-4 disabled:cursor-default sm:my-10 sm:max-w-[400px]"
              >
                <div className="relative aspect-[3/2] w-full overflow-visible rounded-[4px] bg-[#E8D8BE] shadow-[0_26px_42px_rgba(44,28,14,0.34)]">
                  {/* Inside linen envelope pocket */}
                  <div className="absolute inset-0 rounded-[4px] bg-[#D5C09F]" />

                  {/* Textured letter paper sliding upward out of the envelope */}
                  <motion.div
                    animate={
                      isFlapOpen
                        ? { y: '-48%', scale: 1 }
                        : { y: '4%', scale: 0.92 }
                    }
                    transition={{
                      duration: 0.9,
                      delay: isFlapOpen ? 0.25 : 0,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute inset-x-[6%] top-[6%] bottom-[12%] z-10 flex flex-col justify-start overflow-hidden rounded-[2px] border border-[#BFA582] bg-[#F5E8CE] px-5 py-4 text-left shadow-lg"
                  >
                    <span className="font-hand text-xl font-semibold text-[#2B1B12] sm:text-2xl">
                      Dear {recipientName || 'Friend'},
                    </span>
                    <div className="mt-2 space-y-1.5 opacity-45">
                      <div className="h-1 w-4/5 rounded bg-[#7A5B3E]" />
                      <div className="h-1 w-full rounded bg-[#7A5B3E]" />
                      <div className="h-1 w-3/4 rounded bg-[#7A5B3E]" />
                      <div className="h-1 w-2/3 rounded bg-[#7A5B3E]" />
                    </div>
                  </motion.div>

                  {/* Envelope side & bottom folds */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 rounded-[4px]"
                    style={{
                      clipPath: 'polygon(0 0, 50% 52%, 0 100%)',
                      backgroundColor: '#F3E8D4',
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 rounded-[4px]"
                    style={{
                      clipPath: 'polygon(100% 0, 50% 52%, 100% 100%)',
                      backgroundColor: '#EDE0C9',
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 rounded-[4px]"
                    style={{
                      clipPath: 'polygon(0 100%, 50% 48%, 100% 100%)',
                      backgroundColor: '#F8EFE0',
                    }}
                  />

                  {/* Top hinged flap (rotates back smoothly in 3D) */}
                  <div
                    aria-hidden="true"
                    className={`envelope-flap pointer-events-none absolute inset-x-0 top-0 z-30 h-[58%] ${
                      isFlapOpen ? 'envelope-flap-open' : ''
                    }`}
                    style={{
                      clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                      backgroundColor: '#EFE2C9',
                      filter: 'drop-shadow(0 4px 5px rgba(54,34,16,0.2))',
                    }}
                  />

                  {/* Terracotta heart wax seal that cracks & fades */}
                  {stage !== 'opening' && (
                    <div
                      className={`pointer-events-none absolute top-[54%] left-1/2 z-40 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#A6594B] bg-[#C27364] text-[#F9EBE7] shadow-[0_7px_16px_rgba(92,38,28,0.4)] sm:h-16 sm:w-16 ${
                        stage === 'cracking' ? 'seal-cracking' : ''
                      }`}
                    >
                      <Heart className="h-6 w-6 fill-current" />
                      {stage === 'cracking' && (
                        <svg
                          viewBox="0 0 60 60"
                          aria-hidden="true"
                          className="absolute inset-0 h-full w-full"
                        >
                          <path
                            d="M18 10 L30 28 L25 36 L38 52"
                            fill="none"
                            stroke="#FFF5EE"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            opacity="0.9"
                          />
                        </svg>
                      )}
                    </div>
                  )}
                </div>
              </motion.button>
            </div>

            <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row">
              {stage === 'desk' && (
                <button
                  type="button"
                  onClick={handleOpenEnvelope}
                  className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-[#C27364] px-8 py-3 text-base font-semibold text-[#FFFDF8] shadow-[0_10px_24px_rgba(194,115,100,0.25)] transition-colors hover:bg-[#AE6153]"
                >
                  Open envelope
                </button>
              )}
              <button
                type="button"
                onClick={handleSkipAnimation}
                className="min-h-[44px] px-4 text-xs font-medium text-[#6B5B51] underline underline-offset-4 hover:text-[#2E241E]"
              >
                Skip animation
              </button>
            </div>
          </motion.div>
        )}

        {/* Stage 5: Unfolded handwritten antique book letter */}
        {stage === 'reading' && (
          <motion.div
            key="reading"
            initial={{ opacity: 0, y: 26, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            <div className="mb-6 text-center">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#6B5B51] uppercase">
                A Handwritten Letter · 2027
              </p>
            </div>

            <AntiqueBookSheet leftHeader="December 2026" rightHeader="Dear 2027">
              <div className="min-h-[380px] space-y-5">
                {blocks.map((block, idx) => {
                  const range = blockRanges[idx];
                  if (block.kind === 'signatureSlot') {
                    // Show reserved anonymous signature slot once closing line finishes revealing
                    if (charProgress < range.start) return null;
                    return renderBlock(block, '', idx, false);
                  }
                  if (charProgress < range.start) return null;
                  const visibleLength = Math.min(block.text.length, charProgress - range.start);
                  const visibleText = block.text.slice(0, visibleLength);
                  const isActiveBlock =
                    !isFinished && charProgress >= range.start && charProgress < range.end;
                  return renderBlock(block, visibleText, idx, isActiveBlock);
                })}
              </div>
            </AntiqueBookSheet>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              {!isFinished && (
                <button
                  type="button"
                  onClick={() => setCharProgress(totalChars)}
                  className="min-h-[48px] px-4 text-sm font-medium text-[#6B5B51] underline underline-offset-4 hover:text-[#2E241E]"
                >
                  Show full letter
                </button>
              )}
              <button
                type="button"
                onClick={onReflect}
                className="inline-flex min-h-[52px] w-full max-w-[300px] items-center justify-center gap-2 rounded-full bg-[#C27364] px-8 py-3 text-base font-semibold text-[#FFFDF8] shadow-[0_10px_24px_rgba(194,115,100,0.22)] transition-colors hover:bg-[#AE6153] sm:w-auto"
              >
                Continue gently
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onExplore}
                className="inline-flex min-h-[48px] w-full max-w-[300px] items-center justify-center rounded-full border border-[#6E5A44]/25 bg-[#FFFDF8] px-6 py-3 text-sm font-semibold text-[#2E241E] transition-colors hover:border-[#6187A1] sm:w-auto"
              >
                Explore the storybook
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
