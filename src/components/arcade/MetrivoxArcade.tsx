import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { useArcade } from './ArcadeContext';
import {
  BONUS_ITEMS,
  createInitialDots,
  createInitialPowerOrbs,
  ENEMY_ROSTER,
  isWall,
  MAZE_COLS,
  MAZE_ROWS,
  MAZE_TEMPLATE,
} from './waveMaze';
import { db } from '../../lib/firebase';
import type { ArcadeScoreDoc } from '../../lib/studioDefaults';

type GamePhase = 'title' | 'playing' | 'paused' | 'stage_clear' | 'gameover';
type Dir = 'up' | 'down' | 'left' | 'right';

const DIR_VEC: Record<Dir, { dc: number; dr: number }> = {
  up: { dc: 0, dr: -1 },
  down: { dc: 0, dr: 1 },
  left: { dc: -1, dr: 0 },
  right: { dc: 1, dr: 0 },
};

const HIGH_SCORE_KEY = 'mvx_wave_runner_hi_v1';
const ACH_KEY = 'mvx_wave_runner_ach_v1';

interface EnemyEntity {
  id: string;
  color: string;
  c: number;
  r: number;
  dir: Dir;
  scatterC: number;
  scatterR: number;
  homeDelay: number;
}

class ArcadeSynth {
  private ctx: AudioContext | null = null;
  public enabled = false;

  private ensure() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public tone(freq: number, dur = 0.08, type: OscillatorType = 'square', gainVal = 0.045) {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    g.gain.setValueAtTime(gainVal, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  public chomp(alt: boolean) {
    this.tone(alt ? 520 : 410, 0.055, 'triangle', 0.045);
  }

  public powerUp() {
    this.tone(330, 0.1, 'square', 0.05);
    setTimeout(() => this.tone(494, 0.1, 'square', 0.05), 75);
    setTimeout(() => this.tone(659, 0.16, 'square', 0.05), 150);
  }

  public eatEnemy() {
    this.tone(780, 0.09, 'sawtooth', 0.05);
    setTimeout(() => this.tone(1040, 0.12, 'sawtooth', 0.05), 60);
  }

  public bonus() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.09, 'triangle', 0.05), i * 65);
    });
  }

  public hit() {
    this.tone(240, 0.14, 'sawtooth', 0.06);
    setTimeout(() => this.tone(160, 0.22, 'sawtooth', 0.06), 110);
  }

  public clear() {
    [392, 523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.12, 'square', 0.045), i * 85);
    });
  }
}

