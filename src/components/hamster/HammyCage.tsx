import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useHamster } from './HamsterContext';
import { HamsterAvatar } from './HamsterAvatar';
import type { HamsterMood } from '../../lib/studioDefaults';

interface DropSeed {
  id: number;
  x: number;
}

interface FloatingNote {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface HammyCageProps {
  unlockedDecorations?: string[];
  compact?: boolean;
}

// Deterministic pseudo-random helper so bedding shavings stay rich and steady without flicker
function seeded(i: number, mod: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
  return (x - Math.floor(x)) * mod;
}

/**
 * Hand-illustrated wooden & glass enclosure for Hammy.
 * Complete with sunlit studio window, dust motes, layered aspen bedding,
 * cedar shingle hideaway cabin, brushed-steel & cork silent spinner wheel,
 * mounted glass water bottle with meniscus & live droplets, ceramic seed dish,
 * elevated timber loft & twine ramp, and click-to-drop sunflower seeds.
 */
export function HammyCage({
  unlockedDecorations = ['wheel', 'bowl'],
  compact = false,
}: HammyCageProps) {
  const {
    activity,
    setActivity,
    cageStats,
    escaped,
    justCaught,
    triggerEscape,
    recordSeedDrop,
    recordWheelLap,
  } = useHamster();

  const cageRef = useRef<HTMLDivElement | null>(null);
  const [posX, setPosX] = useState(46); // percentage across enclosure 12..86
  const [facing, setFacing] = useState<1 | -1>(1);
  const [targetX, setTargetX] = useState(46);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [seeds, setSeeds] = useState<DropSeed[]>([]);
  const [notes, setNotes] = useState<FloatingNote[]>([]);
  const [ballX, setBallX] = useState<number | null>(null);
  const [waterDrip, setWaterDrip] = useState(false);

  // Refs keep physics ticks pure (no calling parent setState inside state updaters)
  const posXRef = useRef(46);
  const wheelAngleRef = useRef(0);
  const targetXRef = useRef(46);
  const seedsRef = useRef<DropSeed[]>([]);
  const ballXRef = useRef<number | null>(null);

  useEffect(() => {
    targetXRef.current = targetX;
  }, [targetX]);
  useEffect(() => {
    seedsRef.current = seeds;
  }, [seeds]);
  useEffect(() => {
    ballXRef.current = ballX;
  }, [ballX]);

  const has = (id: string) => unlockedDecorations.includes(id);

  // Landmarks (aligned with SVG viewBox 0..880)
  const WHEEL_X = 19.5; // ~172 / 880
  const BOWL_X = 48.5; // ~427 / 880
  const CABIN_X = 76; // ~669 / 880
  const WATER_X = 88.5; // ~779 / 880

  const shavings = useMemo(
    () =>
      Array.from({ length: 64 }).map((_, i) => ({
        x: 18 + seeded(i + 1, 844),
        y: 288 + seeded(i + 201, 88),
        w: 14 + seeded(i + 313, 18),
        rot: seeded(i + 419, 76) - 38,
        tone: i % 4 === 0 ? '#f0d8a8' : i % 4 === 1 ? '#d9b578' : i % 4 === 2 ? '#c49756' : '#e6cb96',
        curve: seeded(i + 511, 6) - 3,
      })),
    []
  );

  const seedPilePositions = useMemo(
    () =>
      Array.from({ length: 24 }).map((_, i) => ({
        dx: (seeded(i + 17, 46) - 23),
        dy: seeded(i + 91, 13),
        rot: seeded(i + 151, 180),
        kind: i % 3,
      })),
    []
  );

  const dustMotes = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => ({
        x: 180 + seeded(i + 61, 460),
        y: 45 + seeded(i + 79, 210),
        r: 1.2 + seeded(i + 97, 2),
        delay: seeded(i + 131, 4),
      })),
    []
  );

  const spawnNote = (x: number, y: number, text: string, color = '#f5d07a') => {
    const id = Date.now() + Math.random();
    setNotes((prev) => [...prev.slice(-6), { id, x, y, text, color }]);
    window.setTimeout(() => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }, 1050);
  };

  // Autonomous lively behavior loop
  useEffect(() => {
    if (escaped) return;
    const decideTimer = window.setInterval(() => {
      if (seeds.length > 0) {
        setTargetX(seeds[0].x);
        setActivity('eating');
        return;
      }
      if (ballX !== null) {
        setTargetX(ballX);
        setActivity('chasing');
        return;
      }
      const r = Math.random();
      if (r < 0.24) {
        setActivity('wheel');
        setTargetX(WHEEL_X);
      } else if (r < 0.41) {
        setActivity('drinking');
        setTargetX(WATER_X);
      } else if (r < 0.6) {
        setActivity('eating');
        setTargetX(BOWL_X);
      } else if (r < 0.72) {
        setActivity('sleeping');
        setTargetX(CABIN_X);
      } else {
        setActivity('walking');
        setTargetX(14 + Math.random() * 70);
      }
    }, 4800);
    return () => window.clearInterval(decideTimer);
  }, [ballX, escaped, seeds, setActivity]);

  // Smooth movement & wheel physics loop (pure side effects outside state updaters)
  useEffect(() => {
    if (escaped) return;
    const moveTimer = window.setInterval(() => {
      const curr = posXRef.current;
      const activeSeeds = seedsRef.current;
      const activeBall = ballXRef.current;
      const dest =
        activity === 'wheel'
          ? WHEEL_X
          : activity === 'drinking'
            ? WATER_X
            : activity === 'eating' && activeSeeds.length > 0
              ? activeSeeds[0].x
              : activity === 'eating'
                ? BOWL_X
                : activity === 'sleeping'
                  ? CABIN_X
                  : activity === 'chasing' && activeBall !== null
                    ? activeBall
                    : targetXRef.current;

      const diff = dest - curr;
      if (Math.abs(diff) < 1.1) {
        if (activeSeeds.length > 0 && Math.abs(activeSeeds[0].x - curr) < 4) {
          const eaten = activeSeeds[0];
          const remaining = activeSeeds.slice(1);
          seedsRef.current = remaining;
          setSeeds(remaining);
          spawnNote(eaten.x, 60, 'crunch', '#f7d47c');
        }
        if (activity === 'chasing' && activeBall !== null && Math.abs(activeBall - curr) < 4.5) {
          const nextBall = curr > 50 ? 22 + Math.random() * 20 : 54 + Math.random() * 24;
          ballXRef.current = nextBall;
          setBallX(nextBall);
          spawnNote(curr, 58, 'boop', '#7dd3fc');
        }
      } else {
        setFacing(diff > 0 ? 1 : -1);
        const speed = activity === 'chasing' ? 2.4 : 1.3;
        const nextX = curr + Math.sign(diff) * Math.min(Math.abs(diff), speed);
        posXRef.current = nextX;
        setPosX(nextX);
      }

      if (activity === 'wheel' && Math.abs(posXRef.current - WHEEL_X) < 5) {
        const prevAngle = wheelAngleRef.current;
        const nextAngle = prevAngle + 16;
        wheelAngleRef.current = nextAngle;
        setWheelAngle(nextAngle);
        if (Math.floor(nextAngle / 360) > Math.floor(prevAngle / 360)) {
          recordWheelLap();
        }
      }

      if (activity === 'drinking' && Math.abs(posXRef.current - WATER_X) < 6) {
        setWaterDrip(Math.random() < 0.42);
      } else {
        setWaterDrip(false);
      }
    }, 55);
    return () => window.clearInterval(moveTimer);
  }, [activity, escaped, recordWheelLap]);

  useEffect(() => {
    if (activity === 'drinking') setTargetX(WATER_X);
    if (activity === 'wheel') setTargetX(WHEEL_X);
    if (activity === 'eating') setTargetX(BOWL_X);
    if (activity === 'petted') spawnNote(posXRef.current, 46, '♥', '#f472b6');
  }, [activity]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleCageClick(e: React.MouseEvent<HTMLDivElement>) {
    if (escaped) return;
    const rect = cageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pctX = Math.max(12, Math.min(86, ((e.clientX - rect.left) / rect.width) * 100));
    const seedId = Date.now() + Math.random();
    setSeeds((prev) => [...prev.slice(-5), { id: seedId, x: pctX }]);
    setTargetX(pctX);
    setActivity('eating');
    recordSeedDrop();
    spawnNote(pctX, 42, '+1 seed', '#f7d47c');
  }

  function handleTossBall(e: React.MouseEvent) {
    e.stopPropagation();
    if (ballX !== null) {
      setBallX(null);
      setActivity('walking');
    } else {
      const start = 24 + Math.random() * 50;
      setBallX(start);
      setActivity('chasing');
      spawnNote(start, 48, 'play!', '#7dd3fc');
    }
  }

  const avatarMood: HamsterMood =
    activity === 'eating'
      ? 'eating'
      : activity === 'wheel' || activity === 'chasing'
        ? 'running'
        : activity === 'sleeping'
          ? 'sleeping'
          : activity === 'petted'
            ? 'happy'
            : activity === 'waving'
              ? 'silly'
              : 'exploring';

  const statusText = escaped
    ? 'Habitat empty — Hammy slipped the latch'
    : justCaught
      ? 'Back home safe inside the habitat'
      : activity === 'wheel'
        ? 'Running on the cork wheel'
        : activity === 'drinking'
          ? 'Sipping from the glass bottle'
          : activity === 'eating'
            ? 'Munching sunflower seeds'
            : activity === 'chasing'
              ? 'Chasing the birch chew ball'
              : activity === 'sleeping'
                ? 'Curled up near the cedar cabin'
                : activity === 'petted'
                  ? 'Enjoying a gentle pat'
                  : 'Exploring the aspen bedding';

  const seedFillRatio = Math.max(0, Math.min(1, cageStats.foodLevel / 100));
  const waterFillRatio = Math.max(0, Math.min(1, cageStats.waterLevel / 100));
  const visibleSeedCount = Math.round(seedFillRatio * seedPilePositions.length);
  const wheelSpinning = activity === 'wheel' && Math.abs(posX - WHEEL_X) < 5;
  const isDrinkingAtBottle = activity === 'drinking' && Math.abs(posX - WATER_X) < 6;

  return (
    <div className="relative select-none overflow-hidden border border-[#2a2118] bg-[#1b1612] text-white shadow-[0_24px_60px_rgba(0,0,0,0.24)]">
      {/* Subtle Crafted Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3a2d21] bg-[#18130f] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span className={escaped ? 'font-medium text-amber-300' : 'font-medium text-[#e9decb]'}>
            {statusText}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleTossBall}
            className="cursor-pointer border border-[#5c4938] bg-[#2a2018] px-3 py-1 text-[11px] font-medium text-[#f2e8d5] transition-colors hover:border-[#d99f62] hover:text-white"
          >
            {ballX !== null ? 'Put Ball Away' : 'Toss Chew Ball'}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!escaped) triggerEscape();
            }}
            title="Unlatch enclosure door"
            className="cursor-pointer border border-[#4a3b2e] px-2.5 py-1 text-[11px] text-[#cbbba2] transition-colors hover:border-amber-400 hover:text-amber-300"
          >
            Open Latch
          </button>
        </div>
      </div>

      {/* Main Illustrated Glass & Oak Terrarium */}
      <div
        ref={cageRef}
        onClick={handleCageClick}
        className={`relative w-full cursor-crosshair overflow-hidden ${
          compact ? 'aspect-[880/360] min-h-[260px]' : 'aspect-[880/390] min-h-[300px]'
        }`}
        role="region"
        aria-label="Hammy's habitat — click anywhere inside to drop a sunflower seed"
      >
        <svg
          viewBox="0 0 880 390"
          className="h-full w-full block"
          preserveAspectRatio="xMidYMax slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Studio plaster wall */}
            <linearGradient id="hcWall" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1f2836" />
              <stop offset="52%" stopColor="#263142" />
              <stop offset="100%" stopColor="#1c222d" />
            </linearGradient>

            {/* Golden hour window sky */}
            <linearGradient id="hcSky" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#355785" />
              <stop offset="58%" stopColor="#6c8fae" />
              <stop offset="100%" stopColor="#e8c391" />
            </linearGradient>

            {/* Diagonal warm sunlight cone */}
            <linearGradient id="hcSunbeam" x1="15%" y1="0%" x2="72%" y2="100%">
              <stop offset="0%" stopColor="#ffe5ae" stopOpacity="0.24" />
              <stop offset="55%" stopColor="#f8cf86" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#f8cf86" stopOpacity="0" />
            </linearGradient>

            {/* Natural oak wood grain */}
            <linearGradient id="hcOakFrame" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#8a5f38" />
              <stop offset="45%" stopColor="#6e4827" />
              <stop offset="100%" stopColor="#4f3219" />
            </linearGradient>

            <linearGradient id="hcCedar" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#a76f3f" />
              <stop offset="45%" stopColor="#8d5930" />
              <stop offset="100%" stopColor="#6c4220" />
            </linearGradient>

            <linearGradient id="hcRoof" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#7b4927" />
              <stop offset="100%" stopColor="#4a2813" />
            </linearGradient>

            {/* Layered aspen bedding hills */}
            <linearGradient id="hcBeddingBack" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#caa165" />
              <stop offset="100%" stopColor="#936937" />
            </linearGradient>

            <linearGradient id="hcBeddingFront" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e6cb94" />
              <stop offset="35%" stopColor="#cfa769" />
              <stop offset="100%" stopColor="#8b6132" />
            </linearGradient>

            {/* Water bottle glass & liquid */}
            <linearGradient id="hcGlassBody" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
              <stop offset="22%" stopColor="#dff1ff" stopOpacity="0.12" />
              <stop offset="76%" stopColor="#94b8d6" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.34" />
            </linearGradient>

            <linearGradient id="hcWaterFill" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6ec4ec" stopOpacity="0.82" />
              <stop offset="50%" stopColor="#3ba3d6" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#2679ab" stopOpacity="0.86" />
            </linearGradient>

            {/* Ceramic dish glaze */}
            <linearGradient id="hcCeramic" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1e40af" />
              <stop offset="32%" stopColor="#2c5ad6" />
              <stop offset="72%" stopColor="#122c7a" />
              <stop offset="100%" stopColor="#0a194a" />
            </linearGradient>

            {/* Brushed metal wheel stand */}
            <linearGradient id="hcMetal" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="42%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>

            {/* Warm lamp light glow */}
            <radialGradient id="hcLampGlow" cx="50%" cy="15%" r="85%">
              <stop offset="0%" stopColor="#ffd788" stopOpacity="0.42" />
              <stop offset="60%" stopColor="#f5be66" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#f5be66" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="hcGlassSheen" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.08" />
              <stop offset="32%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="62%" stopColor="#ffffff" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            {/* Clip path for interior glass pane */}
            <clipPath id="hcInteriorClip">
              <rect x="14" y="14" width="852" height="362" rx="4" />
            </clipPath>
          </defs>

          {/* Outer oak cabinet backing */}
          <rect x="0" y="0" width="880" height="390" fill="url(#hcOakFrame)" />

          {/* Wood grain horizontal lines on frame */}
          <g stroke="#3d2410" strokeWidth="1" opacity="0.28">
            <line x1="0" y1="6" x2="880" y2="6" />
            <line x1="0" y1="382" x2="880" y2="382" />
            <line x1="6" y1="0" x2="6" y2="390" />
            <line x1="874" y1="0" x2="874" y2="390" />
          </g>

          {/* Interior Enclosure Scene */}
          <g clipPath="url(#hcInteriorClip)">
            {/* Cozy Plaster Wall Backdrop */}
            <rect x="14" y="14" width="852" height="362" fill="url(#hcWall)" />

            {/* Subtle wainscoting wood rail on back wall */}
            <rect x="14" y="218" width="852" height="10" fill="#171f2b" />
            <rect x="14" y="228" width="852" height="148" fill="#161d28" />
            <g stroke="#202a3a" strokeWidth="1.2">
              {Array.from({ length: 14 }).map((_, i) => (
                <line key={i} x1={40 + i * 62} y1="228" x2={40 + i * 62} y2="320" />
              ))}
            </g>

            {/* Framed Sunlit Studio Window */}
            <g transform="translate(302, 32)">
              {/* Soft outer glow */}
              <rect x="-6" y="-6" width="236" height="150" fill="#f5d39a" opacity="0.06" rx="2" />
              {/* Window sky */}
              <rect x="0" y="0" width="224" height="138" fill="url(#hcSky)" />
              {/* Distant pine ridge silhouette outside window */}
              <path
                d="M0 108 L22 92 L44 102 L68 84 L96 98 L124 88 L152 100 L182 82 L206 96 L224 90 L224 138 L0 138 Z"
                fill="#22364f"
                opacity="0.72"
              />
              {/* Soft warm clouds */}
              <ellipse cx="64" cy="48" rx="34" ry="9" fill="#ffe6c4" opacity="0.32" />
              <ellipse cx="158" cy="36" rx="28" ry="7" fill="#ffe6c4" opacity="0.28" />
              {/* Window panes & wooden mullions */}
              <rect x="0" y="0" width="224" height="138" stroke="#47301d" strokeWidth="7" fill="none" />
              <line x1="112" y1="0" x2="112" y2="138" stroke="#47301d" strokeWidth="5" />
              <line x1="0" y1="68" x2="224" y2="68" stroke="#47301d" strokeWidth="5" />
              {/* Window sill */}
              <rect x="-12" y="136" width="248" height="9" fill="#5e3e24" stroke="#3b2615" strokeWidth="1" />
            </g>

            {/* Diagonal Golden Hour Sunbeam */}
            <polygon points="304,36 524,36 740,360 220,360" fill="url(#hcSunbeam)" />

            {/* Floating sunlit dust motes */}
            {dustMotes.map((m, i) => (
              <motion.circle
                key={i}
                cx={m.x}
                cy={m.y}
                r={m.r}
                fill="#fff2ce"
                initial={{ opacity: 0.15, y: 0 }}
                animate={{ opacity: [0.15, 0.55, 0.15], y: [-6, 6, -6] }}
                transition={{ duration: 4.5 + (i % 3), repeat: Infinity, delay: m.delay }}
              />
            ))}

            {/* Back Wall Small Peg Shelf with Terracotta Sprout */}
            <g transform="translate(55, 86)">
              <rect x="0" y="42" width="110" height="7" fill="#5e3e24" rx="1" />
              <rect x="14" y="49" width="7" height="14" fill="#3b2615" />
              <rect x="89" y="49" width="7" height="14" fill="#3b2615" />
              {/* Small potted rosemary/fern */}
              <path d="M22 22 L42 22 L38 42 L26 42 Z" fill="#a75639" />
              <rect x="20" y="19" width="24" height="4.5" rx="1" fill="#bc6545" />
              <path d="M32 19 C28 10, 20 8, 17 13" stroke="#5e8a59" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M32 19 C32 7, 36 4, 42 8" stroke="#75a66d" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M32 19 C36 12, 46 11, 48 16" stroke="#4f784b" strokeWidth="2.3" strokeLinecap="round" fill="none" />
              {/* Tiny jar of extra sunflower seeds */}
              <rect x="64" y="20" width="22" height="22" rx="3" fill="#e2e8f0" fillOpacity="0.2" stroke="#cbd5e1" strokeOpacity="0.45" />
              <rect x="64" y="16" width="22" height="5" rx="1" fill="#8b5e34" />
              <rect x="66" y="29" width="18" height="11" rx="1" fill="#3c3730" opacity="0.85" />
              <circle cx="71" cy="34" r="1.4" fill="#e6cfa0" />
              <circle cx="78" cy="35" r="1.4" fill="#e6cfa0" />
              <circle cx="74" cy="31" r="1.3" fill="#d9c392" />
            </g>

            {/* Unlockable Pennant Banner */}
            {has('flag') ? (
              <g transform="translate(262, 18)">
                <line x1="0" y1="0" x2="0" y2="54" stroke="#d4c6b0" strokeWidth="2" />
                <polygon points="0,4 38,16 0,28" fill="#b9382c" />
                <rect x="0" y="4" width="13" height="12" fill="#0f3488" />
                <circle cx="6.5" cy="10" r="2" fill="#f8fafc" />
              </g>
            ) : null}

            {/* Unlockable Warm Studio Desk Lamp */}
            {has('lamp') ? (
              <g>
                <polygon points="88,42 150,42 225,295 14,295" fill="url(#hcLampGlow)" />
                <path d="M98 14 L120 14 L120 26 L98 26 Z" fill="#475569" />
                <path d="M84 44 L102 24 L132 24 L152 44 Z" fill="#d99f45" stroke="#5e3e14" strokeWidth="1.5" />
                <ellipse cx="118" cy="44" rx="22" ry="4" fill="#fff2b5" opacity="0.8" />
              </g>
            ) : null}

            {/* Elevated Cedar Loft Platform & Slatted Ramp (Right Side) */}
            <g>
              {/* Loft vertical legs */}
              <rect x="618" y="182" width="11" height="118" fill="#59381d" />
              <rect x="836" y="182" width="11" height="118" fill="#472b14" />
              {/* Drop shadow under platform */}
              <rect x="598" y="188" width="268" height="14" fill="#0d1117" opacity="0.35" />
              {/* Loft deck planks */}
              <rect x="594" y="175" width="272" height="14" rx="2" fill="url(#hcCedar)" stroke="#472b14" strokeWidth="1.2" />
              <line x1="596" y1="181" x2="864" y2="181" stroke="#472b14" strokeWidth="1" opacity="0.45" />
              {/* Slatted wooden ramp down into bedding */}
              <g>
                <polygon points="598,182 512,284 526,294 612,188" fill="#8b5a2f" stroke="#4a2c14" strokeWidth="1.2" />
                {[0.18, 0.34, 0.5, 0.66, 0.82].map((t, idx) => {
                  const rx = 598 + (512 - 598) * t;
                  const ry = 182 + (284 - 182) * t;
                  return (
                    <line
                      key={idx}
                      x1={rx}
                      y1={ry}
                      x2={rx + 14}
                      y2={ry + 10}
                      stroke="#533217"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  );
                })}
              </g>
              {/* Cozy apple-wood chew bundle sitting on the loft */}
              <g transform="translate(650, 159)">
                <rect x="0" y="9" width="42" height="7" rx="3" fill="#8c6844" stroke="#4d3722" strokeWidth="0.9" transform="rotate(-6 21 12)" />
                <rect x="4" y="4" width="38" height="6.5" rx="3" fill="#a27951" stroke="#4d3722" strokeWidth="0.9" transform="rotate(5 23 7)" />
                <line x1="18" y1="2" x2="21" y2="17" stroke="#e2d1b2" strokeWidth="2.4" />
              </g>
            </g>

            {/* ================= BACK ASPEN BEDDING HILL ================= */}
            <path
              d="M14 276 Q140 264 280 278 T560 272 T866 280 L866 376 L14 376 Z"
              fill="url(#hcBeddingBack)"
            />

            {/* ================= SILENT-SPINNER ACRYLIC & CORK WHEEL ================= */}
            <g transform="translate(172, 206)">
              {/* Ground contact shadow under base */}
              <ellipse cx="0" cy="86" rx="56" ry="8" fill="#52361a" opacity="0.45" />
              {/* Heavy brushed-steel stand base */}
              <path d="M-46 84 L46 84 L38 72 L-38 72 Z" fill="url(#hcMetal)" stroke="#475569" strokeWidth="1" />
              <path d="M-4 72 L-4 2 L4 2 L4 72 Z" fill="url(#hcMetal)" stroke="#475569" strokeWidth="1" />

              {/* Rotating Wheel Drum */}
              <g
                style={{
                  transform: `rotate(${wheelAngle}deg)`,
                  transformOrigin: '0px 0px',
                }}
              >
                {/* Outer polycarbonate rim */}
                <circle cx="0" cy="0" r="68" fill="#0f172a" fillOpacity="0.24" stroke="#cbd5e1" strokeWidth="5" />
                {/* Warm textured cork running track inside wheel */}
                <circle cx="0" cy="0" r="61" fill="none" stroke="#b68752" strokeWidth="9" />
                <circle cx="0" cy="0" r="56.5" fill="none" stroke="#7d562d" strokeWidth="1.2" opacity="0.6" />
                {/* Cork seam marks */}
                {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
                  <line
                    key={deg}
                    x1="0"
                    y1="-65"
                    x2="0"
                    y2="-57"
                    stroke="#6e4b25"
                    strokeWidth="1.4"
                    opacity="0.55"
                    transform={`rotate(${deg})`}
                  />
                ))}
                {/* Molded radial clear spokes */}
                {[0, 60, 120].map((deg) => (
                  <line
                    key={deg}
                    x1="0"
                    y1="-56"
                    x2="0"
                    y2="56"
                    stroke="#e2e8f0"
                    strokeOpacity="0.34"
                    strokeWidth="4"
                    transform={`rotate(${deg})`}
                  />
                ))}
                {/* Spin motion streak when active */}
                {wheelSpinning ? (
                  <circle
                    cx="0"
                    cy="0"
                    r="62"
                    fill="none"
                    stroke="#fff6e3"
                    strokeWidth="2"
                    strokeDasharray="24 44"
                    opacity="0.65"
                  />
                ) : null}
                {/* Center brass-ringed bearing hub */}
                <circle cx="0" cy="0" r="12" fill="#1e3a8a" stroke="#e2e8f0" strokeWidth="2.5" />
                <circle cx="0" cy="0" r="4.5" fill="#cbd5e1" />
              </g>
            </g>

            {/* ================= CEDAR SHINGLE HIDEAWAY CABIN ================= */}
            <g transform="translate(622, 198)">
              {/* Ground contact shadow */}
              <ellipse cx="64" cy="96" rx="76" ry="10" fill="#52361a" opacity="0.5" />
              {/* Cabin timber body */}
              <rect x="8" y="34" width="112" height="62" fill="url(#hcCedar)" stroke="#472b14" strokeWidth="1.5" />
              {/* Vertical plank grooves */}
              <g stroke="#4a2b14" strokeWidth="1" opacity="0.45">
                {[24, 40, 56, 72, 88, 104].map((x) => (
                  <line key={x} x1={x} y1="34" x2={x} y2="96" />
                ))}
              </g>
              {/* Arched dark cozy doorway */}
              <path d="M40 96 L40 62 C40 46, 82 46, 82 62 L82 96 Z" fill="#1b1109" stroke="#472b14" strokeWidth="2" />
              {/* Fluffy white nesting cotton peeking inside */}
              <ellipse cx="52" cy="90" rx="11" ry="6" fill="#f7f0e2" opacity="0.88" />
              <ellipse cx="66" cy="92" rx="12" ry="5.5" fill="#ebe0cb" opacity="0.82" />
              {/* Tiny wood porch step */}
              <rect x="34" y="92" width="54" height="6" rx="1" fill="#a76e3f" stroke="#4a2b14" strokeWidth="1" />
              {/* Pitched cedar shingle roof */}
              <polygon points="-8,38 64,2 136,38" fill="url(#hcRoof)" stroke="#331c0d" strokeWidth="1.5" />
              {/* Shingle course lines */}
              <line x1="8" y1="29" x2="120" y2="29" stroke="#996136" strokeWidth="1.2" opacity="0.55" />
              <line x1="28" y1="19" x2="100" y2="19" stroke="#996136" strokeWidth="1.2" opacity="0.55" />
              <line x1="48" y1="9" x2="80" y2="9" stroke="#996136" strokeWidth="1.2" opacity="0.45" />
              {/* Roof overhang shadow */}
              <rect x="8" y="36" width="112" height="6" fill="#211208" opacity="0.38" />
              {/* Tiny brass nail nameplate */}
              <rect x="46" y="40" width="30" height="8" rx="1" fill="#b88d4f" stroke="#5e4321" strokeWidth="0.8" />
              <text x="61" y="46.2" textAnchor="middle" fill="#2a1a0a" fontSize="5.2" fontWeight="700" fontFamily="monospace">
                HAMMY
              </text>
            </g>

            {/* ================= MOUNTED GLASS WATER BOTTLE ================= */}
            <g transform="translate(779, 98)">
              {/* Spring-wire bracket & clasp */}
              <path d="M-24 22 C-24 30, 24 30, 24 22" stroke="#cbd5e1" strokeWidth="2.5" fill="none" />
              <path d="M-24 58 C-24 64, 24 64, 24 58" stroke="#cbd5e1" strokeWidth="2.5" fill="none" />
              <line x1="24" y1="22" x2="72" y2="22" stroke="#94a3b8" strokeWidth="2.2" />
              {/* Dark stopper cap */}
              <rect x="-15" y="-4" width="30" height="12" rx="3" fill="#334155" stroke="#0f172a" strokeWidth="1" />
              {/* Bottle glass cylinder */}
              <rect x="-20" y="6" width="40" height="74" rx="6" fill="#0f172a" fillOpacity="0.18" stroke="#e2e8f0" strokeOpacity="0.65" strokeWidth="1.5" />
              {/* Live water liquid inside with curved meniscus */}
              {waterFillRatio > 0.02 ? (
                <g>
                  <rect
                    x="-18.5"
                    y={78 - waterFillRatio * 68}
                    width="37"
                    height={waterFillRatio * 68}
                    rx="4"
                    fill="url(#hcWaterFill)"
                  />
                  <ellipse
                    cx="0"
                    cy={78 - waterFillRatio * 68}
                    rx="18.5"
                    ry="2.6"
                    fill="#bce9ff"
                    opacity="0.7"
                  />
                  {/* Subtle water bubbles */}
                  <circle cx="-7" cy={72 - waterFillRatio * 24} r="1.6" fill="#e0f7ff" opacity="0.65" />
                  <circle cx="8" cy={74 - waterFillRatio * 42} r="1.2" fill="#e0f7ff" opacity="0.55" />
                </g>
              ) : null}
              {/* Vertical specular glass highlight */}
              <rect x="-14" y="10" width="6" height="64" rx="3" fill="#ffffff" opacity="0.28" />
              {/* Rubber collar */}
              <rect x="-12" y="79" width="24" height="8" rx="2" fill="#1f2937" />
              {/* Angled stainless steel sipper spout + ball bearing */}
              <path d="M0 86 L0 108 L-10 124" stroke="#cbd5e1" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <path d="M0 86 L0 108 L-10 124" stroke="#f8fafc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" fill="none" />
              <circle cx="-11.5" cy="126" r="2.8" fill="#e2e8f0" stroke="#475569" strokeWidth="0.6" />
              {/* Animated drinking droplet */}
              {waterDrip ? (
                <motion.ellipse
                  cx="-12"
                  cy="132"
                  rx="2.6"
                  ry="3.6"
                  fill="#7dd3fc"
                  initial={{ y: 0, opacity: 1 }}
                  animate={{ y: 26, opacity: 0 }}
                  transition={{ duration: 0.45 }}
                />
              ) : null}
            </g>

            {/* ================= GLAZED CERAMIC SEED BOWL ================= */}
            <g transform="translate(427, 294)">
              {/* Ground shadow */}
              <ellipse cx="0" cy="16" rx="44" ry="8" fill="#52361a" opacity="0.48" />
              {/* Distinct heaped sunflower seeds, millet, pumpkin seeds */}
              {visibleSeedCount > 0 ? (
                <g>
                  <ellipse
                    cx="0"
                    cy={-6 - seedFillRatio * 5}
                    rx={26 + seedFillRatio * 8}
                    ry={6 + seedFillRatio * 6}
                    fill="#3a3026"
                  />
                  {seedPilePositions.slice(0, visibleSeedCount).map((sp, i) => (
                    <ellipse
                      key={i}
                      cx={sp.dx}
                      cy={-4 - sp.dy * seedFillRatio}
                      rx={sp.kind === 0 ? 4.2 : sp.kind === 1 ? 2.6 : 3.5}
                      ry={sp.kind === 0 ? 2.2 : sp.kind === 1 ? 2.1 : 1.9}
                      transform={`rotate(${sp.rot} ${sp.dx} ${-4 - sp.dy * seedFillRatio})`}
                      fill={sp.kind === 0 ? '#2b303a' : sp.kind === 1 ? '#f2c96b' : '#b7d08c'}
                      stroke={sp.kind === 0 ? '#dfd9cc' : 'none'}
                      strokeWidth="0.6"
                    />
                  ))}
                </g>
              ) : null}
              {/* Tapered ceramic body */}
              <path d="M-36 -6 L36 -6 L30 14 C16 18, -16 18, -30 14 Z" fill="url(#hcCeramic)" stroke="#08153b" strokeWidth="1.2" />
              {/* Glazed rim */}
              <ellipse cx="0" cy="-6" rx="36" ry="7" fill="none" stroke="#dce7f9" strokeWidth="2.4" opacity="0.72" />
              {/* Specular ceramic highlight */}
              <ellipse cx="-18" cy="4" rx="5" ry="6" fill="#ffffff" opacity="0.16" />
            </g>

            {/* ================= FRONT LAYERED ASPEN BEDDING ================= */}
            <path
              d="M14 300 Q110 290 220 302 T460 298 T710 304 T866 296 L866 376 L14 376 Z"
              fill="url(#hcBeddingFront)"
            />
            {/* Organic curled aspen shavings */}
            <g>
              {shavings.map((sh, i) => (
                <path
                  key={i}
                  d={`M${sh.x} ${sh.y} Q${sh.x + sh.w * 0.5} ${sh.y + sh.curve} ${sh.x + sh.w} ${sh.y}`}
                  stroke={sh.tone}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.76"
                  transform={`rotate(${sh.rot} ${sh.x + sh.w * 0.5} ${sh.y})`}
                />
              ))}
            </g>

            {/* Tiny fallen glass reflection diagonal sheen */}
            <rect x="14" y="14" width="852" height="362" fill="url(#hcGlassSheen)" pointerEvents="none" />
          </g>

          {/* Outer glass bezel inner border */}
          <rect x="14" y="14" width="852" height="362" rx="4" fill="none" stroke="#362212" strokeWidth="3" />

          {/* Tiny antique brass corner brackets + screws */}
          {[
            [14, 14],
            [866, 14],
            [14, 376],
            [866, 376],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="4.5" fill="#c79a52" stroke="#5b3e17" strokeWidth="1" />
              <line x1={cx - 2} y1={cy - 1} x2={cx + 2} y2={cy + 1} stroke="#5b3e17" strokeWidth="0.9" />
            </g>
          ))}
        </svg>

        {/* Interactive Dropped Sunflower Seeds Overlay */}
        {seeds.map((s) => (
          <motion.svg
            key={s.id}
            width="16"
            height="20"
            viewBox="0 0 16 20"
            initial={{ y: -120, opacity: 1, rotate: -40 }}
            animate={{ y: 0, opacity: 1, rotate: 18 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="pointer-events-none absolute bottom-[22%]"
            style={{ left: `calc(${s.x}% - 8px)` }}
          >
            <path
              d="M8 2 C12 5, 13.5 11, 11 16 C9.5 18.5, 6.5 18.5, 5 16 C2.5 11, 4 5, 8 2 Z"
              fill="#2c323b"
              stroke="#ebe3d2"
              strokeWidth="1.2"
            />
            <line x1="7" y1="4" x2="6.5" y2="16" stroke="#f3ede0" strokeWidth="1.1" />
            <line x1="9.8" y1="5" x2="10" y2="15" stroke="#ded6c5" strokeWidth="0.9" />
          </motion.svg>
        ))}

        {/* Natural Birchwood Chew Ball Toy */}
        {ballX !== null ? (
          <motion.div
            animate={{ left: `${ballX}%`, y: [0, -14, 0], rotate: [0, 180, 360] }}
            transition={{
              left: { duration: 0.55 },
              y: { duration: 0.72, repeat: Infinity },
              rotate: { duration: 1.4, repeat: Infinity, ease: 'linear' },
            }}
            className="pointer-events-none absolute bottom-[22%] h-7 w-7 -translate-x-1/2 rounded-full border-2 border-[#6a4424] bg-gradient-to-br from-[#d9a871] to-[#8c5a30] shadow-md"
          />
        ) : null}

        {/* HAMMY HIMSELF */}
        <AnimatePresence>
          {!escaped ? (
            <motion.div
              key="hammy-habitat"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{
                opacity: 1,
                scale: 1,
                left: `${posX}%`,
                bottom:
                  wheelSpinning
                    ? '24%'
                    : isDrinkingAtBottle
                      ? '25%'
                      : activity === 'sleeping'
                        ? '22%'
                        : '20%',
              }}
              exit={{ opacity: 0, y: 40, scale: 0.65 }}
              transition={{ duration: 0.16, ease: 'linear' }}
              className="pointer-events-none absolute -translate-x-1/2"
            >
              <div style={{ transform: `scaleX(${facing})` }}>
                <HamsterAvatar
                  mood={avatarMood}
                  size={compact ? 88 : 104}
                  unlockedDecorations={unlockedDecorations}
                  showProps={false}
                  drinking={isDrinkingAtBottle}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="hammy-escaped-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-[#120d09]/70 p-6 text-center backdrop-blur-[2px]"
            >
              <p className="anton-display text-3xl text-amber-300 sm:text-4xl">
                HAMMY ESCAPED
              </p>
              <p className="mt-1.5 max-w-sm text-xs text-[#efe5d5]">
                Look along the bottom of the screen or peeking from the bottom-left corner and click
                him to bring him back inside.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quiet Floating Feedback Notes */}
        {notes.map((n) => (
          <motion.span
            key={n.id}
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.95 }}
            className="pointer-events-none absolute text-xs font-semibold drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
            style={{ left: `${n.x}%`, top: `${n.y}%`, color: n.color }}
          >
            {n.text}
          </motion.span>
        ))}
      </div>

      {/* Subtle Habitat Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3a2d21] bg-[#18130f] px-4 py-2 text-[11px] text-[#cbbba2]">
        <span>Click inside the glass to drop sunflower seeds for Hammy</span>
        <span className="tabular-nums text-[#f2e8d5]">
          Wheel Laps: {cageStats.wheelLaps} · Caught: {cageStats.caughtCount}
        </span>
      </div>
    </div>
  );
}
