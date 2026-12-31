import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSignal } from '../components/signal/SignalContext';

export function Journal() {
  const { updates } = useSignal();

  return (
    <div className="bg-paper text-ink">
      <section className="border-b border-ink-line bg-[#030e2c] text-white">
        <div className="mx-auto max-w-[1380px] px-5 pt-16 pb-16 sm:px-8 lg:px-10 lg:pt-24 lg:pb-20">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-mv-cyan">
            Dispatches & Notes
          </span>
          <h1 className="anton-display mt-3 text-[clamp(3.6rem,9vw,7.4rem)] text-white">
            JOURNAL
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        {updates.length === 0 ? (
          <div className="border border-ink-line bg-white p-10 sm:p-16">
            <span className="font-mono text-xs uppercase tracking-[0.14em] text-royal">
              Coming Soon
            </span>
            <h2 className="anton-display mt-3 text-[clamp(3rem,6vw,5rem)] text-ink">
              FIRST ENTRY IN PROGRESS
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">
              Long-form studio notes, behind-the-scenes stories, and project devlogs will land here.
              For shorter live notes right now, check The Metrivox Signal.
            </p>
            <Link
              to="/signal"
              className="mt-8 inline-flex h-12 items-center gap-2 bg-royal px-7 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-ink"
            >
              <span>Open The Signal</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-ink-line border-t border-b border-ink-line">
            {updates.map((u) => (
              <article key={u.id} className="grid grid-cols-1 gap-4 py-10 lg:grid-cols-12">
                <span className="font-mono text-xs uppercase tracking-[0.12em] text-royal lg:col-span-3">
                  {u.category}
                </span>
                <div className="lg:col-span-9">
                  <h2 className="anton-display text-4xl text-ink">{u.title}</h2>
                  <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted whitespace-pre-line">
                    {u.body}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
