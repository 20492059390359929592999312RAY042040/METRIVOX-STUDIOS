import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import type { ProjectRecord } from '../../types/studio';
import { ProjectSequenceNav } from './ProjectSequenceNav';

export function AmericanTablePage({ project }: { project: ProjectRecord }) {
  const [emberIntensity, setEmberIntensity] = useState(true);

  return (
    <article
      className={`min-h-screen transition-colors duration-500 ${
        emberIntensity ? 'bg-[#0F0907]' : 'bg-[#090B0E]'
      } text-fg`}
    >
      {/* Hearth-Lit Full-Bleed Cinema Hero */}
      <section className="relative min-h-[74vh] overflow-hidden border-b border-table-amber/25">
        <img
          src={project.image}
          alt={project.imageAlt}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-700 ${
            emberIntensity ? 'scale-100 saturate-110' : 'scale-[1.03] saturate-50 opacity-70'
          }`}
          referrerPolicy="no-referrer"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0D0705]/95 via-[#0D0705]/60 to-transparent"
        />

        <div className="relative z-10 mx-auto flex min-h-[74vh] max-w-[1380px] flex-col justify-end px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl"
          >
            <p className="font-mono text-xs tracking-[0.16em] text-table-amber uppercase">
              CH.02 &middot; {project.category} &middot; {project.status}
            </p>
            <h1 className="mt-4 font-display text-[clamp(3rem,6vw,5.25rem)] font-extrabold leading-[0.96] tracking-[-0.03em] text-white">
              {project.name}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-orange-100/85">
              {project.description}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setEmberIntensity((prev) => !prev)}
                aria-pressed={emberIntensity}
                className="inline-flex h-11 cursor-pointer items-center gap-2 bg-table-amber px-6 font-display text-xs font-bold tracking-[0.08em] uppercase text-[#140B06] transition-colors hover:bg-orange-300 chamfer-sm"
              >
                <Flame className="h-4 w-4" aria-hidden="true" />
                <span>Atmosphere: {emberIntensity ? 'Ember' : 'Muted'}</span>
              </button>

              <span className="border border-table-amber/40 bg-[#0F0907]/75 px-4 py-2.5 font-mono text-xs tracking-[0.08em] text-table-amber uppercase">
                Coming Soon
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Honest Coming Soon Stage */}
      <section className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-1 gap-10 border border-table-amber/25 bg-[#150E0B] p-8 chamfer-corner sm:p-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <p className="font-mono text-xs tracking-[0.14em] text-table-amber uppercase">
              Creative Direction
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
              {project.statement}
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-fg-muted">
              More details about American Table will be revealed when it is ready for public
              release. Still baking—no fake launch dates or pretend menus here.
            </p>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <span className="inline-block border border-table-amber/45 px-4 py-2 font-mono text-xs tracking-[0.1em] text-table-amber uppercase">
              Coming Soon
            </span>
          </div>
        </div>
      </section>

      <ProjectSequenceNav currentSlug={project.slug} />
    </article>
  );
}
