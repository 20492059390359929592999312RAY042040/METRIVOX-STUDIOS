import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, Trophy, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ACHIEVEMENTS } from '../../data/achievements';
import type { AchievementId } from '../../types/studio';
import { playAchievementChord } from '../../utils/sound';

const STORAGE_KEY = 'metrivox_discoveries_v1';

const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA',
];

type UnlockMap = Partial<Record<AchievementId, string>>;

interface DiscoveryContextValue {
  unlocked: UnlockMap;
  unlockedCount: number;
  totalCount: number;
  unlock: (id: AchievementId) => boolean;
  resetDiscoveries: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  drawerOpen: boolean;
}

const DiscoveryContext = createContext<DiscoveryContextValue | null>(null);

function loadUnlocked(): UnlockMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function DiscoveryProvider({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState<UnlockMap>(() =>
    typeof window !== 'undefined' ? loadUnlocked() : {}
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [konamiBanner, setKonamiBanner] = useState(false);
  const keyBuffer = useRef<string[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(unlocked));
    } catch {
      // ignore storage errors
    }
  }, [unlocked]);

  const unlock = useCallback(
    (id: AchievementId): boolean => {
      let newlyUnlocked = false;
      setUnlocked((prev) => {
        if (prev[id]) return prev;
        newlyUnlocked = true;
        return { ...prev, [id]: new Date().toISOString() };
      });

      if (newlyUnlocked) {
        playAchievementChord();
      }
      return newlyUnlocked;
    },
    []
  );

  const resetDiscoveries = useCallback(() => {
    setUnlocked({});
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  // Global Konami Code listener
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      keyBuffer.current = [...keyBuffer.current, event.code].slice(-KONAMI_SEQUENCE.length);
      const matched = KONAMI_SEQUENCE.every((code, idx) => keyBuffer.current[idx] === code);
      if (matched) {
        keyBuffer.current = [];
        unlock('konami_master');
        setKonamiBanner(true);
        window.setTimeout(() => setKonamiBanner(false), 9000);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [unlock]);

  // Close drawer with Escape
  useEffect(() => {
    if (!drawerOpen) return;
    function onEsc(event: KeyboardEvent) {
      if (event.key === 'Escape') setDrawerOpen(false);
    }
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [drawerOpen]);

  const unlockedCount = Object.keys(unlocked).length;

  const value = useMemo(
    () => ({
      unlocked,
      unlockedCount,
      totalCount: ACHIEVEMENTS.length,
      unlock,
      resetDiscoveries,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      drawerOpen,
    }),
    [unlocked, unlockedCount, unlock, resetDiscoveries, drawerOpen]
  );

  return (
    <DiscoveryContext.Provider value={value}>
      {children}

      {/* Konami Portal Banner */}
      <AnimatePresence>
        {konamiBanner ? (
          <motion.div
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            className="fixed top-20 left-1/2 z-[65] flex -translate-x-1/2 items-center gap-4 border border-mv-cyan/60 bg-[#0A0F1A]/95 px-5 py-3 shadow-2xl chamfer-sm"
          >
            <span className="font-mono text-xs text-mv-cyan">SECRET PORTAL</span>
            <Link
              to="/dev-room"
              onClick={() => setKonamiBanner(false)}
              className="font-display text-xs font-bold tracking-[0.06em] text-white underline underline-offset-4 hover:text-mv-cyan"
            >
              ENTER DEVELOPER ROOM &rarr;
            </Link>
            <button
              type="button"
              onClick={() => setKonamiBanner(false)}
              aria-label="Dismiss secret portal"
              className="cursor-pointer text-fg-subtle hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Discovery Vault Drawer */}
      <AnimatePresence>
        {drawerOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Metrivox Discoveries"
            className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          >
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              aria-label="Close discoveries drawer"
              className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 24, rotateX: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              style={{ transformPerspective: 1200 }}
              className="relative z-10 w-full max-w-2xl border border-line-hi bg-studio p-6 shadow-2xl sm:p-8 chamfer-corner"
            >
              <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
                <div>
                  <p className="font-mono text-xs text-mv-cyan">
                    DISCOVERY LOG &middot; {unlockedCount}/{ACHIEVEMENTS.length} UNLOCKED
                  </p>
                  <h2 className="mt-1.5 flex items-center gap-2.5 font-display text-2xl font-bold text-fg">
                    <Trophy className="h-5 w-5 text-ez-gold" aria-hidden="true" />
                    <span>Studio Discoveries</span>
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center border border-line text-fg-muted transition-colors hover:border-white hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 grid max-h-[56vh] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                {ACHIEVEMENTS.map((item) => {
                  const isUnlocked = Boolean(unlocked[item.id]);
                  return (
                    <div
                      key={item.id}
                      className={`border p-4 transition-colors ${
                        isUnlocked
                          ? 'border-mv-cyan/40 bg-panel-hi'
                          : 'border-line bg-void/60 opacity-80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-lg">{isUnlocked ? item.emoji : '🔒'}</span>
                        <span
                          className={`font-mono text-[10px] tracking-[0.06em] ${
                            isUnlocked ? 'text-mv-cyan' : 'text-fg-subtle'
                          }`}
                        >
                          {isUnlocked ? 'UNLOCKED' : 'HIDDEN'}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-base font-semibold text-fg">
                        {isUnlocked ? item.title : 'Undiscovered Secret'}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                        {isUnlocked ? item.description : item.hint}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                <Link
                  to="/dev-room"
                  onClick={() => setDrawerOpen(false)}
                  className="font-mono text-xs text-mv-cyan transition-colors hover:text-white"
                >
                  {unlocked.dev_room_entry ? 'Re-enter Developer Room →' : 'Hidden Room Locked? Explore →'}
                </Link>
                {unlockedCount > 0 ? (
                  <button
                    type="button"
                    onClick={resetDiscoveries}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-fg-subtle transition-colors hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Log</span>
                  </button>
                ) : null}
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </DiscoveryContext.Provider>
  );
}

export function useDiscovery() {
  const ctx = useContext(DiscoveryContext);
  if (!ctx) {
    throw new Error('useDiscovery must be used inside DiscoveryProvider');
  }
  return ctx;
}
