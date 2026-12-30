import { motion } from 'framer-motion';
import { IMAGE_ASSETS } from '../data/content.ts';

interface WelcomePageProps {
  recipientName: string | null;
  onOpenLetter: () => void;
}

export function WelcomePage({ recipientName, onOpenLetter }: WelcomePageProps) {
  return (
    <section className="flex min-h-[100svh] w-full flex-col items-center justify-center px-5 py-8 text-center sm:px-6 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="flex w-full max-w-md flex-col items-center sm:max-w-lg"
      >
        {/* Cohesive watercolor garden: baby penguin (pastel-blue scarf) holding envelope, baby panda (lavender scarf) behind */}
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
          className="relative w-full max-w-[330px] sm:max-w-[430px]"
        >
          <img
            src={IMAGE_ASSETS.welcomeGarden}
            alt="A watercolor baby penguin wearing a pastel-blue scarf holding a sealed envelope in a flower garden, with a shy baby panda wearing a lavender scarf smiling gently behind"
            referrerPolicy="no-referrer"
            className="watercolor-blend mx-auto aspect-[4/3] w-full object-contain select-none"
          />
        </motion.div>

        {recipientName && (
          <p className="font-hand mt-1 text-2xl text-[#7B6C9E] sm:text-3xl">
            For {recipientName}
          </p>
        )}

        <h1 className="font-display mt-2 text-[clamp(2.6rem,11vw,4.25rem)] leading-[1.06] font-medium tracking-[0.02em] text-[#2E241E]">
          Dear 2027
        </h1>

        <p className="mt-3 text-base font-medium leading-relaxed text-[#4E4037] sm:text-lg">
          A little letter is waiting for you.
        </p>

        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#6B5B51] sm:text-[15px]">
          A new chapter. A thousand possibilities. One beautiful beginning.
        </p>

        <button
          type="button"
          onClick={onOpenLetter}
          className="mt-8 inline-flex min-h-[56px] w-full max-w-[290px] items-center justify-center gap-2 rounded-full bg-[#C27364] px-8 py-4 text-base font-semibold text-[#FFFDF8] shadow-[0_12px_28px_rgba(194,115,100,0.28)] transition-all active:scale-[0.98] hover:bg-[#AE6153]"
        >
          Open your letter 💌
        </button>
      </motion.div>
    </section>
  );
}
