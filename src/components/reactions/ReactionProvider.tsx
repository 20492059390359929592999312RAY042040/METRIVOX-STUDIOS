import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { playClickPulse } from '../../utils/sound';

const DEFAULT_EMOJIS = ['❤️', '👏', '💯', '✨', '🔥', '🙌', '🎉'];

interface FloatingEmoji {
  id: number;
  emoji: string;
  startX: number; // vw %
  driftX: number; // px
  duration: number;
  delay: number;
  scale: number;
  rotateStart: number;
  rotateEnd: number;
}

interface ToastPayload {
  id: number;
  message: string;
  sublabel?: string;
  accent?: string;
}

interface ReactionOptions {
  emojis?: string[];
  count?: number;
  sublabel?: string;
  accent?: string;
  silent?: boolean;
}

interface ReactionContextValue {
  triggerReaction: (message: string, options?: ReactionOptions) => void;
  triggerStorm: () => void;
}

const ReactionContext = createContext<ReactionContextValue | null>(null);

export function ReactionProvider({ children }: { children: ReactNode }) {
  const prefersReduced = useReducedMotion();
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const [particles, setParticles] = useState<FloatingEmoji[]>([]);
  const idCounter = useRef(0);
  const toastTimer = useRef<number | null>(null);

  const triggerReaction = useCallback(
    (message: string, options: ReactionOptions = {}) => {
      if (!options.silent) {
        playClickPulse();
      }

      const toastId = ++idCounter.current;
      setToast({
        id: toastId,
        message,
        sublabel: options.sublabel,
        accent: options.accent ?? '#22D3EE',
      });

      if (toastTimer.current) {
        window.clearTimeout(toastTimer.current);
      }
      toastTimer.current = window.setTimeout(() => {
        setToast((prev) => (prev?.id === toastId ? null : prev));
      }, 2400);

      if (prefersReduced) return;

      const pool = options.emojis && options.emojis.length > 0 ? options.emojis : DEFAULT_EMOJIS;
      const count = options.count ?? Math.floor(8 + Math.random() * 5);
      const batch: FloatingEmoji[] = [];

      for (let i = 0; i < count; i += 1) {
        const id = ++idCounter.current;
        batch.push({
          id,
          emoji: pool[Math.floor(Math.random() * pool.length)],
          startX: 12 + Math.random() * 76,
          driftX: (Math.random() - 0.5) * 140,
          duration: 1.4 + Math.random() * 1.1,
          delay: Math.random() * 0.35,
          scale: 0.85 + Math.random() * 0.75,
          rotateStart: (Math.random() - 0.5) * 40,
          rotateEnd: (Math.random() - 0.5) * 90,
        });
      }

      setParticles((prev) => [...prev.slice(-26), ...batch]);

      const batchIds = new Set(batch.map((item) => item.id));
      window.setTimeout(() => {
        setParticles((prev) => prev.filter((item) => !batchIds.has(item.id)));
      }, 3000);
    },
    [prefersReduced]
  );

  const triggerStorm = useCallback(() => {
    triggerReaction('METRIVOX OVERDRIVE!', {
      emojis: ['🔥', '🎉', '✨', '💯', '❤️', '🙌', '🏆', '👏'],
      count: 26,
      sublabel: 'Celebration sequence triggered',
      accent: '#22D3EE',
    });
  }, [triggerReaction]);

  const value = useMemo(
    () => ({ triggerReaction, triggerStorm }),
    [triggerReaction, triggerStorm]
  );

  return (
    <ReactionContext.Provider value={value}>
      {children}

      {/* Floating Randomized Emoji Particle Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      >
        <AnimatePresence>
          {particles.map((particle) => (
            <motion.span
              key={particle.id}
              initial={{
                opacity: 0,
                y: '102vh',
                x: `${particle.startX}vw`,
                scale: particle.scale * 0.6,
                rotate: particle.rotateStart,
              }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: ['98vh', '52vh', '16vh'],
                x: [
                  `${particle.startX}vw`,
                  `calc(${particle.startX}vw + ${particle.driftX * 0.5}px)`,
                  `calc(${particle.startX}vw + ${particle.driftX}px)`,
                ],
                scale: [particle.scale * 0.7, particle.scale * 1.15, particle.scale * 0.9],
                rotate: [particle.rotateStart, particle.rotateEnd],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: particle.duration,
                delay: particle.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute top-0 left-0 select-none text-2xl sm:text-3xl"
            >
              {particle.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* Non-obstructing Bottom Reaction Notification */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-0 bottom-5 left-0 z-[75] flex justify-center px-4"
      >
        <AnimatePresence mode="wait">
          {toast ? (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 26, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className="relative overflow-hidden border border-white/20 bg-[#041856]/95 px-6 py-3 shadow-[0_20px_60px_rgba(0,10,48,0.75)] chamfer-sm"
            >
              <p className="font-display text-sm font-extrabold tracking-[0.12em] text-white sm:text-base">
                {toast.message}
              </p>
              {toast.sublabel ? (
                <p className="mt-0.5 text-center font-mono text-[11px] text-fg-muted">
                  {toast.sublabel}
                </p>
              ) : null}
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-0 bottom-0 left-0 h-[2px] origin-left"
                style={{
                  background: `linear-gradient(90deg, #2563EB 0%, ${toast.accent ?? '#22D3EE'} 100%)`,
                }}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </ReactionContext.Provider>
  );
}

export function useReaction() {
  const ctx = useContext(ReactionContext);
  if (!ctx) {
    throw new Error('useReaction must be used inside ReactionProvider');
  }
  return ctx;
}
