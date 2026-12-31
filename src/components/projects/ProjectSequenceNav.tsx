import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Orbit } from 'lucide-react';
import { PROJECTS } from '../../data/projects';
import type { ProjectId } from '../../types/studio';

interface ProjectSequenceNavProps {
  currentSlug: ProjectId;
}

export function ProjectSequenceNav({ currentSlug }: ProjectSequenceNavProps) {
  const idx = PROJECTS.findIndex((p) => p.slug === currentSlug);
  const prev = PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length];
  const next = PROJECTS[(idx + 1) % PROJECTS.length];

  return (
    <nav aria-label="Project sequence" className="border-t border-line bg-[#020B28]">
      <div className="mx-auto flex max-w-[1380px] flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <Link
          to={`/projects/${prev.slug}`}
          className="group inline-flex items-center gap-3 text-fg-muted transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-fg-subtle">
              Prev &middot; CH.{prev.code}
            </p>
            <p className="font-display text-lg font-bold text-white">{prev.name}</p>
          </div>
        </Link>

        <Link
          to="/universe"
          className="inline-flex h-10 items-center justify-center gap-2 border border-line bg-[#041856] px-5 font-mono text-xs text-mv-cyan transition-colors hover:border-mv-cyan hover:text-white chamfer-sm"
        >
          <Orbit className="h-3.5 w-3.5" />
          <span>3D Universe</span>
        </Link>

        <Link
          to={`/projects/${next.slug}`}
          className="group inline-flex items-center justify-end gap-3 text-right text-fg-muted transition-colors hover:text-white"
        >
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-fg-subtle">
              Next &middot; CH.{next.code}
            </p>
            <p className="font-display text-lg font-bold text-white">{next.name}</p>
          </div>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </nav>
  );
}
