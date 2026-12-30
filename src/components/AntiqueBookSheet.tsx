import type { ReactNode } from 'react';
import { IMAGE_ASSETS } from '../data/content.ts';

interface AntiqueBookSheetProps {
  leftHeader: string;
  rightHeader: string;
  children: ReactNode;
  className?: string;
}

export function AntiqueBookSheet({
  leftHeader,
  rightHeader,
  children,
  className = '',
}: AntiqueBookSheetProps) {
  return (
    <div className={`relative mx-auto w-full max-w-2xl sm:-rotate-[0.3deg] ${className}`}>
      {/* Torn aged parchment resting on subtle dark shadow */}
      <div className="book-page-vignette relative overflow-hidden rounded-[3px] border border-[#5B4229]/55 bg-[#E7D6B5]">
        {/* Authentic antique book page photograph */}
        <img
          src={IMAGE_ASSETS.oldBookPage}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full scale-[1.16] object-cover object-center opacity-95"
        />

        {/* Soft center warming layer so handwritten ink reads clearly across every fold */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(247,237,214,0.48)_0%,rgba(216,189,142,0.22)_62%,rgba(92,62,32,0.34)_100%)]"
        />

        {/* Subtle vertical book-spine crease on the left edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#3A2514]/30 via-[#5A3B1F]/10 to-transparent sm:w-14"
        />

        {/* Delicate aged ink margin frame */}
        <div className="relative px-7 py-10 sm:px-14 sm:py-14">
          <div className="mb-7 flex items-center justify-between border-b border-[#5B3D22]/25 pb-3 text-[11px] tracking-[0.22em] text-[#4E341D]/75 uppercase">
            <span>{leftHeader}</span>
            <span>{rightHeader}</span>
          </div>

          <div className="handwritten-ink text-[22px] leading-[1.48] sm:text-[26px] sm:leading-[1.52]">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
