import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { HamsterAvatar } from './HamsterAvatar';
import { useHamster } from './HamsterContext';

const QUIPS = [
  'psst… nice clicks',
  'got any sunflower seeds?',
  'just checking the cables',
  'catch me if you can!',
  'squeak.',
];

/**
 * Connected site-wide Hammy cameo & ESCAPE event!
 * When Hammy escapes, an alert bar slides down at the top and Hammy either
 * sprints across the bottom of the screen OR pops up in the left corner.
 * Clicking him anywhere returns him straight back to his cage!
 */
export function HamsterPeeker() {
  const { pathname } = useLocation();
  const { hamster, escaped, escapeMode, justCaught, catchHammy, petHamster } = useHamster();
  const [cameoVisible, setCameoVisible] = useState(false);
  const [quip, setQuip] = useState<string | null>(null);

  // Occasional harmless friendly cameo when NOT escaped
  useEffect(() => {
    if (pathname.startsWith('/control') || escaped) {
      setCameoVisible(false);
      return;
    }
    setQuip(null);
    const delay = 8000 + Math.floor(Math.random() * 14000);
    if (Math.random() > 0.5) return;
    const tShow = window.setTimeout(() => setCameoVisible(true), delay);
    const tHide = window.setTimeout(() => setCameoVisible(false), delay + 10000);
    return () => {
      window.clearTimeout(tShow);
      window.clearTimeout(tHide);
    };
  }, [pathname, escaped]);

  function handleCameoClick() {
    setQuip(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
    void petHamster('Peek Visitor');
    window.setTimeout(() => setCameoVisible(false), 2400);
  }

  return (
    <>
      {/* TOP ESCAPE ALERT BANNER (Global across entire website!) */}
      <AnimatePresence>
        {escaped ? (
          <motion.div
            initial={{ y: -64, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -64, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            role="alert"
            className="fixed top-[72px] left-1/2 z-[95] flex -translate-x-1/2 items-center gap-3 border-2 border-amber-400 bg-[#030e2c] px-5 py-2.5 text-white shadow-[0_12px_40px_rgba(0,0,0,0.55)]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
              HAMMY ESCAPED! Click him immediately to return him to the cage!
            </span>
          </motion.div>
        ) : justCaught ? (
          <motion.div
            initial={{ y: -64, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -64, opacity: 0 }}
            className="fixed top-[72px] left-1/2 z-[95] flex -translate-x-1/2 items-center gap-2 border border-mv-cyan bg-[#030e2c] px-5 py-2 text-mv-cyan shadow-lg"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em]">
              Gotcha! Hammy is back in his cage!
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ESCAPED HAMMY — Option A: Running across the bottom of the screen */}
      <AnimatePresence>
        {escaped && escapeMode === 'bottom-run' ? (
          <motion.button
            type="button"
            onClick={catchHammy}
            aria-label="Catch escaped Hammy"
            initial={{ x: '-14vw' }}
            animate={{ x: ['-12vw', '98vw', '-12vw'] }}
            transition={{ duration: 9.5, repeat: Infinity, ease: 'linear' }}
            className="fixed bottom-1 left-0 z-[96] flex cursor-pointer flex-col items-center focus:outline-none"
          >
            <span className="mb-0.5 bg-amber-400 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-[#030e2c]">
              Click me!
            </span>
            <HamsterAvatar mood="running" size={82} />
          </motion.button>
        ) : null}
      </AnimatePresence>

      {/* ESCAPED HAMMY — Option B: Popping up in the LEFT corner */}
      <AnimatePresence>
        {escaped && escapeMode === 'left-corner' ? (
          <motion.button
            type="button"
            onClick={catchHammy}
            aria-label="Catch escaped Hammy"
            initial={{ x: -110, opacity: 0 }}
            animate={{ x: 0, opacity: 1, y: [0, -8, 0] }}
            exit={{ x: -110, opacity: 0 }}
            transition={{ y: { duration: 1.1, repeat: Infinity }, x: { type: 'spring', stiffness: 260, damping: 20 } }}
            className="fixed bottom-4 left-4 z-[96] flex cursor-pointer flex-col items-start focus:outline-none"
          >
            <span className="mb-1 border border-amber-400 bg-[#030e2c] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-amber-300">
              Catch Hammy!
            </span>
            <HamsterAvatar mood="silly" size={88} />
          </motion.button>
        ) : null}
      </AnimatePresence>

      {/* Friendly right-corner cameo when safe inside cage */}
      <AnimatePresence>
        {cameoVisible && !escaped ? (
          <motion.div
            initial={{ y: 96, opacity: 0 }}
            animate={{ y: 18, opacity: 1 }}
            exit={{ y: 96, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="fixed right-5 bottom-0 z-40 flex flex-col items-end"
          >
            {quip ? (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-1 border border-ink bg-paper px-3 py-1.5 font-mono text-[11px] text-ink shadow-md"
              >
                {quip}
              </motion.div>
            ) : null}
            <button
              type="button"
              onClick={handleCameoClick}
              aria-label={`Say hello to ${hamster.name}`}
              className="cursor-pointer focus:outline-none"
            >
              <HamsterAvatar mood={quip ? 'silly' : hamster.mood} size={74} />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
