import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PROJECTS } from '../../data/projects';

interface UniverseFallbackProps {
  compact?: boolean;
  reason?: string;
}

const NODE_COORDS: Record<string, { x: number; y: number }> = {
  ezbible: { x: 50, y: 20 },
  'american-table': { x: 80, y: 42 },
  'overtime-tools': { x: 68, y: 78 },
  'project-wachita': { x: 30, y: 76 },
  aspen: { x: 20, y: 42 },
};

/**
 * Interactive 2D spatial constellation fallback when WebGL is unavailable.
 */
export function UniverseFallback({ compact = false, reason }: UniverseFallbackProps) {

  return (
    <div
      className={`relative w-full overflow-hidden border border-line bg-[#031138] studio-grid-bg ${
        compact ? 'min-h-[460px]' : 'min-h-[620px]'
      }`}
    >
      <div className="relative mx-auto flex h-full max-w-5xl flex-col justify-between p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-mv-cyan">
            2D Constellation Map {reason ? `· ${reason}` : ''}
          </span>
          <span className="font-mono text-[11px] text-fg-subtle">
            Select any project node
          </span>
        </div>

        {/* SVG Threads */}
        <div className="relative my-8 aspect-[16/10] w-full">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="constThread" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.45" />
              </linearGradient>
            </defs>
            {PROJECTS.map((project) => {
              const pt = NODE_COORDS[project.slug];
              return (
                <line
                  key={project.slug}
                  x1="50"
                  y1="50"
                  x2={pt.x}
                  y2={pt.y}
                  stroke="url(#constThread)"
                  strokeWidth="0.35"
                />
              );
            })}
            <circle cx="50" cy="50" r="2.2" fill="#22D3EE" />
            <circle
              cx="50"
              cy="50"
              r="5.5"
              fill="none"
              stroke="rgba(34,211,238,0.35)"
              strokeWidth="0.25"
            />
          </svg>

          {PROJECTS.map((project) => {
            const pt = NODE_COORDS[project.slug];
            return (
              <Link
                key={project.slug}
                to={`/projects/${project.slug}`}
                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 border border-line-hi bg-[#051C63]/95 px-3 py-2 transition-all hover:scale-105 hover:border-white chamfer-sm sm:px-4 sm:py-2.5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0"
                    style={{ backgroundColor: project.accent }}
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap font-display text-xs font-bold text-white sm:text-sm">
                    {project.name}
                  </span>
                </div>
                <p className="mt-0.5 hidden text-[10px] text-fg-subtle sm:block">
                  {project.status}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
          <p className="text-xs text-fg-muted">
            All five official Metrivox Studios projects connected around the core.
          </p>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-mv-cyan hover:text-white"
          >
            <span>Directory View</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
