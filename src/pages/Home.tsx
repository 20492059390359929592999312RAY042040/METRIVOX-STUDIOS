import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Radio } from 'lucide-react';
import { PROJECTS } from '../data/projects';
import { BrandMark } from '../components/shared/BrandMark';
import { useSignal } from '../components/signal/SignalContext';
import { HamsterHabitat } from '../components/hamster/HamsterHabitat';
import { getCentralMailboxStatus } from '../lib/studioDefaults';

const HERO_WORDS = ['BUILT', 'TO', 'BE', 'USED.'];

export function Home() {
  const { signal } = useSignal();
  const [wordSpin, setWordSpin] = useState<number | null>(null);
  const [markTilt, setMarkTilt] = useState(0);
  const [deskStickerText, setDeskStickerText] = useState('EST. IN AMERICA');
  const heroRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const logoY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const logoRotate = useTransform(scrollYProgress, [0, 1], [0, -8]);

  const mailboxStatus = getCentralMailboxStatus();

  const ezbible = PROJECTS[0];
  const americanTable = PROJECTS[1];
  const overtimeTools = PROJECTS[2];
  const wachita = PROJECTS[3];
  const aspen = PROJECTS[4];

  function handleWordClick(idx: number) {
    setWordSpin(idx);
    window.setTimeout(() => setWordSpin((curr) => (curr === idx ? null : curr)), 450);
  }

  function handleStickerClick() {
    const list = [
      'EST. IN AMERICA',
      'DRAG ME AROUND',
      'FAITH & CRAFT',
      'STILL BUILDING',
      'TRY WACHITA 104.7',
    ];
    setDeskStickerText((prev) => list[(list.indexOf(prev) + 1) % list.length]);
  }

  return (
    <div className="overflow-x-clip">
      {/* ================================================================
          BAND 1: Monumental Asymmetric Editorial Hero (Royal Cobalt Void)
      ================================================================= */}
      <section
        ref={heroRef}
        className="relative overflow-hidden border-b border-line bg-[#030e2c] text-white"
      >
        <div className="studio-grid-bg pointer-events-none absolute inset-0" />
        {/* Clean vertical cobalt slab accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 hidden h-full w-[34%] bg-[#013296]/45 lg:block"
        />

        <div className="relative mx-auto grid max-w-[1380px] grid-cols-1 gap-12 px-5 pt-16 pb-20 sm:px-8 lg:grid-cols-12 lg:items-end lg:px-10 lg:pt-24 lg:pb-24">
          <div className="lg:col-span-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mv-cyan">
              Independent Creative Studio
            </p>

            {/* Clickable kinetic Anton display headline */}
            <h1 className="anton-display mt-5 text-[clamp(4.1rem,11.5vw,9.4rem)] text-white">
              {HERO_WORDS.map((word, idx) => (
                <motion.span
                  key={word}
                  onClick={() => handleWordClick(idx)}
                  animate={
                    wordSpin === idx
                      ? { y: [0, -18, 4, 0], rotate: [0, -3, 2, 0] }
                      : { y: 0, rotate: 0 }
                  }
                  transition={{ duration: 0.38 }}
                  className={`mr-[0.22em] inline-block cursor-pointer select-none transition-colors hover:text-mv-cyan ${
                    idx === 3 ? 'text-mv-cyan hover:text-white' : ''
                  }`}
                >
                  {word}
                </motion.span>
              ))}
            </h1>

            <p className="mt-7 max-w-xl text-base leading-relaxed text-fg-muted sm:text-lg">
              Metrivox Studios builds software, games, and digital experiences around faith,
              independence, and real usefulness—never corporate noise.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                to="/projects"
                className="inline-flex h-12 items-center gap-2.5 bg-white px-7 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#030e2c] transition-colors hover:bg-mv-cyan"
              >
                <span>Explore Projects</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/signal"
                className="inline-flex h-12 items-center gap-2.5 border border-line bg-[#06184c] px-6 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:border-mv-cyan hover:text-mv-cyan"
              >
                <Radio className="h-4 w-4" aria-hidden="true" />
                <span>The Signal</span>
              </Link>
            </div>
          </div>

          {/* Right column: draggable studio mark artifact with scroll parallax */}
          <div className="relative flex flex-col items-start lg:col-span-4 lg:items-end">
            <motion.div
              style={{ y: logoY, rotate: logoRotate }}
              drag
              dragConstraints={{ left: -80, right: 20, top: -40, bottom: 40 }}
              dragElastic={0.18}
              whileTap={{ scale: 0.96, cursor: 'grabbing' }}
              onClick={() => {
                setMarkTilt((t) => (t + 6) % 24 - 12);
              }}
              className="cursor-grab select-none border border-white/25 bg-[#013296] p-3 shadow-[0_32px_70px_rgba(0,0,0,0.45)]"
            >
              <motion.div animate={{ rotate: markTilt }} transition={{ type: 'spring', stiffness: 280 }}>
                <BrandMark size={196} variant="clean" className="pointer-events-none" />
              </motion.div>
            </motion.div>

            {/* Draggable little editorial stamp */}
            <motion.button
              type="button"
              drag
              dragConstraints={{ left: -240, right: 20, top: -180, bottom: 40 }}
              onClick={handleStickerClick}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              className="mt-4 cursor-grab border border-mv-cyan/60 bg-[#030e2c] px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-mv-cyan"
            >
              {deskStickerText}
            </motion.button>
          </div>
        </div>
      </section>

      {/* ================================================================
          BAND 2: Live Metrivox Signal Strip (Thin Sharp Bar)
      ================================================================= */}
      {signal.signalVisible ? (
        <section className="border-b border-ink-line bg-ink text-white">
          <div className="mx-auto flex max-w-[1380px] flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs">
              <span className="inline-flex items-center gap-2 text-mv-cyan">
                <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                SIGNAL
              </span>
              <span className="text-white">{signal.status}</span>
              <span className="hidden text-fg-subtle sm:inline">&middot;</span>
              <span className="text-fg-muted">{signal.workingOn}</span>
            </div>
            <div className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.08em]">
              <span className="text-fg-subtle">
                Mailbox {mailboxStatus.isOpen ? 'Open' : 'After Hours'} ({mailboxStatus.formattedTime})
              </span>
              <Link to="/signal" className="text-mv-cyan hover:text-white">
                Tune In &rarr;
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* ================================================================
          BAND 3: Editorial Paper — Flagship EZBible Feature (Asymmetric)
      ================================================================= */}
      <section className="relative border-b border-ink-line bg-paper text-ink">
        <div className="light-grid-bg pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-[1380px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-royal">
                01 / Highest Priority
              </span>
              <h2 className="anton-display mt-3 text-[clamp(3.2rem,7vw,5.8rem)] text-ink">
                {ezbible.name}
              </h2>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-muted">
                {ezbible.description}
              </p>
              <Link
                to={`/projects/${ezbible.slug}`}
                className="mt-8 inline-flex h-12 items-center gap-2 bg-ink px-7 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:bg-royal"
              >
                <span>Open EZBible</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-6">
              <Link to={`/projects/${ezbible.slug}`} className="group block overflow-hidden border border-ink-line">
                <img
                  src={ezbible.image}
                  alt={ezbible.imageAlt}
                  className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          BAND 4: Kinetic Project Ticker
      ================================================================= */}
      <div className="overflow-hidden border-b border-ink-line bg-royal py-3 text-white">
        <div className="animate-mv-marquee flex w-max items-center gap-10 whitespace-nowrap font-display text-2xl tracking-[0.04em] uppercase">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-10 pr-10">
              <span>EZBible</span>
              <span className="text-mv-cyan">/</span>
              <span>American Table</span>
              <span className="text-mv-cyan">/</span>
              <span>Overtime Tools</span>
              <span className="text-mv-cyan">/</span>
              <span>Project: Wachita</span>
              <span className="text-mv-cyan">/</span>
              <span>ASPEN</span>
              <span className="text-mv-cyan">/</span>
            </div>
          ))}
        </div>
      </div>

      {/* ================================================================
          BAND 5: Distinct Editorial Showcase — The Other 4 Official Projects
          (Each rendered with its own composition — NO duplicate card grid)
      ================================================================= */}
      <section className="bg-void text-white">
        {/* American Table — warm paper split */}
        <article className="border-b border-line bg-[#140e0b]">
          <div className="mx-auto grid max-w-[1380px] grid-cols-1 lg:grid-cols-12">
            <div className="order-2 lg:order-1 lg:col-span-6">
              <Link to={`/projects/${americanTable.slug}`} className="group block h-full overflow-hidden">
                <img
                  src={americanTable.image}
                  alt={americanTable.imageAlt}
                  className="h-full min-h-[300px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
              </Link>
            </div>
            <div className="order-1 flex flex-col justify-center px-6 py-16 sm:px-12 lg:order-2 lg:col-span-6 lg:py-24">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-table-amber">
                02 / {americanTable.status}
              </span>
              <h3 className="anton-display mt-3 text-[clamp(2.8rem,5.5vw,4.8rem)] text-white">
                {americanTable.name}
              </h3>
              <p className="mt-4 max-w-md text-base leading-relaxed text-[#e3d2c6]">
                {americanTable.description}
              </p>
              <Link
                to={`/projects/${americanTable.slug}`}
                className="mt-7 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.1em] text-table-amber hover:text-white"
              >
                <span>View American Table</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>

        {/* Overtime Tools — crisp utility blueprint strip */}
        <article className="border-b border-line bg-[#060f1f]">
          <div className="tools-grid-bg mx-auto grid max-w-[1380px] grid-cols-1 gap-8 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:items-center lg:px-10 lg:py-20">
            <div className="lg:col-span-5">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-mv-cyan">
                03 / Available Online
              </span>
              <h3 className="anton-display mt-3 text-[clamp(2.8rem,5.5vw,4.5rem)] text-white">
                {overtimeTools.name}
              </h3>
              <p className="mt-4 text-base leading-relaxed text-fg-muted">
                {overtimeTools.description}
              </p>
              <div className="mt-7 flex flex-wrap gap-4">
                <a
                  href={overtimeTools.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 bg-mv-cyan px-6 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#030e2c] hover:bg-white"
                >
                  <span>Launch Live</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  to={`/projects/${overtimeTools.slug}`}
                  className="inline-flex h-11 items-center gap-2 border border-line px-5 font-mono text-xs uppercase tracking-[0.08em] text-white hover:border-mv-cyan"
                >
                  Details
                </Link>
              </div>
            </div>
            <div className="lg:col-span-7">
              <Link to={`/projects/${overtimeTools.slug}`} className="group block overflow-hidden border border-mv-cyan/25">
                <img
                  src={overtimeTools.image}
                  alt={overtimeTools.imageAlt}
                  className="aspect-[16/9] w-full object-cover grayscale transition-all duration-700 group-hover:scale-[1.03] group-hover:grayscale-0"
                />
              </Link>
            </div>
          </div>
        </article>

        {/* Project: Wachita — full-bleed foggy horror band */}
        <article className="relative overflow-hidden border-b border-line bg-[#060706]">
          <img
            src={wachita.image}
            alt={wachita.imageAlt}
            className="absolute inset-0 h-full w-full object-cover opacity-45"
          />
          <div className="film-grain pointer-events-none absolute inset-0" />
          <div className="relative mx-auto flex max-w-[1380px] flex-col justify-between gap-8 px-5 py-24 sm:px-8 lg:flex-row lg:items-end lg:px-10 lg:py-32">
            <div className="max-w-xl">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-wachita-red">
                04 / Frequency 104.7 MHz
              </span>
              <h3 className="anton-display mt-3 text-[clamp(3rem,6.5vw,5.6rem)] text-white">
                {wachita.name}
              </h3>
              <p className="mt-4 text-base leading-relaxed text-[#d7ded3]">
                {wachita.description}
              </p>
            </div>
            <Link
              to={`/projects/${wachita.slug}`}
              className="inline-flex h-12 shrink-0 items-center gap-2 border border-white bg-black/60 px-7 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white backdrop-blur-xs transition-colors hover:bg-wachita-red hover:border-wachita-red"
            >
              <span>Tune to 104.7</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </article>

        {/* ASPEN — alpine twilight feature */}
        <article className="border-b border-line bg-[#07111e]">
          <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-10 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:items-center lg:px-10 lg:py-24">
            <div className="lg:col-span-7">
              <Link to={`/projects/${aspen.slug}`} className="group block overflow-hidden border border-line">
                <img
                  src={aspen.image}
                  alt={aspen.imageAlt}
                  className="aspect-[16/9] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </Link>
            </div>
            <div className="lg:col-span-5">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-aspen-ice">
                05 / {aspen.category}
              </span>
              <h3 className="anton-display mt-3 text-[clamp(3rem,6vw,5rem)] text-white">
                {aspen.name}
              </h3>
              <p className="mt-4 text-base leading-relaxed text-fg-muted">{aspen.description}</p>
              <Link
                to={`/projects/${aspen.slug}`}
                className="mt-7 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.1em] text-aspen-ice hover:text-white"
              >
                <span>Explore ASPEN</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      </section>

      {/* ================================================================
          BAND 6: Shared Community Hamster Habitat (Paper Editorial Band)
      ================================================================= */}
      {signal.hamsterVisible ? (
        <section className="border-b border-ink-line bg-paper-warm py-20 text-ink lg:py-24">
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-10">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-royal">
                  Studio Mascot
                </span>
                <h2 className="anton-display mt-2 text-4xl text-ink sm:text-5xl">
                  MEET THE RESIDENT
                </h2>
              </div>
              <Link
                to="/signal"
                className="font-mono text-xs uppercase tracking-[0.1em] text-royal hover:text-ink"
              >
                Full Signal & Mailbox &rarr;
              </Link>
            </div>
            <HamsterHabitat compact />
          </div>
        </section>
      ) : null}

      {/* ================================================================
          BAND 7: 3D Universe Invitation
      ================================================================= */}
      <section className="relative overflow-hidden bg-[#013296] py-20 text-white lg:py-24">
        <div className="studio-grid-bg pointer-events-none absolute inset-0" />
        <div className="relative mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-8 px-5 sm:px-8 lg:flex-row lg:items-end lg:px-10">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-mv-cyan">
              Interactive Environment
            </span>
            <h2 className="anton-display mt-2 text-[clamp(3rem,7vw,5.6rem)] text-white">
              STEP INTO THE UNIVERSE
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/universe"
              className="inline-flex h-12 shrink-0 items-center gap-2 bg-white px-7 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#030e2c] transition-colors hover:bg-mv-cyan"
            >
              <span>Launch 3D View</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/deep-space"
              className="inline-flex h-12 shrink-0 items-center gap-2 border border-white/45 bg-transparent px-6 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:border-sky-300 hover:text-sky-200"
            >
              <span>Star Atlas &amp; Milky Way</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
