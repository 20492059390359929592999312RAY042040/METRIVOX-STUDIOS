import { motion } from 'framer-motion';
import type { ProjectRecord } from '../../types/studio';
import { ProjectSequenceNav } from './ProjectSequenceNav';

export function AspenPage({ project }: { project: ProjectRecord }) {
  return (
    <article className="min-h-screen bg-[#060E1C] text-fg">
      {/* Alpine Glass Studio Twilight Hero */}
      <section className="relative min-h-[76vh] overflow-hidden border-b border-aspen-ice/25">
        <img
          src={project.image}
          alt={project.imageAlt}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
          referrerPolicy="no-referrer"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#060E1C] via-[#060E1C]/45 to-[#060E1C]/20"
        />

        <div className="relative z-10 mx-auto flex min-h-[76vh] max-w-[1380px] flex-col justify-end px-5 pb-16 pt-28 sm:px-8 lg:px-10 lg:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl"
          >
            <p className="font-mono text-xs tracking-[0.16em] text-aspen-ice uppercase">
              CH.05 &middot; {project.category} &middot; {project.status}
            </p>
            <h1 className="mt-4 font-display text-[clamp(3.25rem,7vw,6rem)] font-extrabold leading-[0.94] tracking-[-0.03em] text-white">
              {project.name}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-sky-100/85">
              {project.description}
            </p>

            <div className="mt-8">
              <span className="inline-block border border-aspen-ice/40 bg-[#060E1C]/75 px-4 py-2 font-mono text-xs tracking-[0.08em] text-aspen-ice uppercase">
                {project.status}
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Collective Framing */}
      <section className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-1 gap-8 border border-aspen-ice/25 bg-[#0A172B] p-8 chamfer-corner sm:p-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <p className="font-mono text-xs tracking-[0.14em] text-aspen-ice uppercase">
              Creative Studio Team
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
              {project.statement}
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-fg-muted">
              ASPEN brings together the creative studio team and associated projects operating
              alongside Metrivox Studios. Dedicated team profiles and associated project releases
              will be added here as they are published.
            </p>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <span className="inline-block border border-aspen-ice/35 px-4 py-2 font-mono text-xs tracking-[0.1em] text-aspen-ice uppercase">
              Coming Soon
            </span>
          </div>
        </div>
      </section>

      <ProjectSequenceNav currentSlug={project.slug} />
    </article>
  );
}
