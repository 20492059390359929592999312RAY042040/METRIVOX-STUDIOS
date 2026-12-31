import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface ArcadeContextValue {
  isOpen: boolean;
  isLaunching: boolean;
  registerLogoClick: () => void;
  registerContactClick: () => boolean;
  resetSequence: () => void;
  openArcade: () => void;
  closeArcade: () => void;
}

const ArcadeContext = createContext<ArcadeContextValue | null>(null);

const LOGO_WINDOW_MS = 5000;
const CONTACT_WINDOW_MS = 4500;
const REQUIRED_LOGO_CLICKS = 5;
const REQUIRED_CONTACT_CLICKS = 2;

export function ArcadeProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);

  // Silent internal state machine — zero visual indicators, zero logs, zero hints.
  const logoClicksRef = useRef<number[]>([]);
  const logoArmedAtRef = useRef<number | null>(null);
  const contactClicksRef = useRef<number>(0);
  const launchTimerRef = useRef<number | null>(null);

  const resetSequence = useCallback(() => {
    logoClicksRef.current = [];
    logoArmedAtRef.current = null;
    contactClicksRef.current = 0;
  }, []);

  const triggerLaunch = useCallback(() => {
    resetSequence();
    setIsLaunching(true);
    if (launchTimerRef.current) window.clearTimeout(launchTimerRef.current);
    launchTimerRef.current = window.setTimeout(() => {
      setIsLaunching(false);
      setIsOpen(true);
    }, 950);
  }, [resetSequence]);

  const registerLogoClick = useCallback(() => {
    const now = Date.now();
    // If contact was already partially clicked, clicking logo restarts cleanly at 1.
    if (contactClicksRef.current > 0) {
      contactClicksRef.current = 0;
      logoArmedAtRef.current = null;
      logoClicksRef.current = [now];
      return;
    }
    const recent = logoClicksRef.current.filter((t) => now - t < LOGO_WINDOW_MS);
    recent.push(now);
    if (recent.length > REQUIRED_LOGO_CLICKS) {
      recent.shift();
    }
    logoClicksRef.current = recent;
    if (recent.length === REQUIRED_LOGO_CLICKS) {
      logoArmedAtRef.current = now;
      contactClicksRef.current = 0;
    } else {
      logoArmedAtRef.current = null;
    }
  }, []);

  /**
   * Returns true ONLY when the exact 5× Logo -> 2× Contact sequence completes
   * (so the caller can prevent normal Contact navigation and launch the game).
   */
  const registerContactClick = useCallback((): boolean => {
    const now = Date.now();
    if (
      logoArmedAtRef.current !== null &&
      now - logoArmedAtRef.current < CONTACT_WINDOW_MS
    ) {
      contactClicksRef.current += 1;
      logoArmedAtRef.current = now;
      if (contactClicksRef.current >= REQUIRED_CONTACT_CLICKS) {
        triggerLaunch();
        return true;
      }
      // First contact click after 5× logo: allow staying put without breaking sequence
      return true;
    }
    resetSequence();
    return false;
  }, [resetSequence, triggerLaunch]);

  const openArcade = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeArcade = useCallback(() => {
    setIsOpen(false);
    setIsLaunching(false);
    resetSequence();
  }, [resetSequence]);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current) window.clearTimeout(launchTimerRef.current);
    };
  }, []);

  return (
    <ArcadeContext.Provider
      value={{
        isOpen,
        isLaunching,
        registerLogoClick,
        registerContactClick,
        resetSequence,
        openArcade,
        closeArcade,
      }}
    >
      {children}

      {/* Spectacular silent transition curtain when sequence activates */}
      <AnimatePresence>
        {isLaunching ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-[#013296]"
          >
            <motion.div
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: 28, opacity: 1 }}
              transition={{ duration: 0.85, ease: [0.7, 0, 0.2, 1] }}
              className="h-12 w-12 bg-[#02091c]"
            />
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: [0.8, 1.06, 1], opacity: 1 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute flex flex-col items-center gap-4 text-center"
            >
              <img
                src="/assets/aistudio/l__2__bb2fe69f.png"
                alt=""
                className="h-24 w-24 object-cover ring-2 ring-white/40"
              />
              <span className="anton-display text-4xl tracking-wide text-white sm:text-6xl">
                WAVE RUNNER
              </span>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </ArcadeContext.Provider>
  );
}

export function useArcade() {
  const ctx = useContext(ArcadeContext);
  if (!ctx) throw new Error('useArcade must be used inside ArcadeProvider');
  return ctx;
}
