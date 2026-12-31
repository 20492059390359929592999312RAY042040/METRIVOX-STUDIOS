import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Heart, Moon, Sun } from 'lucide-react';
import type { ProjectRecord } from '../../types/studio';
import { ProjectSequenceNav } from './ProjectSequenceNav';

export function EZBiblePage({ project }: { project: ProjectRecord }) {
  const [paperPreview, setPaperPreview] = useState(false);
  const [pledged, setPledged] = useState(false);

  return (
    <article className="min-h-screen bg-[#070A12] text-fg">
      {/* Reverent Sanctuary Full-Bleed Hero */}
      <section className="relative flex min-h-[76vh] items-end overflow-hidden border-b border-ez-gold/25">
        <img
          src={project.image}
          alt={project.imageAlt}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-75"
          referrerPolicy="no-referrer"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#070A12] via-[#070A12]/55 to-[#070A12]/30"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1380px] px-5 pb-14 pt-28 sm:px-8 lg:px-10 lg:pb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl"
          >
            <p className="font-mono text-xs tracking-[0.16em] text-ez-gold uppercase">
              CH.01 &middot; Highest-Priority Project
            </p>
            <h1 className="mt-4 font-display text-[clamp(3rem,6.5vw,5.5rem)] font-extrabold leading-[0.96] tracking-[-0.03em] text-white">
              {project.name}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-amber-100/90 sm:text-xl">
              {project.shortTagline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setPledged((prev) => !prev)}
                aria-pressed={pledged}
                className={`inline-flex h-11 cursor-pointer items-center gap-2 px-6 font-display text-xs font-bold tracking-[0.08em] uppercase transition-colors chamfer-sm ${
                  pledged
                    ? 'bg-white text-[#0B0D14]'
                    : 'bg-ez-gold text-[#0B0D14] hover:bg-amber-200'
                }`}
              >
                {pledged ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mission Backed</span>
                  </>
                ) : (
                  <>
                    <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Support This Mission</span>
                  </>
                )}
              </button>

              <span className="border border-ez-gold/35 bg-[#070A12]/80 px-4 py-2.5 font-mono text-xs tracking-[0.08em] text-ez-gold uppercase">
                {project.status}
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Core Conviction & Interactive Reading Atmosphere Toggle */}
      <section className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs tracking-[0.14em] text-ez-gold uppercase">
              Why It Matters
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
              Free. Open. Easy to reach.
            </h2>
            <p className="mt-5 text-base leading-[1.78] text-fg-muted">{project.description}</p>
            <p className="mt-4 text-sm leading-relaxed text-fg-subtle">
              EZBible is actively taking shape as Metrivox Studios’ flagship priority. Additional
              project details will be shared here as they are ready—no gimmicks, no paywalls, no
              shortcuts.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div
              className={`border p-8 transition-colors duration-300 chamfer-corner sm:p-10 ${
                paperPreview
                  ? 'border-[#d6ccb4] bg-[#F7F3E9] text-[#1A1814]'
                  : 'border-ez-gold/30 bg-[#0C111E] text-white'
              }`}
            >
              <div className="flex items-center justify-between gap-4 border-b border-current/15 pb-4">
                <span className="font-mono text-[11px] tracking-[0.1em] uppercase opacity-70">
                  Core Statement
                </span>
                <button
                  type="button"
                  onClick={() => setPaperPreview((prev) => !prev)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-current/25 px-3 font-mono text-[11px] transition-opacity hover:opacity-80"
                >
                  {paperPreview ? (
                    <>
                      <Moon className="h-3 w-3" />
                      <span>Dark</span>
                    </>
                  ) : (
                    <>
                      <Sun className="h-3 w-3" />
                      <span>Paper</span>
                    </>
                  )}
                </button>
              </div>

              <blockquote className="mt-7 font-display text-2xl font-bold leading-snug sm:text-3xl">
                “{project.statement}”
              </blockquote>

              <p className="mt-6 font-mono text-xs opacity-65">
                Metrivox Studios &middot; Priority Flagship
              </p>
            </div>
          </div>
        </div>
      </section>

      <ProjectSequenceNav currentSlug={project.slug} />
    </article>
  );
}
