import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  Disc3,
  Gauge,
  Pause,
  Play,
  Pin,
  Radio,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { RgbPresetDoc } from '../../lib/studioDefaults';

const KJV_VERSES = [
  { ref: 'John 1:5', text: 'And the light shineth in darkness; and the darkness comprehended it not.' },
  { ref: 'Proverbs 16:3', text: 'Commit thy works unto the Lord, and thy thoughts shall be established.' },
  { ref: 'Psalm 46:1', text: 'God is our refuge and strength, a very present help in trouble.' },
  { ref: 'Colossians 3:23', text: 'And whatsoever ye do, do it heartily, as to the Lord, and not unto men.' },
  { ref: 'Isaiah 40:31', text: 'But they that wait upon the Lord shall renew their strength; they shall mount up with wings as eagles.' },
];

interface OnDemandCenterProps {
  rgbPresets: RgbPresetDoc[];
  previewPresetId: string;
  onSelectPreviewPreset: (id: string) => void;
}

export function OnDemandCenter({
  rgbPresets,
  previewPresetId,
  onSelectPreviewPreset,
}: OnDemandCenterProps) {
  const [section, setSection] = useState<'desk' | 'tools' | 'verse' | 'launch'>('desk');

  // Focus Timer
  const [timerSec, setTimerSec] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // BPM Tap Tempo
  const tapTimesRef = useRef<number[]>([]);
  const [bpm, setBpm] = useState<number | null>(null);

  // Verse reader
  const [verseIdx, setVerseIdx] = useState(0);

  useEffect(() => {
    if (!timerRunning) return;
    const t = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [timerRunning]);

  function handleBpmTap() {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2800);
    recent.push(now);
    tapTimesRef.current = recent.slice(-8);
    if (recent.length >= 2) {
      const diffs: number[] = [];
      for (let i = 1; i < recent.length; i += 1) diffs.push(recent[i] - recent[i - 1]);
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      setBpm(Math.round(60000 / avg));
    }
  }

  const mm = String(Math.floor(timerSec / 60)).padStart(2, '0');
  const ss = String(timerSec % 60).padStart(2, '0');
  const verse = KJV_VERSES[verseIdx];
  const activePreset = rgbPresets.find((p) => p.id === previewPresetId) ?? rgbPresets[0];

  return (
    <div className="border border-ink bg-[#030e2c] text-white">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-5 sm:px-8">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-mv-cyan">
            Interactive Studio Deck
          </span>
          <h2 className="anton-display mt-1 text-3xl text-white sm:text-4xl">ON-DEMAND CENTER</h2>
        </div>

        <div className="flex flex-wrap border border-line">
          {(
            [
              ['desk', 'Studio Mood'],
              ['tools', 'Focus Tools'],
              ['verse', 'Daily Verse'],
              ['launch', 'Quick Launch'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`cursor-pointer border-r border-line px-4 py-2 font-mono text-[11px] uppercase tracking-[0.08em] last:border-r-0 transition-colors ${
                section === key ? 'bg-mv-cyan text-[#030e2c] font-semibold' : 'text-fg-muted hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Studio Mood / Lighting Preview Tab (silent, clean, business-ready) */}
      {section === 'desk' ? (
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-subtle">
                Room Lighting Preview (Software-only)
              </span>
              <p className="mt-1 text-sm text-fg-muted">
                Preview the studio accent atmosphere across The Signal header.
              </p>
            </div>
            <span className="font-mono text-xs text-mv-cyan">{activePreset?.name}</span>
          </div>

          <div
            className="mt-5 h-20 w-full border border-white/15 transition-all duration-300"
            style={{
              background: activePreset
                ? `linear-gradient(120deg, ${activePreset.hexPrimary}, ${activePreset.hexSecondary})`
                : '#013296',
            }}
          />

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {rgbPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreviewPreset(preset.id)}
                className={`cursor-pointer border p-2.5 text-left transition-colors ${
                  preset.id === previewPresetId
                    ? 'border-white bg-[#0a2266]'
                    : 'border-line bg-transparent hover:border-mv-cyan'
                }`}
              >
                <div
                  className="h-5 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${preset.hexPrimary}, ${preset.hexSecondary})`,
                  }}
                />
                <span className="mt-1.5 block truncate font-mono text-[10px] uppercase text-white">
                  {preset.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Studio Tools Tab */}
      {section === 'tools' ? (
        <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2 sm:p-8">
          <div className="border border-line bg-[#06184c] p-6">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-mv-cyan">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Focus Session Timer
            </span>
            <p className="anton-display mt-3 text-6xl text-white tabular-nums">
              {mm}:{ss}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 bg-white px-4 font-mono text-xs font-semibold uppercase text-[#030e2c] hover:bg-mv-cyan"
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{timerRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSec(25 * 60);
                }}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-line px-3 font-mono text-xs uppercase text-fg-muted hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>25m</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSec(5 * 60);
                }}
                className="h-10 cursor-pointer border border-line px-3 font-mono text-xs uppercase text-fg-muted hover:text-white"
              >
                5m
              </button>
            </div>
          </div>

          <div className="border border-line bg-[#06184c] p-6">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-mv-cyan">
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              BPM Tap Tempo
            </span>
            <p className="anton-display mt-3 text-6xl text-white tabular-nums">
              {bpm ? `${bpm} BPM` : '— BPM'}
            </p>
            <button
              type="button"
              onClick={handleBpmTap}
              className="mt-5 h-11 w-full cursor-pointer border border-mv-cyan bg-transparent font-mono text-xs font-semibold uppercase tracking-[0.12em] text-mv-cyan transition-colors hover:bg-mv-cyan hover:text-[#030e2c] active:scale-[0.98]"
            >
              Tap Beat
            </button>
          </div>
        </div>
      ) : null}

      {/* Daily Verse Spotlight */}
      {section === 'verse' ? (
        <div className="p-6 sm:p-10">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ez-gold">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Scripture Spotlight (KJV · EZBible)
          </span>
          <blockquote className="mt-4 max-w-2xl text-2xl font-medium leading-snug text-white sm:text-3xl">
            “{verse.text}”
          </blockquote>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <span className="font-mono text-xs uppercase tracking-[0.12em] text-mv-cyan">
              — {verse.ref}
            </span>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setVerseIdx((i) => (i + 1) % KJV_VERSES.length)}
                className="h-10 cursor-pointer border border-line bg-[#06184c] px-4 font-mono text-xs uppercase tracking-[0.08em] text-white hover:border-mv-cyan"
              >
                Next Verse
              </button>
              <Link
                to="/projects/ezbible"
                className="inline-flex h-10 items-center bg-ez-gold px-4 font-mono text-xs font-semibold uppercase text-[#030e2c] hover:bg-white"
              >
                EZBible
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* Quick Launch Deck */}
      {section === 'launch' ? (
        <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2 sm:p-8">
          <Link
            to="/projects/project-wachita"
            className="flex items-center justify-between border border-line bg-[#06184c] p-5 transition-colors hover:border-wachita-red"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-wachita-red">
                <Radio className="h-3.5 w-3.5" />
                Live Dial
              </span>
              <p className="anton-display mt-1 text-2xl text-white">WACHITA 104.7 MHZ</p>
            </div>
            <ArrowUpRight className="h-5 w-5 text-fg-muted" />
          </Link>

          <a
            href="https://overtime-tools.netlify.app"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between border border-line bg-[#06184c] p-5 transition-colors hover:border-mv-cyan"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-mv-cyan">
                <Disc3 className="h-3.5 w-3.5" />
                External Tool Hub
              </span>
              <p className="anton-display mt-1 text-2xl text-white">OVERTIME TOOLS</p>
            </div>
            <ArrowUpRight className="h-5 w-5 text-fg-muted" />
          </a>

          <Link
            to="/universe"
            className="flex items-center justify-between border border-line bg-[#06184c] p-5 transition-colors hover:border-mv-cyan"
          >
            <div>
              <span className="font-mono text-[10px] uppercase text-fg-subtle">
                3D Space + Dark Sectors
              </span>
              <p className="anton-display mt-1 text-2xl text-white">PROJECT UNIVERSE</p>
            </div>
            <ArrowUpRight className="h-5 w-5 text-fg-muted" />
          </Link>

          <Link
            to="/bulletin"
            className="flex items-center justify-between border border-line bg-[#06184c] p-5 transition-colors hover:border-amber-300"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-amber-300">
                <Pin className="h-3.5 w-3.5" />
                Red String Room
              </span>
              <p className="anton-display mt-1 text-2xl text-white">BULLETIN BOARD</p>
            </div>
            <ArrowUpRight className="h-5 w-5 text-fg-muted" />
          </Link>

          <Link
            to="/deep-space"
            className="flex items-center justify-between border border-sky-400/40 bg-[#06184c] p-5 transition-colors hover:border-sky-300 sm:col-span-2"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                Earth · Milky Way · 20 Constellations
              </span>
              <p className="anton-display mt-1 text-2xl text-white">CELESTIAL STAR ATLAS</p>
            </div>
            <ArrowUpRight className="h-5 w-5 text-sky-300" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
