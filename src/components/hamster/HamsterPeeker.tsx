import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { HamsterAvatar } from './HamsterAvatar';
import { useHamster } from './HamsterContext';

const QUIPS = [
  'psst… nice clicks',
  'got any sunflower seeds?',
  'just checking the cables',
  'the studio smells like coffee',
  'squeak.',
];

/**
 * Occasionally peeks from the bottom-right corner on public pages.
 * Never blocks reading or navigation; click for a tiny surprise reaction.
 */
export function HamsterPeeker() {
  const { pathname } = useLocation();
  const { hamster, petHamster } = useHamster();
  const [visible, setVisible] = useState(false);
  const [quip, setQuip] = useState<string | null>(null);

  useEffect(() => {
    if (pathname.startsWith('/control')) {
      setVisible(false);
      return;
    }
    setQuip(null);
    const delay = 6000 + Math.floor(Math.random() * 11000);
    const showChance = Math.random() < 0.65;
    if (!showChance) {
      setVisible(false);
      return;
    }
    const tShow = window.setTimeout(() => setVisible(true), delay);
    const tHide = window.setTimeout(() => setVisible(false), delay + 14000);
    return () => {
      window.clearTimeout(tShow);
      window.clearTimeout(tHide);
    };
  }, [pathname]);

  function handleClick() {
    setQuip(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
    void petHamster('Peek Visitor');
    window.setTimeout(() => setVisible(false), 2600);
  }

  return (
    <AnimatePresence>
      {visible ? (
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
            onClick={handleClick}
            aria-label={`Say hello to ${hamster.name}`}
            className="cursor-pointer focus:outline-none"
          >
            <HamsterAvatar mood={quip ? 'silly' : hamster.mood} size={76} />
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
