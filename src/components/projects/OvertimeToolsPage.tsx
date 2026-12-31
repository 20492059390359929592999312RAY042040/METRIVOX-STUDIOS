import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { ProjectRecord } from '../../types/studio';
import { ProjectSequenceNav } from './ProjectSequenceNav';

export function OvertimeToolsPage({ project }: { project: ProjectRecord }) {
  return (
    <article className="min-h-screen bg-[#040D24] text-fg tools-grid-bg">
      {/* Precision Blueprint Split Hero */}
      <section className="border-b border-mv-cyan/25">
        <div className="mx-auto max-w-[1380px] px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <p className="font-mono text-xs tracking-[0.14em] text-mv-cyan uppercase">
                CH.03 &middot; {project.category} &middot; {project.status}
              </p>

              <h1 className="mt-4 font-display text-[clamp(2.8rem,5.5vw,4.75rem)] font-extrabold leading-[0.96] tracking-[-0.03em] text-white">
                {project.name}
              </h1>

              <p className="mt-5 text-base leading-relaxed text-fg-muted sm:text-lg">
                {project.description}
              </p>

              {project.externalUrl ? (
                <div className="mt-8 space-y-3">
                  <a
                    href={project.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 items-center gap-2.5 bg-white px-7 font-display text-xs font-bold tracking-[0.1em] uppercase text-[#021244] transition-colors hover:bg-mv-cyan chamfer-sm"
                  >
                    <span>Open Overtime Tools</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <p className="font-mono text-xs text-fg-subtle">
                    overtime-tools.netlify.app
                  </p>
                </div>
              ) : null}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="lg:col-span-7"
            >
              <div className="relative overflow-hidden border border-mv-cyan/35 bg-[#061538] chamfer-corner">
                <img
                  src={project.image}
                  alt={project.imageAlt}
                  className="aspect-[16/9] w-full object-cover object-center"
                  referrerPolicy="no-referrer"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Focused Utility Statement */}
      <section className="mx-auto max-w-[1380px] px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="grid grid-cols-1 gap-6 border border-line bg-[#061742]/90 p-8 sm:grid-cols-12 sm:items-center sm:p-10">
          <div className="sm:col-span-8">
            <p className="font-mono text-xs tracking-[0.12em] text-mv-cyan uppercase">
              Direct Access
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {project.statement}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-fg-muted">
              Overtime Tools is live online. Visit the site directly to explore the current
              collection of tools and functionality.
            </p>
          </div>
          <div className="sm:col-span-4 sm:text-right">
            {project.externalUrl ? (
              <a
                href={project.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 border border-mv-cyan px-5 font-mono text-xs text-mv-cyan transition-colors hover:bg-mv-cyan hover:text-[#021244]"
              >
                <span>Visit Live Site</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <ProjectSequenceNav currentSlug={project.slug} />
    </article>
  );
}
