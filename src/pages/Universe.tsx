import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Orbit } from 'lucide-react';
import { PROJECTS } from '../data/projects';

const ProjectUniverse = lazy(() => import('../components/universe/ProjectUniverse'));

export function Universe() {
  const [viewMode, setViewMode] = useState<'3d' | 'list'>('3d');

  return (
    <div className="text-fg">
      {viewMode === '3d' ? (
        <Suspense
          fallback={
            <div className="flex h-[calc(100vh-72px)] min-h-[600px] w-full items-center justify-center bg-[#031138]">
              <p className="font-mono text-xs tracking-[0.14em] text-mv-cyan uppercase">
                Loading 3D Project Universe…
              </p>
            </div>
          }
        >
          <ProjectUniverse onSwitchToList={() => setViewMode('list')} />
        </Suspense>
      ) : (
        <section className="mx-auto max-w-[1380px] px-5 py-16 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
            <div>
              <p className="font-mono text-xs tracking-[0.14em] text-mv-cyan uppercase">
                Constellation List View
              </p>
              <h1 className="mt-2 font-display text-4xl font-extrabold text-white">
                All Five Official Projects
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className="inline-flex h-11 cursor-pointer items-center gap-2 bg-white px-5 font-display text-xs font-bold tracking-[0.08em] uppercase text-[#021244] hover:bg-mv-cyan chamfer-sm"
            >
              <Orbit className="h-4 w-4" />
              <span>Return to 3D</span>
            </button>
          </div>

          <div className="mt-8 divide-y divide-line border-b border-line">
            {PROJECTS.map((project) => (
              <Link
                key={project.slug}
                to={`/projects/${project.slug}`}
                className="group flex flex-col gap-4 py-7 transition-colors hover:bg-[#051B5E]/60 sm:flex-row sm:items-center sm:justify-between sm:px-4"
              >
                <div className="flex items-center gap-4">
                  <span
                    className="h-3 w-3 shrink-0"
                    style={{ backgroundColor: project.accent }}
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white transition-colors group-hover:text-mv-cyan">
                      {project.name}
                    </h2>
                    <p className="mt-0.5 text-sm text-fg-muted">{project.shortTagline}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-mono text-xs uppercase text-fg-subtle">{project.status}</span>
                  <ArrowRight className="h-4 w-4 text-fg-subtle transition-transform group-hover:translate-x-1 group-hover:text-white" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
