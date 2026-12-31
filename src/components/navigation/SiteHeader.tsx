import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Search, X } from 'lucide-react';
import { BrandMark } from '../shared/BrandMark';
import { STUDIO_CONFIG } from '../../config/studio';
import { useArcade } from '../arcade/ArcadeContext';
import { playHoverTick } from '../../utils/sound';

const NAV_ITEMS = [
  { to: '/projects', label: 'Projects', end: false },
  { to: '/signal', label: 'Signal', end: false },
  { to: '/universe', label: 'Universe', end: false },
  { to: '/studio', label: 'Studio', end: false },
  { to: '/journal', label: 'Journal', end: false },
];

interface SiteHeaderProps {
  onOpenSearch: () => void;
}

export function SiteHeader({ onOpenSearch }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoBounce, setLogoBounce] = useState(false);
  const { pathname } = useLocation();
  const { registerLogoClick, registerContactClick, resetSequence } = useArcade();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  function handleLogoClick(event: React.MouseEvent<HTMLAnchorElement>) {
    // Playful tactile logo reaction (subtle bounce only — zero sequence counters or hints)
    setLogoBounce(true);
    window.setTimeout(() => setLogoBounce(false), 260);
    registerLogoClick();
    // Stay on current page if already on '/' so repeated clicks feel snappy and natural
    if (pathname === '/') {
      event.preventDefault();
    }
  }

  function handleContactClick(event: React.MouseEvent<HTMLAnchorElement>) {
    const intercepted = registerContactClick();
    if (intercepted) {
      event.preventDefault();
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-[#030e2c]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[70px] max-w-[1380px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-10">
        {/* Zone 1: Official Metrivox Studios Logo */}
        <Link
          to="/"
          onClick={handleLogoClick}
          onMouseEnter={playHoverTick}
          className="group inline-flex shrink-0 items-center gap-3 whitespace-nowrap text-white"
          aria-label="Metrivox Studios home"
        >
          <motion.span
            animate={logoBounce ? { scale: [1, 0.88, 1.09, 1], rotate: [0, -6, 4, 0] } : { scale: 1, rotate: 0 }}
            transition={{ duration: 0.28 }}
            className="inline-flex shrink-0"
          >
            <BrandMark size={38} />
          </motion.span>
          <span className="anton-display text-xl tracking-[0.02em] whitespace-nowrap">
            {STUDIO_CONFIG.name}
          </span>
        </Link>

        {/* Zone 2: Clean Editorial Primary Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-7 lg:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={resetSequence}
              onMouseEnter={playHoverTick}
              className={({ isActive }) =>
                `nav-slide-link shrink-0 whitespace-nowrap font-mono text-[12px] font-medium uppercase tracking-[0.1em] transition-colors duration-150 ${
                  isActive ? 'text-white' : 'text-fg-muted hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Search + Contact */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              resetSequence();
              onOpenSearch();
            }}
            onMouseEnter={playHoverTick}
            aria-label="Open search"
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 border border-line bg-[#06184c] px-3.5 font-mono text-[11px] uppercase tracking-[0.08em] text-fg-muted transition-colors hover:border-mv-cyan hover:text-white"
          >
            <Search className="h-3.5 w-3.5 text-mv-cyan" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden border border-line px-1.5 py-0.5 font-mono text-[10px] text-fg-subtle sm:inline">
              ⌘K
            </kbd>
          </button>

          <Link
            to="/contact"
            onClick={handleContactClick}
            onMouseEnter={playHoverTick}
            className="hidden h-10 shrink-0 items-center justify-center whitespace-nowrap bg-white px-5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#030e2c] transition-colors hover:bg-mv-cyan lg:inline-flex"
          >
            Contact
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-line bg-[#06184c] text-white transition-colors hover:border-mv-cyan lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="border-t border-line bg-[#030e2c] lg:hidden"
          >
            <div className="mx-auto flex max-w-[1380px] flex-col divide-y divide-line px-5 py-2">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={resetSequence}
                  className={({ isActive }) =>
                    `flex h-12 items-center justify-between font-mono text-xs uppercase tracking-[0.1em] ${
                      isActive ? 'text-mv-cyan' : 'text-white'
                    }`
                  }
                >
                  <span>{item.label}</span>
                  <span className="text-fg-subtle">&rarr;</span>
                </NavLink>
              ))}
              <div className="py-4">
                <Link
                  to="/contact"
                  onClick={handleContactClick}
                  className="flex h-11 w-full items-center justify-center bg-white font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#030e2c] hover:bg-mv-cyan"
                >
                  Contact
                </Link>
              </div>
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
