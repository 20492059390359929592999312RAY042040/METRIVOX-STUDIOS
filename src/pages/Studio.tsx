import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { STUDIO_PILLARS } from '../data/values';
import { BrandMark } from '../components/shared/BrandMark';

export function Studio() {
  return (
    <div className="bg-paper text-ink">
      <section className="border-b border-ink-line bg-[#030e2c] text-white">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-10 px-5 pt-16 pb-16 sm:px-8 lg:grid-cols-12 lg:items-end lg:px-10 lg:pt-24 lg:pb-20">
          <div className="lg:col-span-8">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-mv-cyan">
              About Metrivox Studios
            </span>
            <h1 className="anton-display mt-3 text-[clamp(3.6rem,9vw,7.4rem)] text-white">
              A STUDIO, NOT A CORPORATION.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-fg-muted">
              We build things because they should exist, because they solve real problems, and
              because creating is worth doing well.
            </p>
          </div>
          <div className="lg:col-span-4 lg:flex lg:justify-end">
            <BrandMark size={140} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="anton-display text-4xl text-ink sm:text-5xl">WHAT SHAPES US</h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              Rooted in Christianity, American pride, traditional values, independence, and freedom
              of expression—expressed naturally through the work itself.
            </p>
          </div>

          <div className="divide-y divide-ink-line border-t border-b border-ink-line lg:col-span-8">
            {STUDIO_PILLARS.map((val) => (
              <div key={val.code} className="grid grid-cols-1 gap-3 py-7 sm:grid-cols-12">
                <span className="font-mono text-xs text-royal sm:col-span-2">{val.code}</span>
                <div className="sm:col-span-10">
                  <h3 className="text-xl font-bold text-ink">{val.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{val.summary}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-ink-line pt-10">
          <p className="anton-display text-3xl text-ink sm:text-4xl">
            CHECK IN WITH THE STUDIO
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/signal"
              className="inline-flex h-12 items-center gap-2 bg-royal px-6 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-ink"
            >
              <span>The Signal</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/projects"
              className="inline-flex h-12 items-center gap-2 border border-ink px-6 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-ink hover:bg-ink hover:text-white"
            >
              Projects
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
