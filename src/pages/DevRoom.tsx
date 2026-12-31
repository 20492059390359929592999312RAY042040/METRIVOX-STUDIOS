import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Sparkles, Terminal, Trophy, Tv } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { PROJECTS } from '../data/projects';
import { useDiscovery } from '../components/easter-eggs/DiscoveryProvider';
import { isSoundEnabled, setSoundEnabled } from '../utils/sound';

interface Spark {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
}

const SPARK_COLORS = ['#38BDF8', '#2563EB', '#F5C469', '#E87A3D', '#D1483B', '#FFFFFF'];

const COLOR_BARS = [
  '#F8FAFF',
  '#F5C469',
  '#38BDF8',
  '#22C55E',
  '#D946EF',
  '#D95143',
  '#003196',
];

export function DevRoom() {
  const { unlocked, unlockedCount, totalCount, unlock, resetDiscoveries } = useDiscovery();

  const [lines, setLines] = useState<string[]>([
    'METRIVOX STUDIOS // HIDDEN DEVELOPER ROOM',
    'Welcome behind the curtain. Type "help" for commands.',
  ]);
  const [command, setCommand] = useState('');
  const [testBars, setTestBars] = useState(false);
  const [matrixOn, setMatrixOn] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dev-matrix-mode')
      : false
  );

  // Interactive Physics Spark Sandbox
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparksRef = useRef<Spark[]>([]);
  const sparkIdRef = useRef(0);

  useEffect(() => {
    unlock('dev_room_entry');
  }, [unlock]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    function resize() {
      if (!canvas) return;
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    function step() {
      if (!canvas || !ctx) return;
      ctx.fillStyle = 'rgba(2, 11, 40, 0.28)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const next: Spark[] = [];
      for (const s of sparksRef.current) {
        s.vy += 0.22;
        s.x += s.vx;
        s.y += s.vy;

        if (s.y > canvas.height - s.size) {
          s.y = canvas.height - s.size;
          s.vy *= -0.72;
          s.vx *= 0.94;
        }
        if (s.x < s.size || s.x > canvas.width - s.size) {
          s.vx *= -0.82;
        }

        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);

        if (Math.abs(s.vy) > 0.2 || s.y < canvas.height - s.size - 1) {
          next.push(s);
        }
      }
      sparksRef.current = next.slice(-180);
      rafId = requestAnimationFrame(step);
    }

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  function burstSparksAt(x: number, y: number, count = 18) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 6;
      sparksRef.current.push({
        id: ++sparkIdRef.current,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.8,
        color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
        size: 3 + Math.random() * 4,
      });
    }
  }

  function spawnSparks(event: React.MouseEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    burstSparksAt(event.clientX - rect.left, event.clientY - rect.top);
  }

  function triggerCanvasBurst() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    burstSparksAt(canvas.width * 0.5, canvas.height * 0.35, 36);
  }

  function runCommand(event: React.FormEvent) {
    event.preventDefault();
    const raw = command.trim();
    const cmd = raw.toLowerCase();
    if (!cmd) return;
    setCommand('');

    const out: string[] = [`> ${raw}`];

    if (cmd === 'help') {
      out.push(
        'Commands: help, status, projects, sparks, broadcast, matrix, sound, wachita, clear'
      );
    } else if (cmd === 'status') {
      out.push(`Discoveries unlocked: ${unlockedCount}/${totalCount}`);
      out.push(`Audio synth: ${isSoundEnabled() ? 'ON' : 'OFF'}`);
      out.push(`Test pattern: ${testBars ? 'ON' : 'OFF'}`);
    } else if (cmd === 'projects') {
      out.push(...PROJECTS.map((p) => `[CH.${p.code}] ${p.name} — ${p.status}`));
    } else if (cmd === 'sparks') {
      triggerCanvasBurst();
      out.push('Spark burst fired in sandbox.');
    } else if (cmd === 'broadcast') {
      const next = !testBars;
      setTestBars(next);
      out.push(`Broadcast test bars: ${next ? 'ON AIR' : 'OFF'}.`);
    } else if (cmd === 'matrix') {
      const next = !matrixOn;
      setMatrixOn(next);
      document.documentElement.classList.toggle('dev-matrix-mode', next);
      out.push(`Color filter shift: ${next ? 'ENABLED' : 'STANDARD'}.`);
    } else if (cmd === 'sound') {
      const next = !isSoundEnabled();
      setSoundEnabled(next);
      out.push(`Procedural audio toggled ${next ? 'ON' : 'OFF'}.`);
    } else if (cmd === 'wachita') {
      out.push('Signal hint: Tune the dial inside Project: Wachita to 104.7 MHz.');
    } else if (cmd === 'clear') {
      setLines(['Console cleared. Type "help" anytime.']);
      return;
    } else {
      out.push(`Unknown command "${raw}". Try "help".`);
    }

    setLines((prev) => [...prev.slice(-18), ...out]);
  }

  return (
    <div className="min-h-screen text-fg studio-grid-bg">
      <div className="mx-auto max-w-[1380px] px-5 py-14 sm:px-8 lg:px-10 lg:py-20">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
          <div>
            <p className="font-mono text-xs tracking-[0.16em] text-ez-gold uppercase">
              Secret Sector [00] &middot; Access Granted
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.5rem,5vw,4.25rem)] font-extrabold leading-none tracking-[-0.03em] text-white">
              Developer Room
            </h1>
            <p className="mt-3 max-w-xl text-sm text-fg-muted">
              You actually poked around enough to find this place. Respect. Check your discoveries,
              mess with the shell, or fire sparks below.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setTestBars((prev) => !prev)}
              className="inline-flex h-10 cursor-pointer items-center gap-2 border border-line-hi bg-[#041856] px-4 font-mono text-xs uppercase text-white hover:border-mv-cyan"
            >
              <Tv className="h-3.5 w-3.5 text-mv-cyan" />
              <span>{testBars ? 'Hide Bars' : 'Test Pattern'}</span>
            </button>
            <button
              type="button"
              onClick={triggerCanvasBurst}
              className="inline-flex h-10 cursor-pointer items-center gap-2 bg-mv-cyan px-4 font-display text-xs font-bold tracking-[0.08em] uppercase text-[#021244] hover:bg-white chamfer-sm"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Spark Burst</span>
            </button>
            <Link
              to="/universe"
              className="inline-flex h-10 items-center border border-line-hi px-4 font-mono text-xs text-white hover:border-mv-cyan"
            >
              Back to Universe
            </Link>
          </div>
        </div>

        {/* Optional Broadcast Test Bars Easter Egg */}
        {testBars ? (
          <div className="mt-8 border border-line-hi bg-[#020B28] p-2">
            <div className="grid h-16 grid-cols-7 gap-0.5">
              {COLOR_BARS.map((hex) => (
                <div key={hex} style={{ backgroundColor: hex }} />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between px-2 font-mono text-[10px] tracking-[0.12em] text-fg-muted uppercase">
              <span>Metrivox Studios &middot; Master Control</span>
              <span className="text-mv-cyan">Standby Pattern</span>
            </div>
          </div>
        ) : null}

        {/* Console + Spark Sandbox */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="flex flex-col border border-mv-cyan/40 bg-[#031036] chamfer-corner lg:col-span-6">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <span className="inline-flex items-center gap-2 font-mono text-xs text-mv-cyan">
                <Terminal className="h-3.5 w-3.5" />
                <span>metrivox-shell</span>
              </span>
              <span className="font-mono text-[10px] text-fg-subtle">
                try: help · broadcast · matrix
              </span>
            </div>

            <div className="h-64 space-y-1.5 overflow-y-auto p-5 font-mono text-xs leading-relaxed text-fg-muted">
              {lines.map((line, i) => (
                <p
                  key={i}
                  className={
                    line.startsWith('>')
                      ? 'text-mv-cyan'
                      : line.startsWith('METRIVOX')
                        ? 'font-semibold text-white'
                        : ''
                  }
                >
                  {line}
                </p>
              ))}
            </div>

            <form
              onSubmit={runCommand}
              className="flex items-center gap-2 border-t border-line px-4 py-3"
            >
              <span className="font-mono text-xs text-mv-cyan">$</span>
              <input
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder="Type a command…"
                aria-label="Developer room command"
                className="w-full bg-transparent font-mono text-xs text-white placeholder:text-fg-subtle focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer border border-line px-3 py-1 font-mono text-[10px] uppercase text-white hover:border-mv-cyan"
              >
                Run
              </button>
            </form>
          </div>

          <div className="overflow-hidden border border-line bg-[#020B28] chamfer-corner lg:col-span-6">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <span className="font-mono text-xs text-fg-muted">Physics Spark Sandbox</span>
              <span className="font-mono text-[10px] text-fg-subtle">Click anywhere inside</span>
            </div>
            <canvas
              ref={canvasRef}
              onClick={spawnSparks}
              className="block h-72 w-full cursor-crosshair bg-[#020B28]"
            />
          </div>
        </div>

        {/* Discovery Trophy Vault */}
        <section className="mt-14">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
            <h2 className="inline-flex items-center gap-2.5 font-display text-2xl font-bold text-white">
              <Trophy className="h-5 w-5 text-ez-gold" />
              <span>
                Discovery Vault ({unlockedCount}/{totalCount})
              </span>
            </h2>
            {unlockedCount > 0 ? (
              <button
                type="button"
                onClick={resetDiscoveries}
                className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs text-fg-subtle hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Discoveries</span>
              </button>
            ) : null}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ACHIEVEMENTS.map((item) => {
              const earned = Boolean(unlocked[item.id]);
              return (
                <div
                  key={item.id}
                  className={`border p-5 ${
                    earned
                      ? 'border-ez-gold/50 bg-[#061D62]'
                      : 'border-line bg-[#041547]/70 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl">{earned ? item.emoji : '🔒'}</span>
                    <span
                      className={`font-mono text-[10px] tracking-[0.08em] ${
                        earned ? 'text-ez-gold' : 'text-fg-subtle'
                      }`}
                    >
                      {earned ? 'UNLOCKED' : 'LOCKED'}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-white">
                    {earned ? item.title : 'Secret Discovery'}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">
                    {earned ? item.description : item.hint}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
