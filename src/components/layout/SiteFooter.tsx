import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Lock, Volume2, VolumeX } from 'lucide-react';
import { BrandMark } from '../shared/BrandMark';
import { PROJECTS } from '../../data/projects';
import { STUDIO_CONFIG } from '../../config/studio';
import { isSoundEnabled, playClickPulse as playClickPop, setSoundEnabled } from '../../utils/sound';

const STAMP_PHRASES = [
  'BUILT IN AMERICA',
  'INDEPENDENT STUDIO',
  'FAITH · FREEDOM · CRAFT',
  'KEEP CLICKING THINGS',
  'NO CORPORATE FLUFF',
];

export function SiteFooter() {
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [stampIdx, setStampIdx] = useState(0);
  const [tilt, setTilt] = useState(0);
  const [wordmarkClicks, setWordmarkClicks] = useState(0);
  const year = new Date().getFullYear();

  function handleToggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
  }

  function handleStampClick() {
    playClickPop();
    setStampIdx((i) => (i + 1) % STAMP_PHRASES.length);
    setTilt((t) => (t === 0 ? -3 : t === -3 ? 3 : 0));
  }

  function handleBigWordmarkClick() {
    playClickPop();
    const next = wordmarkClicks + 1;
    setWordmarkClicks(next);
    if (next % 4 === 0) {
      document.documentElement.classList.add('invert-flash');
      window.setTimeout(() => document.documentElement.classList.remove('invert-flash'), 180);
    }
  }

  return (
    <footer className="relative overflow-hidden border-t border-line bg-[#020a21] text-white">
      <div className="mx-auto max-w-[1380px] px-5 pt-16 pb-10 sm:px-8 lg:px-10 lg:pt-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-3.5 text-white">
              <BrandMark size={52} />
              <div>
                <span className="anton-display block text-2xl tracking-wide">
                  {STUDIO_CONFIG.name}
                </span>
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
                  Independent Creative Studio
                </span>
              </div>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-fg-muted">
              Software, games, media, and experiments made because we believe good things should
              exist and be worth opening.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <motion.button
                type="button"
                onClick={handleStampClick}
                animate={{ rotate: tilt }}
                whileTap={{ scale: 0.94 }}
                className="h-9 cursor-pointer border border-line bg-[#06184c] px-3.5 font-mono text-[10px] uppercase tracking-[0.12em] text-mv-cyan hover:border-mv-cyan hover:text-white"
              >
                {STAMP_PHRASES[stampIdx]}
              </motion.button>

              <button
                type="button"
                onClick={handleToggleSound}
                aria-pressed={soundOn}
                className="inline-flex h-9 cursor-pointer items-center gap-2 border border-line bg-transparent px-3.5 font-mono text-[10px] uppercase tracking-[0.1em] text-fg-muted hover:border-mv-cyan hover:text-white"
              >
                {soundOn ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-mv-cyan" aria-hidden="true" />
                    <span>Sound On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sound Off</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 lg:col-start-6">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
              Studio
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { to: '/', label: 'Home' },
                { to: '/projects', label: 'Projects' },
                { to: '/signal', label: 'The Signal' },
                { to: '/universe', label: '3D Universe' },
                { to: '/studio', label: 'About' },
                { to: '/journal', label: 'Journal' },
                { to: '/contact', label: 'Contact' },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="nav-slide-link text-fg-muted transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
              Projects
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {PROJECTS.map((project) => (
                <li key={project.slug} className="flex items-center justify-between gap-2">
                  <Link
                    to={`/projects/${project.slug}`}
                    className="inline-flex items-center gap-2 text-fg-muted transition-colors hover:text-white"
                  >
                    <span
                      className="inline-block h-2 w-2 shrink-0"
                      style={{ backgroundColor: project.accent }}
                      aria-hidden="true"
                    />
                    <span>{project.name}</span>
                  </Link>
                  {project.externalUrl ? (
                    <a
                      href={project.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-mv-cyan hover:text-white"
                    >
                      <span>Live</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
              Desk
            </h2>
            <div className="mt-4 space-y-3 text-sm text-fg-muted">
              <p className="text-xs leading-relaxed">
                Mailbox open daily 7 AM – 7 PM Central Time.
              </p>
              <Link
                to="/signal#mailbox"
                className="inline-block font-mono text-xs uppercase tracking-[0.08em] text-mv-cyan hover:text-white"
              >
                Open Mailbox &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Unexpected interactive oversized footer wordmark */}
        <button
          type="button"
          onClick={handleBigWordmarkClick}
          className="anton-display mt-14 block w-full cursor-pointer select-none border-t border-line pt-6 text-left text-[clamp(3.6rem,14vw,12rem)] leading-[0.82] tracking-[-0.02em] text-white/[0.08] transition-colors duration-200 hover:text-white/[0.16]"
          aria-label="Metrivox Studios footer wordmark"
        >
          METRIVOX
        </button>

        <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5 font-mono text-[11px] text-fg-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; <span className="tabular-nums">{year}</span> {STUDIO_CONFIG.name}.
          </p>
          <div className="flex items-center gap-5">
            <Link
              to="/control"
              className="inline-flex items-center gap-1.5 text-fg-subtle/70 transition-colors hover:text-mv-cyan"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Control</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
