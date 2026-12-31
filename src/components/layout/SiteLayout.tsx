import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { SiteHeader } from '../navigation/SiteHeader';
import { SiteFooter } from './SiteFooter';
import { CommandSearch } from '../search/CommandSearch';
import { HamsterPeeker } from '../hamster/HamsterPeeker';
import { CursorFollower } from '../effects/CursorFollower';

export function SiteLayout() {
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useLocation();
  const isControl = pathname.startsWith('/control');

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (
        event.key === '/' &&
        !searchOpen &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement | null)?.tagName ?? '')
      ) {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  return (
    <div className="flex min-h-screen flex-col bg-void text-fg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] focus:bg-mv-cyan focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-void"
      >
        Skip to main content
      </a>

      {!isControl ? <CursorFollower /> : null}
      <SiteHeader onOpenSearch={() => setSearchOpen(true)} />
      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />

      <main id="main-content" className="relative flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {!isControl ? <HamsterPeeker /> : null}
      <SiteFooter />
    </div>
  );
}
