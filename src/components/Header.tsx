import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { RoutePath } from '../types/index.ts';

interface HeaderProps {
  currentPath: RoutePath;
  onNavigate: (path: string) => void;
}

const NAV_LINKS: { label: string; path: RoutePath }[] = [
  { label: 'Explore', path: '/explore' },
  { label: 'Make a Wish', path: '/constellation' },
  { label: 'Future Letter', path: '/future-letter' },
  { label: 'Little Secrets', path: '/secrets' },
  { label: 'My Journey', path: '/journeys' },
];

export function Header({ currentPath, onNavigate }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleGo = (path: string) => {
    setMenuOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#6E5A44]/12 bg-[#FAF4E8]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
        <button
          type="button"
          onClick={() => handleGo('/')}
          className="font-display min-h-[44px] shrink-0 whitespace-nowrap text-lg tracking-[0.06em] text-[#2E241E] transition-colors hover:text-[#C27364]"
        >
          Dear 2027
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm text-[#6B5B51] md:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = currentPath === link.path;
            return (
              <button
                key={link.path}
                type="button"
                onClick={() => handleGo(link.path)}
                className={`min-h-[44px] shrink-0 whitespace-nowrap border-b-2 px-0.5 transition-colors ${
                  active
                    ? 'border-[#C27364] font-medium text-[#2E241E]'
                    : 'border-transparent hover:text-[#2E241E]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => handleGo('/memory-card')}
            className="hidden min-h-[40px] shrink-0 whitespace-nowrap rounded-full bg-[#C27364] px-4 py-2 text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-[#AE6153] sm:inline-flex sm:items-center"
          >
            Memory Card
          </button>

          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#2E241E] transition-colors hover:bg-[#EFE4D1] md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            aria-label="Mobile navigation"
            className="border-t border-[#6E5A44]/12 bg-[#FAF4E8] px-5 py-4 shadow-lg md:hidden"
          >
            <div className="flex flex-col">
              {[
                { label: 'Your Letter', path: '/letter' as RoutePath },
                { label: 'Optional Reflection', path: '/reflect' as RoutePath },
                ...NAV_LINKS,
                { label: 'Midnight Celebration', path: '/midnight' as RoutePath },
              ].map((link) => {
                const active = currentPath === link.path;
                return (
                  <button
                    key={link.path}
                    type="button"
                    onClick={() => handleGo(link.path)}
                    className={`flex min-h-[48px] items-center border-b border-[#6E5A44]/10 text-left text-base ${
                      active ? 'font-medium text-[#C27364]' : 'text-[#2E241E]'
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleGo('/memory-card')}
                className="mt-4 flex min-h-[48px] items-center justify-center rounded-full bg-[#C27364] px-6 text-sm font-medium text-[#FFFDF8]"
              >
                Create Memory Card
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
