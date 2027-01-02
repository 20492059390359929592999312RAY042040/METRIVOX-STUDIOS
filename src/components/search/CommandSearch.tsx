import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CornerDownLeft, Search, Sparkles, X } from 'lucide-react';
import { PROJECTS } from '../../data/projects';
import { useDiscovery } from '../easter-eggs/DiscoveryProvider';

interface SearchEntry {
  id: string;
  label: string;
  subtitle: string;
  category: string;
  path: string;
  keywords: string;
  accent?: string;
  secret?: boolean;
}

const BASE_ENTRIES: SearchEntry[] = [
  ...PROJECTS.map((project) => ({
    id: project.slug,
    label: project.name,
    subtitle: project.shortTagline,
    category: project.category,
    path: `/projects/${project.slug}`,
    keywords: `${project.name} ${project.category} ${project.description} ${project.status}`.toLowerCase(),
    accent: project.accent,
  })),
  {
    id: 'page-universe',
    label: '3D Project Universe',
    subtitle: 'Interactive orbital constellation of all five projects',
    category: 'Experience',
    path: '/universe',
    keywords: '3d universe galaxy orbit threejs interactive constellation explore',
    accent: '#22D3EE',
  },
  {
    id: 'page-about',
    label: 'About Studio & Founder',
    subtitle: 'Identity, principles, official lineup, and founder profile',
    category: 'About',
    path: '/about',
    keywords: 'about founder metrivox studio philosophy principles values team independent',
  },
  {
    id: 'page-projects',
    label: 'All Projects',
    subtitle: 'Filterable directory of official studio releases',
    category: 'Directory',
    path: '/projects',
    keywords: 'projects portfolio catalog directory games software tools',
  },
  {
    id: 'page-signal',
    label: 'The Metrivox Signal',
    subtitle: 'Live studio status, music pick, mailbox, and shared hamster',
    category: 'Live',
    path: '/signal',
    keywords: 'signal live status mailbox hamster music rgb updates',
    accent: '#38BDF8',
  },
  {
    id: 'page-journal',
    label: 'Journal',
    subtitle: 'Upcoming dispatches and studio mood wall',
    category: 'Coming Soon',
    path: '/journal',
    keywords: 'journal news updates blog coming soon announcements',
  },
  {
    id: 'page-contact',
    label: 'Contact',
    subtitle: 'Validated message draft and studio correspondence',
    category: 'Studio',
    path: '/contact',
    keywords: 'contact email message reach out inquiry',
  },
];

const SECRET_ENTRY: SearchEntry = {
  id: 'secret-dev-room',
  label: 'Developer Room',
  subtitle: 'Hidden sandbox terminal, trophy vault & particle toy',
  category: 'Secret Discovery',
  path: '/dev-room',
  keywords: 'secret hidden dev room developer console easter egg terminal konami',
  accent: '#F5C469',
  secret: true,
};

const BULLETIN_ENTRY: SearchEntry = {
  id: 'secret-bulletin-board',
  label: 'Bulletin Board',
  subtitle: 'Interactive corkboard with draggable pins, photos & red yarn',
  category: 'Back Room',
  path: '/bulletin',
  keywords: 'board bulletin cork corkboard detective pin yarn string clues notes',
  accent: '#DC2626',
  secret: true,
};

const DEEP_SPACE_ENTRY: SearchEntry = {
  id: 'secret-deep-space',
  label: 'Milky Way Star Atlas',
  subtitle: '3D Earth, full solar system, Milky Way & 20 constellations',
  category: 'Star Atlas',
  path: '/deep-space',
  keywords: 'earth milky way cosmos stars constellation constellations galaxy deep space atlas night sky nebula saturn planets',
  accent: '#7DD3FC',
  secret: true,
};

interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
}

