import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Mail } from 'lucide-react';
import { getCentralMailboxStatus } from '../lib/studioDefaults';

export function Contact() {
  const ct = getCentralMailboxStatus();

  return (
    <div className="bg-paper text-ink">
      <section className="border-b border-ink-line bg-[#030e2c] text-white">
        <div className="mx-auto max-w-[1380px] px-5 pt-16 pb-16 sm:px-8 lg:px-10 lg:pt-24 lg:pb-20">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-mv-cyan">
            Get in Touch
          </span>
          <h1 className="anton-display mt-3 text-[clamp(3.6rem,9vw,7.4rem)] text-white">
            CONTACT
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-fg-muted">
            Write directly to the studio through the Visitor Mailbox inside The Metrivox Signal.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1380px] px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="border border-ink-line bg-white p-8 sm:p-10 lg:col-span-7">
            <Mail className="h-6 w-6 text-royal" aria-hidden="true" />
            <h2 className="anton-display mt-4 text-4xl text-ink">VISITOR MAILBOX</h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
              Open daily from <strong className="text-ink">7 AM to 7 PM Central Time</strong>.
              Messages arrive in our private studio inbox—no fake forms that send nowhere.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.1em] text-royal">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {ct.formattedTime} · {ct.isOpen ? 'Open Now' : 'After Hours'}
              </span>
            </p>
            <div className="mt-8">
              <Link
                to="/signal#mailbox"
                className="inline-flex h-12 items-center gap-2 bg-ink px-7 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:bg-royal"
              >
                <span>Open Mailbox</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="border border-ink-line bg-[#06184c] p-8 text-white sm:p-10 lg:col-span-5">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-mv-cyan">
              Studio Hours
            </span>
            <p className="anton-display mt-3 text-4xl text-white">7 AM — 7 PM CT</p>
            <p className="mt-4 text-sm leading-relaxed text-fg-muted">
              Metrivox Studios is an independent creative studio. Outside mailbox hours, take a
              break, check out the projects, and stop back in the morning.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
