import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, User } from 'lucide-react';
import { STUDIO_PILLARS } from '../data/values';
import { PROJECTS } from '../data/projects';
import { BrandMark } from '../components/shared/BrandMark';

export function About() {
  const [activeTab, setActiveTab] = useState<'studio' | 'founder'>('studio');

  return (
    <div className="bg-paper text-ink">
      {/* Editorial Header */}
      <section className="relative border-b border-ink-line bg-[#030e2c] text-white">
        <Link
          to="/deep-space"
          className="absolute top-5 right-6 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-white/60 transition-colors hover:text-sky-300"
        >
          <Star className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Star Atlas</span>
        </Link>
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-10 px-5 pt-16 pb-14 sm:px-8 lg:grid-cols-12 lg:items-end lg:px-10 lg:pt-24 lg:pb-16">
          <div className="lg:col-span-8">
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-mv-cyan">
              Metrivox Studios
            </p>
            <h1 className="anton-display mt-3 text-[clamp(3.2rem,8.5vw,6.8rem)] text-white">
              ABOUT US.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-fg-muted">
              An independent studio built around faith, craft, American pride, and making useful
              things people genuinely enjoy opening.
            </p>
          </div>
          <div className="lg:col-span-4 lg:flex lg:justify-end">
            <BrandMark size={132} />
          </div>
        </div>

        {/* Clean Section Switch Tabs */}
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-10">
          <div
            role="tablist"
            aria-label="About sections"
            className="flex items-center gap-6 border-t border-white/10"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'studio'}
              onClick={() => setActiveTab('studio')}
              className={`cursor-pointer border-b-2 py-4 font-mono text-xs font-semibold uppercase tracking-[0.1em] transition-colors ${
                activeTab === 'studio'
                  ? 'border-mv-cyan text-white'
                  : 'border-transparent text-fg-muted hover:text-white'
              }`}
            >
              About Studio
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'founder'}
              onClick={() => setActiveTab('founder')}
              className={`cursor-pointer border-b-2 py-4 font-mono text-xs font-semibold uppercase tracking-[0.1em] transition-colors ${
                activeTab === 'founder'
                  ? 'border-mv-cyan text-white'
                  : 'border-transparent text-fg-muted hover:text-white'
              }`}
            >
              About Founder
            </button>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-[1380px] px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        {activeTab === 'studio' ? (
          <div>
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <h2 className="anton-display text-4xl text-ink sm:text-5xl">
                  ABOUT STUDIO
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                  We prefer calling ourselves a studio rather than a corporation. Metrivox Studios
                  is rooted in Christianity, American pride, traditional values, independence, and
                  freedom of expression—reflected naturally in the projects we choose to build.
                </p>
              </div>

              <div className="divide-y divide-ink-line border-t border-b border-ink-line lg:col-span-8">
                {STUDIO_PILLARS.map((val) => (
                  <div key={val.code} className="grid grid-cols-1 gap-3 py-7 sm:grid-cols-12">
                    <span className="font-mono text-xs text-royal tabular-nums sm:col-span-2">
                      {val.code}
                    </span>
                    <div className="sm:col-span-10">
                      <h3 className="text-xl font-bold text-ink">{val.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                        {val.summary}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Official Lineup Summary */}
            <div className="mt-20 border-t border-ink-line pt-14">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-royal">
                    Current Lineup
                  </p>
                  <h2 className="anton-display mt-2 text-4xl text-ink">OFFICIAL PROJECTS</h2>
                </div>
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-royal hover:text-ink"
                >
                  <span>Browse All</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-8 divide-y divide-ink-line border-t border-b border-ink-line">
                {PROJECTS.map((project, idx) => (
                  <Link
                    key={project.slug}
                    to={`/projects/${project.slug}`}
                    className="group grid grid-cols-1 items-center gap-3 py-5 transition-colors hover:bg-paper-warm sm:grid-cols-12 sm:px-3"
                  >
                    <span className="font-mono text-xs text-ink-muted tabular-nums sm:col-span-1">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-lg font-bold text-ink group-hover:text-royal sm:col-span-3">
                      {project.name}
                    </span>
                    <span className="text-sm text-ink-muted sm:col-span-6">
                      {project.shortTagline}
                    </span>
                    <span className="text-right font-mono text-xs uppercase text-royal sm:col-span-2">
                      {project.status}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* About Founder — cleanly framed and ready for founder's exact details */
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4">
              <div className="flex aspect-[4/5] w-full flex-col items-center justify-center border border-ink-line bg-paper-warm p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center border border-ink-line bg-paper text-ink-muted">
                  <User className="h-7 w-7" aria-hidden="true" />
                </div>
                <p className="mt-5 text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
                  Founder Portrait
                </p>
                <p className="mt-1 text-xs text-ink-muted/80">
                  Photo will appear here once added.
                </p>
              </div>
            </div>

            <div className="lg:col-span-8">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-royal">
                Leadership
              </p>
              <h2 className="anton-display mt-2 text-4xl text-ink sm:text-6xl">
                ABOUT THE FOUNDER
              </h2>

              <div className="mt-8 space-y-5 border-t border-ink-line pt-8 text-base leading-relaxed text-ink-muted">
                <p>
                  This section is reserved for the founder&rsquo;s story, background, and vision for
                  Metrivox Studios.
                </p>
                <p className="text-sm text-ink-muted/80">
                  Bio, portrait, and personal details will be added here directly from the founder.
                </p>
              </div>

              <div className="mt-10 flex flex-wrap gap-3 border-t border-ink-line pt-8">
                <button
                  type="button"
                  onClick={() => setActiveTab('studio')}
                  className="inline-flex h-11 cursor-pointer items-center border border-ink px-6 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-ink transition-colors hover:bg-ink hover:text-white"
                >
                  View About Studio
                </button>
                <Link
                  to="/contact"
                  className="inline-flex h-11 items-center gap-2 bg-royal px-6 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:bg-ink"
                >
                  <span>Contact Studio</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