export function CommandSearch({ open, onClose }: CommandSearchProps) {
  const navigate = useNavigate();
  const { unlock } = useDiscovery();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const normalized = query.trim().toLowerCase();
  const triggersSecret =
    normalized.includes('secret') ||
    normalized.includes('dev') ||
    normalized.includes('room') ||
    normalized.includes('easter') ||
    normalized.includes('konami');

  const triggersBulletin =
    normalized.includes('board') ||
    normalized.includes('bulletin') ||
    normalized.includes('cork') ||
    normalized.includes('detective') ||
    normalized.includes('clue') ||
    normalized.includes('yarn') ||
    normalized.includes('pin');

  const triggersCosmos =
    normalized.includes('cosmos') ||
    normalized.includes('constellation') ||
    normalized.includes('star') ||
    normalized.includes('galaxy') ||
    normalized.includes('deep space') ||
    normalized.includes('night sky') ||
    normalized.includes('atlas');

  const results = useMemo(() => {
    const extras: SearchEntry[] = [];
    if (triggersSecret) extras.push(SECRET_ENTRY);
    if (triggersBulletin) extras.push(BULLETIN_ENTRY);
    if (triggersCosmos) extras.push(DEEP_SPACE_ENTRY);
    const list = extras.length ? [...extras, ...BASE_ENTRIES] : BASE_ENTRIES;
    if (!normalized) return BASE_ENTRIES.slice(0, 7);
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(normalized) ||
        item.subtitle.toLowerCase().includes(normalized) ||
        item.keywords.includes(normalized)
    );
  }, [normalized, triggersSecret, triggersBulletin, triggersCosmos]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (open && triggersSecret) {
      unlock('search_sleuth');
    }
  }, [open, triggersSecret, unlock]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) =>
          results.length ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (event.key === 'Enter' && results[activeIndex]) {
        event.preventDefault();
        handleSelect(results[activeIndex]);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function handleSelect(entry: SearchEntry) {
    onClose();
    navigate(entry.path);
  }

  return (
    <AnimatePresence>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search Metrivox Studios"
          className="fixed inset-0 z-[85] flex items-start justify-center px-4 pt-[12vh] sm:pt-[15vh]"
          style={{ perspective: '1400px' }}
        >
          {/* Dimmed & Blurred Backdrop */}
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            aria-label="Close search"
            className="absolute inset-0 cursor-default bg-[#030508]/80 backdrop-blur-md"
          />

          {/* 3D Perspective Pop-Out Search Panel */}
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.65,
              rotateX: -24,
              rotateY: 8,
              y: -80,
              x: 100,
              z: -240,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              rotateX: 0,
              rotateY: 0,
              y: 0,
              x: 0,
              z: 0,
            }}
            exit={{
              opacity: 0,
              scale: 0.72,
              rotateX: -18,
              y: -50,
              z: -160,
            }}
            transition={{
              type: 'spring',
              stiffness: 340,
              damping: 26,
              mass: 0.85,
            }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative z-10 w-full max-w-2xl overflow-hidden border border-mv-cyan/50 bg-[#041856] shadow-[0_40px_120px_rgba(0,10,48,0.88),0_0_60px_rgba(56,189,248,0.18)] chamfer-corner"
          >
            {/* Electric Blue -> Cyan Top Accent Bar */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full"
              style={{
                background: 'linear-gradient(90deg, #2563EB 0%, #06B6D4 55%, #22D3EE 100%)',
              }}
            />

            {/* Input Row */}
            <div className="flex items-center gap-3 border-b border-line px-5 py-4 sm:px-6">
              <Search className="h-5 w-5 shrink-0 text-mv-cyan" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects, universe, studio… (or try a secret)"
                aria-label="Search query"
                className="w-full bg-transparent font-sans text-base text-fg placeholder:text-fg-subtle focus:outline-none sm:text-lg"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border border-line text-fg-muted transition-colors hover:border-white hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Staggered Animated Results */}
            <div className="max-h-[52vh] overflow-y-auto p-3 sm:p-4">
              {results.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="font-display text-lg font-semibold text-fg">
                    No matching signal found.
                  </p>
                  <p className="mt-1.5 text-xs text-fg-subtle">
                    Try searching for EZBible, Wachita, ASPEN, Overtime Tools, or “secret”.
                  </p>
                </div>
              ) : (
                <ul role="listbox" className="space-y-1">
                  {results.map((entry, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <motion.li
                        key={entry.id}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.03, duration: 0.22 }}
                      >
                        <button
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => handleSelect(entry)}
                          className={`group flex w-full cursor-pointer items-center justify-between gap-4 border px-4 py-3 text-left transition-all duration-150 ${
                            isActive
                              ? 'border-mv-cyan/45 bg-panel-hi translate-x-1'
                              : 'border-transparent hover:bg-panel'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span
                              className="inline-block h-2.5 w-2.5 shrink-0"
                              style={{ backgroundColor: entry.accent ?? '#697489' }}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate font-display text-sm font-bold text-fg sm:text-base">
                                  {entry.label}
                                </span>
                                {entry.secret ? (
                                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-ez-gold" aria-hidden="true" />
                                ) : null}
                              </div>
                              <p className="truncate text-xs text-fg-muted">{entry.subtitle}</p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <span className="hidden font-mono text-[10px] tracking-[0.06em] text-fg-subtle sm:inline">
                              {entry.category}
                            </span>
                            {isActive ? (
                              <CornerDownLeft className="h-4 w-4 text-mv-cyan" aria-hidden="true" />
                            ) : (
                              <ArrowRight className="h-4 w-4 text-fg-subtle opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                            )}
                          </div>
                        </button>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer Hints */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 font-mono text-[11px] text-fg-subtle">
              <span>↑↓ Navigate &middot; Enter Select &middot; Esc Close</span>
              <span className="text-mv-cyan/80">Metrivox Command</span>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
