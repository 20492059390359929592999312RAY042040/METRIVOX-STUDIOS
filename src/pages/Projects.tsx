import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { PROJECT_CATEGORIES, PROJECTS } from '../data/projects';

export function Projects() {
  const [activeCategory, setActiveCategory] = useState<string>('All Projects');

  const visible =
    activeCategory === 'All Projects'
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === activeCategory);

  return (
    <div className="bg-paper text-ink">
      <section className="border-b border-ink-line bg-[#030e2c] text-white">
        <div className="mx-auto max-w-[1380px] px-5 pt-16 pb-16 sm:px-8 lg:px-10 lg:pt-24 lg:pb-20">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-mv-cyan">
            Official Lineup · Five Projects
          </span>
          <h1 className="anton-display mt-3 text-[clamp(3.6rem,9vw,7.4rem)] text-white">
            PROJECTS
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-fg-muted">
            Every project under Metrivox Studios carries its own tone, purpose, and personality.
          </p>

          <div className="mt-8 flex flex-wrap gap-2">
            {PROJECT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`h-9 cursor-pointer border px-4 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors ${
                  activeCategory === cat
                    ? 'border-white bg-white text-[#030e2c]'
                    : 'border-line bg-transparent text-fg-muted hover:border-mv-cyan hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] divide-y divide-ink-line px-5 sm:px-8 lg:px-10">
        {visible.map((project, idx) => (
          <article
            key={project.slug}
            className="grid grid-cols-1 gap-8 py-14 lg:grid-cols-12 lg:items-center lg:py-16"
          >
            <div className={`lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
              <Link
                to={`/projects/${project.slug}`}
                className="group block overflow-hidden border border-ink-line bg-ink"
              >
                <img
                  src={project.image}
                  alt={project.imageAlt}
                  className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </Link>
            </div>

            <div className={`lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-1 lg:pr-8' : 'lg:pl-8'}`}>
              <span
                className="font-mono text-[11px] uppercase tracking-[0.14em]"
                style={{ color: project.slug === 'ezbible' ? '#8c6218' : '#013296' }}
              >
                {project.code} / {project.category} · {project.status}
              </span>
              <h2 className="anton-display mt-3 text-[clamp(2.8rem,5vw,4.6rem)] text-ink">
                {project.name}
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-muted">
                {project.description}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  to={`/projects/${project.slug}`}
                  className="inline-flex h-11 items-center gap-2 bg-ink px-6 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:bg-royal"
                >
                  <span>Open Project</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {project.externalUrl ? (
                  <a
                    href={project.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-1.5 border border-ink px-5 font-mono text-xs uppercase tracking-[0.08em] text-ink hover:bg-ink hover:text-white"
                  >
                    <span>Visit Live</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
