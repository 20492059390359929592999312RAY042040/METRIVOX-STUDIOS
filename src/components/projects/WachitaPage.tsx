import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus, Radio, Volume2, VolumeX } from 'lucide-react';
import type { ProjectRecord } from '../../types/studio';
import { ProjectSequenceNav } from './ProjectSequenceNav';
import { useDiscovery } from '../easter-eggs/DiscoveryProvider';
import { playSignalLock } from '../../utils/sound';

const TARGET_FREQ = 104.7;
const MIN_FREQ = 88.1;
const MAX_FREQ = 107.9;

interface RadioAudioRig {
  ctx: AudioContext;
  staticGain: GainNode;
  staticFilter: BiquadFilterNode;
  droneGain: GainNode;
  noiseSource: AudioBufferSourceNode;
  oscA: OscillatorNode;
  oscB: OscillatorNode;
}

export function WachitaPage({ project }: { project: ProjectRecord }) {
  const { unlock } = useDiscovery();
  const [freq, setFreq] = useState(96.3);
  const [locked, setLocked] = useState(false);
  const [radioAudioOn, setRadioAudioOn] = useState(false);

  const audioRef = useRef<RadioAudioRig | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const freqRef = useRef(freq);
  const lockedRef = useRef(locked);

  const distance = Math.abs(freq - TARGET_FREQ);
  const isExactTarget = distance < 0.05;
  const signalStrength = isExactTarget ? 100 : Math.max(0, Math.min(92, Math.round(92 - distance * 20)));

  useEffect(() => {
    freqRef.current = freq;
  }, [freq]);

  useEffect(() => {
    lockedRef.current = locked;
  }, [locked]);

  // Trigger discovery unlock + lock sound only on exact 104.7 MHz
  useEffect(() => {
    if (isExactTarget && !locked) {
      setLocked(true);
      playSignalLock();
      unlock('wachita_signal');
    } else if (!isExactTarget && locked) {
      setLocked(false);
    }
  }, [isExactTarget, locked, unlock]);

  function startRadioAudio() {
    if (audioRef.current) {
      if (audioRef.current.ctx.state === 'suspended') {
        audioRef.current.ctx.resume().catch(() => {});
      }
      setRadioAudioOn(true);
      updateAudioMix(freqRef.current, audioRef.current);
      return;
    }

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();

    // 2-second looping white noise buffer for analog FM static
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      // Blend crisp white noise with slight pink warmth for authentic FM hiss
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = white * 0.55 + lastOut * 2.2;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const staticFilter = ctx.createBiquadFilter();
    staticFilter.type = 'bandpass';
    staticFilter.frequency.value = 1650;
    staticFilter.Q.value = 0.7;

    const staticGain = ctx.createGain();
    staticGain.gain.value = 0.0001;

    noiseSource.connect(staticFilter);
    staticFilter.connect(staticGain);
    staticGain.connect(ctx.destination);
    noiseSource.start();

    // Eerie clear carrier drone heard ONLY on 104.7 MHz
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 420;

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.0001;

    const oscA = ctx.createOscillator();
    oscA.type = 'triangle';
    oscA.frequency.value = 110; // A2

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.value = 164.81; // E3 fifth

    oscA.connect(droneFilter);
    oscB.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(ctx.destination);
    oscA.start();
    oscB.start();

    const rig: RadioAudioRig = {
      ctx,
      staticGain,
      staticFilter,
      droneGain,
      noiseSource,
      oscA,
      oscB,
    };

    audioRef.current = rig;
    setRadioAudioOn(true);
    updateAudioMix(freqRef.current, rig);
  }

  function stopRadioAudio() {
    const rig = audioRef.current;
    if (!rig) return;
    const now = rig.ctx.currentTime;
    rig.staticGain.gain.setTargetAtTime(0.0001, now, 0.04);
    rig.droneGain.gain.setTargetAtTime(0.0001, now, 0.04);
    setRadioAudioOn(false);
  }

  function updateAudioMix(currentFreq: number, rig: RadioAudioRig) {
    const now = rig.ctx.currentTime;
    const diff = Math.abs(currentFreq - TARGET_FREQ);
    const exact = diff < 0.05;

    if (exact) {
      // Crystal clear on 104.7 — zero static, faint late-night carrier hum
      rig.staticGain.gain.setTargetAtTime(0.0001, now, 0.04);
      rig.droneGain.gain.setTargetAtTime(0.065, now, 0.09);
    } else {
      // Static on EVERY other frequency
      const proximityShift = 950 + ((currentFreq - MIN_FREQ) / (MAX_FREQ - MIN_FREQ)) * 1650;
      const crackleMod = 0.085 + (Math.abs(Math.sin(currentFreq * 11.7)) * 0.035);
      rig.staticFilter.frequency.setTargetAtTime(proximityShift, now, 0.03);
      rig.staticGain.gain.setTargetAtTime(crackleMod, now, 0.03);
      rig.droneGain.gain.setTargetAtTime(0.0001, now, 0.04);
    }
  }

  // Keep live audio synced as user sweeps the dial
  useEffect(() => {
    if (radioAudioOn && audioRef.current) {
      updateAudioMix(freq, audioRef.current);
    }
  }, [freq, radioAudioOn]);

  // Clean up Web Audio completely on unmount
  useEffect(() => {
    return () => {
      const rig = audioRef.current;
      if (rig) {
        try {
          rig.noiseSource.stop();
          rig.oscA.stop();
          rig.oscB.stop();
          rig.ctx.close().catch(() => {});
        } catch {
          // ignore
        }
        audioRef.current = null;
      }
    };
  }, []);

  // Live Oscilloscope Static Visualizer (jagged static everywhere except 104.7 MHz)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    function resize() {
      if (!canvas) return;
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    function draw() {
      if (!canvas || !ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const exact = Math.abs(freqRef.current - TARGET_FREQ) < 0.05;
      phase += 0.08;

      ctx.fillStyle = '#070907';
      ctx.fillRect(0, 0, w, h);

      // Center reference rule
      ctx.strokeStyle = 'rgba(208, 215, 202, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      if (exact) {
        // Locked 104.7 MHz — calm, haunting, clear crimson signal wave
        ctx.strokeStyle = '#D95143';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 3) {
          const norm = x / w;
          const env = Math.sin(norm * Math.PI);
          const y =
            h / 2 +
            Math.sin(norm * Math.PI * 6 + phase) * 14 * env +
            Math.sin(norm * Math.PI * 2 - phase * 0.5) * 6 * env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else {
        // Static snow + jagged burst lines on every other frequency
        for (let i = 0; i < 65; i += 1) {
          const sx = Math.random() * w;
          const sy = Math.random() * h;
          const alpha = 0.08 + Math.random() * 0.25;
          ctx.fillStyle = `rgba(208, 215, 202, ${alpha})`;
          ctx.fillRect(sx, sy, 2 + Math.random() * 5, 1.5);
        }

        ctx.strokeStyle = 'rgba(208, 215, 202, 0.72)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        const step = 6;
        for (let x = 0; x <= w; x += step) {
          const jitter = (Math.random() - 0.5) * (h * 0.78);
          const y = h / 2 + jitter;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      rafId = requestAnimationFrame(draw);
    }

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  function tuneTo(nextVal: number) {
    const clamped = Math.max(MIN_FREQ, Math.min(MAX_FREQ, Math.round(nextVal * 10) / 10));
    setFreq(clamped);
    // Automatically power on static when user physically tunes the dial
    if (!audioRef.current) {
      startRadioAudio();
    }
  }

  return (
    <article className="relative min-h-screen overflow-hidden bg-[#050605] text-fg">
      {/* Subtle Film Grain */}
      <div
        aria-hidden="true"
        className="film-grain pointer-events-none fixed inset-0 z-10 opacity-70"
      />

      {/* Atmospheric Horror Hero */}
      <section className="relative flex min-h-[78vh] items-end overflow-hidden border-b border-wachita-red/25">
        <img
          src={project.image}
          alt={project.imageAlt}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-80"
          referrerPolicy="no-referrer"
        />

        {/* Animated Drifting Fog Layer */}
        <div
          aria-hidden="true"
          className="animate-fog-drift pointer-events-none absolute -inset-x-24 bottom-0 h-64"
          style={{
            background:
              'radial-gradient(ellipse at 50% 80%, rgba(200,207,194,0.22) 0%, transparent 65%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#050605] via-[#050605]/45 to-transparent"
        />

        <div className="relative z-20 mx-auto w-full max-w-[1380px] px-5 pb-16 pt-28 sm:px-8 lg:px-10 lg:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-3xl"
          >
            <p className="font-mono text-xs tracking-[0.18em] text-wachita-red uppercase">
              CH.04 &middot; Small-Town Horror &middot; {project.status}
            </p>
            <h1 className="mt-4 font-display text-[clamp(3rem,6.8vw,5.75rem)] font-extrabold leading-[0.94] tracking-[-0.03em] text-wachita-fog">
              PROJECT:
              <br />
              WACHITA
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-300 sm:text-lg">
              {project.description}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Interactive Atmospheric Easter Egg: Late-Night Radio Tuner with Real Static */}
      <section className="relative z-20 mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs tracking-[0.14em] text-wachita-red uppercase">
              Field Atmosphere
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-wachita-fog sm:text-4xl">
              {project.statement}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-400">
              Every frequency on the band is dead static except one. Sweep the dial—or click Power
              On—to hear the live analog hiss cut out the second you lock onto the right signal.
            </p>
          </div>

          <div
            className={`relative border bg-[#0A0C0A] p-6 chamfer-corner sm:p-8 lg:col-span-7 ${
              isExactTarget ? 'border-wachita-red/70' : 'border-wachita-fog/20'
            }`}
          >
            {/* Subtle CRT static overlay across faceplate whenever NOT on 104.7 */}
            {!isExactTarget ? (
              <div
                aria-hidden="true"
                className="film-grain pointer-events-none absolute inset-0 opacity-90"
              />
            ) : null}

            <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <Radio
                  className={`h-4 w-4 ${isExactTarget ? 'text-wachita-red' : 'text-wachita-fog/70'}`}
                  aria-hidden="true"
                />
                <span className="font-mono text-xs tracking-[0.1em] text-wachita-fog uppercase">
                  Night Frequency Tuner
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => (radioAudioOn ? stopRadioAudio() : startRadioAudio())}
                  aria-pressed={radioAudioOn}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 border px-3 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors ${
                    radioAudioOn
                      ? 'border-wachita-red bg-wachita-red/15 text-wachita-red'
                      : 'border-white/20 text-neutral-300 hover:border-white hover:text-white'
                  }`}
                >
                  {radioAudioOn ? (
                    <>
                      <Volume2 className="h-3 w-3" />
                      <span>Radio On</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3 w-3" />
                      <span>Power Audio</span>
                    </>
                  )}
                </button>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isExactTarget ? 'text-wachita-red' : 'text-neutral-500'
                  }`}
                >
                  {isExactTarget ? 'CLEAR · 104.7' : 'STATIC'}
                </span>
              </div>
            </div>

            {/* Live Oscilloscope Static Visualizer */}
            <div className="relative mt-6 overflow-hidden border border-white/10 bg-[#070907]">
              <canvas ref={canvasRef} className="block h-20 w-full" aria-hidden="true" />
              <span
                className={`pointer-events-none absolute right-2.5 bottom-1.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
                  isExactTarget ? 'text-wachita-red' : 'text-neutral-500'
                }`}
              >
                {isExactTarget ? 'CARRIER LOCKED' : `NOISE FLOOR · SIG ${signalStrength}%`}
              </span>
            </div>

            <div className="relative mt-7 flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={() => tuneTo(freq - 0.1)}
                aria-label="Tune down 0.1 MHz"
                className="flex h-10 w-10 cursor-pointer items-center justify-center border border-white/15 text-wachita-fog transition-colors hover:border-white hover:text-white"
              >
                <Minus className="h-4 w-4" />
              </button>

              <p className="min-w-[160px] text-center font-mono text-4xl font-semibold tabular-nums tracking-tight text-white sm:text-5xl">
                {freq.toFixed(1)}{' '}
                <span className="text-base font-normal text-neutral-500">MHz</span>
              </p>

              <button
                type="button"
                onClick={() => tuneTo(freq + 0.1)}
                aria-label="Tune up 0.1 MHz"
                className="flex h-10 w-10 cursor-pointer items-center justify-center border border-white/15 text-wachita-fog transition-colors hover:border-white hover:text-white"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mt-6">
              <input
                type="range"
                min={MIN_FREQ}
                max={MAX_FREQ}
                step={0.1}
                value={freq}
                aria-label="Tune radio frequency"
                onChange={(e) => tuneTo(parseFloat(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none bg-white/15 accent-[#D1483B]"
              />
              <div className="mt-2 flex justify-between font-mono text-[10px] tabular-nums text-neutral-500">
                <span>88.1</span>
                <span>95.0</span>
                <span>101.5</span>
                <span>107.9</span>
              </div>
            </div>

            <div className="relative mt-7 border-t border-white/10 pt-5 font-mono text-xs leading-relaxed">
              {isExactTarget ? (
                <div className="space-y-2 text-wachita-fog">
                  <p className="text-wachita-red">[TRANSMISSION INTERCEPTED — 02:14 AM]</p>
                  <p>
                    “If you’re still driving past the diner on Main… leave the headlights on. The
                    fog moves closer when the streetlamp blinks.”
                  </p>
                </div>
              ) : (
                <p className="text-neutral-400">
                  SHHHHKK—STATIC—KRRRR…{' '}
                  <span className="text-neutral-500">
                    Nothing clear on {freq.toFixed(1)} MHz. Keep sweeping the dial.
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <ProjectSequenceNav currentSlug={project.slug} />
    </article>
  );
}