export function MetrivoxArcade() {
  const { isOpen, closeArcade } = useArcade();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const synthRef = useRef(new ArcadeSynth());

  const [phase, setPhase] = useState<GamePhase>('title');
  const [soundOn, setSoundOn] = useState(true);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(HIGH_SCORE_KEY) ?? 0) || 0;
    } catch {
      return 0;
    }
  });
  const [stage, setStage] = useState(1);
  const [lives, setLives] = useState(3);
  const [hamsterBonusCount, setHamsterBonusCount] = useState(0);
  const [achievements, setAchievements] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(ACH_KEY) ?? '[]') as string[];
    } catch {
      return [];
    }
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<ArcadeScoreDoc[]>([]);
  const [initials, setInitials] = useState('');
  const [submittedScore, setSubmittedScore] = useState(false);

  // Mutable simulation state inside ref for smooth 60fps canvas rendering
  const stateRef = useRef({
    playerC: 10,
    playerR: 11,
    dir: 'left' as Dir,
    desiredDir: 'left' as Dir,
    dots: createInitialDots(),
    orbs: createInitialPowerOrbs(),
    enemies: [] as EnemyEntity[],
    powerTimer: 0,
    moveTick: 0,
    enemyTick: 0,
    altChomp: false,
    bonusItem: null as null | { c: number; r: number; ttl: number; idx: number },
    hamsterCameo: null as null | { c: number; r: number; dir: 1 | -1; ttl: number },
    dotsCollected: 0,
    score: 0,
    stage: 1,
    lives: 3,
    hamsterSeen: false,
  });

  const unlockAchievement = useCallback((label: string) => {
    setAchievements((prev) => {
      if (prev.includes(label)) return prev;
      const next = [...prev, label];
      try {
        localStorage.setItem(ACH_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      setToastMsg(`Unlocked: ${label}`);
      window.setTimeout(() => setToastMsg((m) => (m === `Unlocked: ${label}` ? null : m)), 2800);
      return next;
    });
  }, []);

  const spawnEnemies = useCallback((stageNum: number): EnemyEntity[] => {
    return ENEMY_ROSTER.map((e, i) => ({
      id: e.id,
      color: e.color,
      c: 9 + (i % 3),
      r: 6 + (i >= 2 ? 1 : 0),
      dir: i % 2 === 0 ? 'left' : 'right',
      scatterC: e.scatter.c,
      scatterR: e.scatter.r,
      homeDelay: Math.max(0, i * 1.4 - (stageNum - 1) * 0.2),
    }));
  }, []);

  const resetPositions = useCallback(
    (stageNum: number) => {
      const s = stateRef.current;
      s.playerC = 10;
      s.playerR = 11;
      s.dir = 'left';
      s.desiredDir = 'left';
      s.powerTimer = 0;
      s.enemies = spawnEnemies(stageNum);
    },
    [spawnEnemies],
  );

  const startNewGame = useCallback(() => {
    const s = stateRef.current;
    s.score = 0;
    s.stage = 1;
    s.lives = 3;
    s.dotsCollected = 0;
    s.hamsterSeen = false;
    s.dots = createInitialDots();
    s.orbs = createInitialPowerOrbs();
    s.bonusItem = null;
    s.hamsterCameo = null;
    resetPositions(1);
    setScore(0);
    setStage(1);
    setLives(3);
    setHamsterBonusCount(0);
    setSubmittedScore(false);
    setPhase('playing');
    synthRef.current.powerUp();
  }, [resetPositions]);

  const startNextStage = useCallback(() => {
    const s = stateRef.current;
    const next = s.stage + 1;
    s.stage = next;
    s.dots = createInitialDots();
    s.orbs = createInitialPowerOrbs();
    s.bonusItem = null;
    s.hamsterCameo = null;
    resetPositions(next);
    setStage(next);
    setPhase('playing');
    unlockAchievement('Wave Cleared');
    synthRef.current.powerUp();
  }, [resetPositions, unlockAchievement]);

  const loadLeaderboard = useCallback(async () => {
    try {
      const q = query(
        collection(db, 'arcade_scores'),
        orderBy('score', 'desc'),
        limit(8),
      );
      const snap = await getDocs(q);
      setLeaderboard(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ArcadeScoreDoc, 'id'>),
        })),
      );
    } catch {
      // Optional leaderboard offline
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setPhase('title');
      void loadLeaderboard();
    }
  }, [isOpen, loadLeaderboard]);

  useEffect(() => {
    synthRef.current.enabled = soundOn;
  }, [soundOn]);

  // Keyboard bindings while arcade is open
  useEffect(() => {
    if (!isOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        closeArcade();
        return;
      }
      if (e.key.toLowerCase() === 'p') {
        setPhase((p) => (p === 'playing' ? 'paused' : p === 'paused' ? 'playing' : p));
        return;
      }
      const keyMap: Record<string, Dir> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
        W: 'up',
        S: 'down',
        A: 'left',
        D: 'right',
      };
      const mapped = keyMap[e.key];
      if (mapped) {
        e.preventDefault();
        stateRef.current.desiredDir = mapped;
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeArcade, isOpen]);

  // Core simulation & canvas draw loop
  useEffect(() => {
    if (!isOpen) return;
    let raf = 0;
    let lastTs = performance.now();

    const stepSimulation = (dt: number) => {
      const s = stateRef.current;
      if (phase !== 'playing') return;

      if (s.powerTimer > 0) {
        s.powerTimer = Math.max(0, s.powerTimer - dt);
      }

      // Bonus spawning
      if (!s.bonusItem && Math.random() < dt * 0.08 && s.dotsCollected > 12) {
        s.bonusItem = {
          c: 10,
          r: 5,
          ttl: 9,
          idx: (s.stage - 1) % BONUS_ITEMS.length,
        };
      }
      if (s.bonusItem) {
        s.bonusItem.ttl -= dt;
        if (s.bonusItem.ttl <= 0) s.bonusItem = null;
      }

      // Rare Community Hamster cameo scurrying across row 11
      if (!s.hamsterCameo && Math.random() < dt * 0.035) {
        s.hamsterCameo = {
          c: 1,
          r: 11,
          dir: 1,
          ttl: 12,
        };
        s.hamsterSeen = true;
      }
      if (s.hamsterCameo) {
        s.hamsterCameo.ttl -= dt;
        if (Math.random() < dt * 4.5) {
          const nc = s.hamsterCameo.c + s.hamsterCameo.dir;
          if (!isWall(nc, s.hamsterCameo.r)) {
            s.hamsterCameo.c = nc;
          } else {
            s.hamsterCameo.dir = (s.hamsterCameo.dir * -1) as 1 | -1;
          }
        }
        if (s.hamsterCameo.ttl <= 0) s.hamsterCameo = null;
      }

      // Player step timing
      const playerInterval = Math.max(0.115, 0.175 - (s.stage - 1) * 0.008);
      s.moveTick += dt;
      if (s.moveTick >= playerInterval) {
        s.moveTick -= playerInterval;
        const tryVec = DIR_VEC[s.desiredDir];
        if (!isWall(s.playerC + tryVec.dc, s.playerR + tryVec.dr)) {
          s.dir = s.desiredDir;
        }
        const vec = DIR_VEC[s.dir];
        let nextC = s.playerC + vec.dc;
        const nextR = s.playerR + vec.dr;
        if (nextR === 6) {
          if (nextC < 0) nextC = MAZE_COLS - 1;
          else if (nextC >= MAZE_COLS) nextC = 0;
        }
        if (!isWall(nextC, nextR)) {
          s.playerC = nextC;
          s.playerR = nextR;
        }

        const key = `${s.playerC},${s.playerR}`;
        if (s.dots.delete(key)) {
          s.dotsCollected += 1;
          s.score += 10 * s.stage;
          s.altChomp = !s.altChomp;
          synthRef.current.chomp(s.altChomp);
          setScore(s.score);
        }
        if (s.orbs.delete(key)) {
          s.score += 50;
          s.powerTimer = Math.max(4.5, 7.5 - (s.stage - 1) * 0.45);
          synthRef.current.powerUp();
          setScore(s.score);
        }
        if (s.bonusItem && s.playerC === s.bonusItem.c && s.playerR === s.bonusItem.r) {
          const item = BONUS_ITEMS[s.bonusItem.idx];
          s.score += item.points;
          s.bonusItem = null;
          setScore(s.score);
          synthRef.current.bonus();
          unlockAchievement(`Collected ${item.label}`);
        }
        if (
          s.hamsterCameo &&
          Math.abs(s.playerC - s.hamsterCameo.c) <= 0 &&
          s.playerR === s.hamsterCameo.r
        ) {
          s.score += 500;
          s.hamsterCameo = null;
          setHamsterBonusCount((v) => v + 1);
          setScore(s.score);
          synthRef.current.bonus();
          unlockAchievement('Met the Arcade Hamster');
        }

        if (s.dots.size === 0 && s.orbs.size === 0) {
          synthRef.current.clear();
          setPhase('stage_clear');
          return;
        }
      }

      // Enemy step timing
      const enemyInterval = Math.max(0.145, 0.23 - (s.stage - 1) * 0.014) * (s.powerTimer > 0 ? 1.35 : 1);
      s.enemyTick += dt;
      if (s.enemyTick >= enemyInterval) {
        s.enemyTick -= enemyInterval;
        const dirs: Dir[] = ['up', 'down', 'left', 'right'];
        const opposite: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

        for (const e of s.enemies) {
          if (e.homeDelay > 0) {
            e.homeDelay = Math.max(0, e.homeDelay - enemyInterval);
            continue;
          }
          // Step out of pen if inside rows 6-7 cols 8-12
          let targetC = s.powerTimer > 0 ? e.scatterC : s.playerC;
          let targetR = s.powerTimer > 0 ? e.scatterR : s.playerR;
          if (e.r >= 6 && e.r <= 7 && e.c >= 9 && e.c <= 11) {
            targetC = 10;
            targetR = 5;
          }

          const options = dirs.filter((d) => {
            if (d === opposite[e.dir]) return false;
            const v = DIR_VEC[d];
            return !isWall(e.c + v.dc, e.r + v.dr);
          });
          const fallback = options.length > 0 ? options : dirs.filter((d) => !isWall(e.c + DIR_VEC[d].dc, e.r + DIR_VEC[d].dr));
          if (fallback.length > 0) {
            fallback.sort((a, b) => {
              const va = DIR_VEC[a];
              const vb = DIR_VEC[b];
              const da = Math.hypot(e.c + va.dc - targetC, e.r + va.dr - targetR);
              const db = Math.hypot(e.c + vb.dc - targetC, e.r + vb.dr - targetR);
              return s.powerTimer > 0 ? db - da : da - db;
            });
            // Tiny randomness so enemies feel lively and original
            e.dir = Math.random() < 0.16 && fallback[1] ? fallback[1] : fallback[0];
          }
          const v = DIR_VEC[e.dir];
          let nc = e.c + v.dc;
          const nr = e.r + v.dr;
          if (nr === 6) {
            if (nc < 0) nc = MAZE_COLS - 1;
            else if (nc >= MAZE_COLS) nc = 0;
          }
          if (!isWall(nc, nr)) {
            e.c = nc;
            e.r = nr;
          }
        }
      }

      // Collision check
      for (const e of s.enemies) {
        if (e.c === s.playerC && e.r === s.playerR) {
          if (s.powerTimer > 0) {
            s.score += 200;
            setScore(s.score);
            e.c = 10;
            e.r = 6;
            e.homeDelay = 2.0;
            synthRef.current.eatEnemy();
            unlockAchievement('Static Cleared');
          } else {
            s.lives -= 1;
            setLives(s.lives);
            synthRef.current.hit();
            if (s.lives <= 0) {
              if (s.score > highScore) {
                setHighScore(s.score);
                try {
                  localStorage.setItem(HIGH_SCORE_KEY, String(s.score));
                } catch {
                  // Ignore storage errors
                }
              }
              setPhase('gameover');
              return;
            }
            resetPositions(s.stage);
            return;
          }
        }
      }
    };

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const s = stateRef.current;

      const tile = 32;
      const w = MAZE_COLS * tile;
      const h = MAZE_ROWS * tile;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      // Deep midnight sapphire floor
      ctx.fillStyle = '#020b28';
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural wave-grid
      ctx.strokeStyle = 'rgba(56,189,248,0.06)';
      ctx.lineWidth = 1;
      for (let c = 0; c <= MAZE_COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * tile, 0);
        ctx.lineTo(c * tile, h);
        ctx.stroke();
      }
      for (let r = 0; r <= MAZE_ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * tile);
        ctx.lineTo(w, r * tile);
        ctx.stroke();
      }

      // Ghost watermark of the real Metrivox wave-M path across the arena
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 24;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(tile * 2.5, tile * 12.2);
      ctx.lineTo(tile * 2.5, tile * 3.5);
      ctx.quadraticCurveTo(tile * 5.2, tile * 0.2, tile * 8.0, tile * 3.5);
      ctx.lineTo(tile * 8.0, tile * 9.5);
      ctx.quadraticCurveTo(tile * 10.5, tile * 13.0, tile * 13.0, tile * 9.5);
      ctx.lineTo(tile * 13.0, tile * 3.5);
      ctx.quadraticCurveTo(tile * 15.8, tile * 0.2, tile * 18.5, tile * 3.5);
      ctx.lineTo(tile * 18.5, tile * 8.8);
      ctx.stroke();
      ctx.restore();

      // Walls sculpted in royal cobalt with white tubular highlights
      for (let r = 0; r < MAZE_ROWS; r++) {
        for (let c = 0; c < MAZE_COLS; c++) {
          if (MAZE_TEMPLATE[r][c] === '#') {
            ctx.fillStyle = '#013296';
            ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.32)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(c * tile + 2.5, r * tile + 2.5, tile - 5, tile - 5);
          }
        }
      }

      // Dots
      ctx.fillStyle = '#dbeafe';
      s.dots.forEach((key) => {
        const [c, r] = key.split(',').map(Number);
        ctx.beginPath();
        ctx.arc(c * tile + tile / 2, r * tile + tile / 2, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Power orbs (pulsing cyan rings)
      const pulse = 0.8 + Math.sin(now * 0.008) * 0.2;
      s.orbs.forEach((key) => {
        const [c, r] = key.split(',').map(Number);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(c * tile + tile / 2, r * tile + tile / 2, 7.2 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(c * tile + tile / 2, r * tile + tile / 2, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Bonus project collectible
      if (s.bonusItem) {
        const b = BONUS_ITEMS[s.bonusItem.idx];
        const bx = s.bonusItem.c * tile + tile / 2;
        const by = s.bonusItem.r * tile + tile / 2;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(now * 0.003);
        ctx.fillStyle = b.color;
        ctx.fillRect(-7, -7, 14, 14);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.restore();
      }

      // Rare Community Hamster cameo
      if (s.hamsterCameo) {
        const hx = s.hamsterCameo.c * tile + tile / 2;
        const hy = s.hamsterCameo.r * tile + tile / 2;
        ctx.fillStyle = '#d9a875';
        ctx.beginPath();
        ctx.arc(hx, hy, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5d5b3';
        ctx.beginPath();
        ctx.arc(hx - 6, hy - 7, 3.5, 0, Math.PI * 2);
        ctx.arc(hx + 6, hy - 7, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(hx - 4, hy - 2, 2.5, 2.5);
        ctx.fillRect(hx + 1.5, hy - 2, 2.5, 2.5);
        ctx.fillStyle = '#013296';
        ctx.fillRect(hx - 7, hy + 4, 14, 3);
      }

      // Player: Original Metrivox Wave-Pulse Runner
      const px = s.playerC * tile + tile / 2;
      const py = s.playerR * tile + tile / 2;
      const angleMap: Record<Dir, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angleMap[s.dir]);
      const jaw = 0.25 + Math.abs(Math.sin(now * 0.012)) * 0.35;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 11.5, jaw, Math.PI * 2 - jaw);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Enemies: Original geometric studio glitches
      for (const e of s.enemies) {
        const ex = e.c * tile + tile / 2;
        const ey = e.r * tile + tile / 2;
        const frightened = s.powerTimer > 0;
        const blink = frightened && s.powerTimer < 2 && Math.floor(now / 150) % 2 === 0;
        ctx.fillStyle = frightened ? (blink ? '#f8fafc' : '#2563eb') : e.color;
        ctx.beginPath();
        ctx.moveTo(ex - 10, ey + 9);
        ctx.lineTo(ex - 10, ey - 3);
        ctx.arc(ex, ey - 3, 10, Math.PI, 0);
        ctx.lineTo(ex + 10, ey + 9);
        ctx.lineTo(ex + 5, ey + 5);
        ctx.lineTo(ex, ey + 9);
        ctx.lineTo(ex - 5, ey + 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = frightened ? '#020b28' : '#ffffff';
        ctx.fillRect(ex - 5, ey - 5, 3.5, 4);
        ctx.fillRect(ex + 1.5, ey - 5, 3.5, 4);
      }
    };

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      stepSimulation(dt);
      draw(ts);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [highScore, isOpen, phase, resetPositions, unlockAchievement]);

  async function submitHighScore(e: React.FormEvent) {
    e.preventDefault();
    if (submittedScore || score <= 0) return;
    const clean = initials.trim().toUpperCase().slice(0, 12) || 'MVX';
    try {
      await addDoc(collection(db, 'arcade_scores'), {
        initials: clean,
        score: Math.min(250000, score),
        stage: Math.min(50, stage),
        dotsCollected: Math.min(10000, stateRef.current.dotsCollected),
        hamsterSeen: stateRef.current.hamsterSeen,
        createdAt: serverTimestamp(),
      });
      setSubmittedScore(true);
      await loadLeaderboard();
    } catch {
      setSubmittedScore(true);
    }
  }

  const pressDir = (d: Dir) => {
    stateRef.current.desiredDir = d;
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Wave Runner Arcade"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[130] flex flex-col overflow-y-auto bg-[#02091c] text-white"
        >
          {/* Top cabinet bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-3.5 sm:px-8">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/l__2__bb2fe69f.png"
                alt="Metrivox Studios"
                className="h-9 w-9 object-cover ring-1 ring-white/30"
              />
              <div>
                <h2 className="anton-display text-2xl tracking-wide text-white">WAVE RUNNER</h2>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mv-cyan">
                  Metrivox Cabinet · Wave-M Maze
                </p>
              </div>
            </div>

            <div className="flex items-center gap-5 font-mono text-xs tabular-nums">
              <div>
                <span className="text-fg-subtle">SCORE </span>
                <span className="font-semibold text-white">{score}</span>
              </div>
              <div>
                <span className="text-fg-subtle">BEST </span>
                <span className="font-semibold text-ez-gold">{Math.max(highScore, score)}</span>
              </div>
              <div>
                <span className="text-fg-subtle">STAGE </span>
                <span className="font-semibold text-mv-cyan">{stage}</span>
              </div>
              <div>
                <span className="text-fg-subtle">LIVES </span>
                <span className="font-semibold text-white">{'■ '.repeat(Math.max(0, lives))}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSoundOn((v) => !v)}
                aria-label={soundOn ? 'Mute arcade sound' : 'Enable arcade sound'}
                className="flex h-9 w-9 cursor-pointer items-center justify-center border border-line text-fg-muted hover:border-mv-cyan hover:text-white"
              >
                {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              {phase === 'playing' || phase === 'paused' ? (
                <button
                  type="button"
                  onClick={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
                  aria-label={phase === 'playing' ? 'Pause game' : 'Resume game'}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center border border-line text-fg-muted hover:border-mv-cyan hover:text-white"
                >
                  {phase === 'playing' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
              ) : null}
              <button
                type="button"
                onClick={closeArcade}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-line bg-panel px-3 font-mono text-[11px] uppercase tracking-[0.08em] text-white hover:border-white"
              >
                <X className="h-3.5 w-3.5" />
                <span>Return to Site</span>
              </button>
            </div>
          </div>

          {/* Main play area */}
          <div className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col items-center justify-center gap-6 px-4 py-6 lg:flex-row lg:items-start lg:gap-10">
            <div className="relative w-full max-w-[672px]">
              <div className="relative border-2 border-mv-cyan/40 bg-[#020b28] shadow-[0_0_80px_rgba(1,50,150,0.45)]">
                <canvas
                  ref={canvasRef}
                  className="block h-auto w-full"
                  aria-label="Wave Runner maze canvas"
                />

                {toastMsg ? (
                  <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 border border-ez-gold bg-[#020b28]/95 px-4 py-1.5 font-mono text-xs text-ez-gold">
                    {toastMsg}
                  </div>
                ) : null}

                {/* Overlay states */}
                {phase === 'title' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#020b28]/88 p-6 text-center backdrop-blur-[2px]">
                    <img
                      src="/assets/aistudio/l__2__bb2fe69f.png"
                      alt=""
                      className="h-20 w-20 object-cover ring-2 ring-white/30"
                    />
                    <h3 className="anton-display mt-4 text-5xl text-white sm:text-6xl">
                      WAVE RUNNER
                    </h3>
                    <p className="mt-2 max-w-sm text-sm text-fg-muted">
                      Clear the Metrivox wave-M maze. Grab power orbs to flip Static, Glitch,
                      Deadline, and Noise. Watch for studio bonus items and a certain furry cameo.
                    </p>
                    <button
                      type="button"
                      onClick={startNewGame}
                      className="mt-6 h-12 cursor-pointer bg-white px-8 font-display text-sm tracking-[0.1em] uppercase text-[#020b28] hover:bg-mv-cyan"
                    >
                      Start Game
                    </button>
                    <p className="mt-4 font-mono text-[11px] text-fg-subtle">
                      Arrow Keys / WASD · P to Pause · Esc to Return
                    </p>
                  </div>
                ) : null}

                {phase === 'paused' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#020b28]/82 p-6 text-center">
                    <h3 className="anton-display text-5xl text-white">PAUSED</h3>
                    <button
                      type="button"
                      onClick={() => setPhase('playing')}
                      className="mt-5 h-11 cursor-pointer bg-mv-cyan px-7 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#020b28]"
                    >
                      Resume
                    </button>
                  </div>
                ) : null}

                {phase === 'stage_clear' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#020b28]/88 p-6 text-center">
                    <span className="font-mono text-xs uppercase tracking-[0.14em] text-mv-cyan">
                      Signal Clear
                    </span>
                    <h3 className="anton-display mt-1 text-5xl text-white">
                      STAGE {stage} COMPLETE
                    </h3>
                    <button
                      type="button"
                      onClick={startNextStage}
                      className="mt-6 h-12 cursor-pointer bg-white px-8 font-display text-sm tracking-[0.1em] uppercase text-[#020b28] hover:bg-mv-cyan"
                    >
                      Next Stage
                    </button>
                  </div>
                ) : null}

                {phase === 'gameover' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#020b28]/92 p-6 text-center">
                    <h3 className="anton-display text-5xl text-white">GAME OVER</h3>
                    <p className="mt-2 font-mono text-sm text-ez-gold tabular-nums">
                      Final Score: {score} · Stage {stage}
                    </p>
                    {!submittedScore && score > 0 ? (
                      <form
                        onSubmit={submitHighScore}
                        className="mt-5 flex w-full max-w-xs gap-2"
                      >
                        <input
                          type="text"
                          maxLength={12}
                          value={initials}
                          onChange={(e) => setInitials(e.target.value)}
                          placeholder="Your initials"
                          className="h-10 flex-1 border border-line bg-[#06184c] px-3 font-mono text-xs uppercase text-white focus:border-mv-cyan focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="h-10 cursor-pointer bg-mv-cyan px-4 font-mono text-xs font-semibold uppercase text-[#020b28]"
                        >
                          Post
                        </button>
                      </form>
                    ) : submittedScore ? (
                      <p className="mt-4 font-mono text-xs text-mv-cyan">
                        Score saved to the cabinet board.
                      </p>
                    ) : null}
                    <button
                      type="button"
                      onClick={startNewGame}
                      className="mt-6 inline-flex h-11 cursor-pointer items-center gap-2 bg-white px-7 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#020b28] hover:bg-mv-cyan"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Play Again</span>
                    </button>
                  </div>
                ) : null}
              </div>

              {/* Mobile D-Pad */}
              <div className="mt-4 grid grid-cols-3 gap-2 sm:hidden">
                <div />
                <button
                  type="button"
                  onClick={() => pressDir('up')}
                  className="h-12 border border-line bg-panel font-mono text-lg text-white active:bg-mv-cyan active:text-[#020b28]"
                >
                  ▲
                </button>
                <div />
                <button
                  type="button"
                  onClick={() => pressDir('left')}
                  className="h-12 border border-line bg-panel font-mono text-lg text-white active:bg-mv-cyan active:text-[#020b28]"
                >
                  ◄
                </button>
                <button
                  type="button"
                  onClick={() => pressDir('down')}
                  className="h-12 border border-line bg-panel font-mono text-lg text-white active:bg-mv-cyan active:text-[#020b28]"
                >
                  ▼
                </button>
                <button
                  type="button"
                  onClick={() => pressDir('right')}
                  className="h-12 border border-line bg-panel font-mono text-lg text-white active:bg-mv-cyan active:text-[#020b28]"
                >
                  ►
                </button>
              </div>
            </div>

            {/* Side ledger: Leaderboard + Unlocked Cabinet Badges */}
            <div className="w-full max-w-[340px] space-y-5">
              <div className="border border-line bg-[#06184c] p-5">
                <h4 className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-ez-gold">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                  High Scores
                </h4>
                {leaderboard.length === 0 ? (
                  <p className="mt-3 text-xs text-fg-muted">
                    No posted cabinet scores yet. Set the first record.
                  </p>
                ) : (
                  <ol className="mt-3 divide-y divide-line font-mono text-xs">
                    {leaderboard.map((entry, idx) => (
                      <li key={entry.id} className="flex items-center justify-between py-2">
                        <span className="text-fg-muted">
                          {idx + 1}. <strong className="text-white">{entry.initials}</strong>
                          {entry.hamsterSeen ? ' *' : ''}
                        </span>
                        <span className="text-mv-cyan tabular-nums">
                          {entry.score} · S{entry.stage}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="border border-line bg-[#06184c] p-5">
                <h4 className="font-mono text-xs uppercase tracking-[0.12em] text-fg-muted">
                  Cabinet Achievements ({achievements.length})
                </h4>
                {achievements.length === 0 ? (
                  <p className="mt-2 text-xs text-fg-subtle">
                    Clear a wave, grab a project bonus, or spot the hamster.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-1.5 font-mono text-xs text-white">
                    {achievements.map((a) => (
                      <li key={a} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 bg-ez-gold" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {hamsterBonusCount > 0 ? (
                  <p className="mt-3 font-mono text-[11px] text-ez-gold">
                    Hamster cameos spotted: {hamsterBonusCount}
                  </p>
                ) : null}
              </div>

              <div className="border border-line bg-[#06184c] p-5">
                <h4 className="font-mono text-xs uppercase tracking-[0.12em] text-fg-muted">
                  Studio Enemies
                </h4>
                <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs">
                  {ENEMY_ROSTER.map((e) => (
                    <div key={e.id} className="flex items-center gap-2 text-fg-muted">
                      <span className="h-2.5 w-2.5 shrink-0" style={{ backgroundColor: e.color }} />
                      <span>{e.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
