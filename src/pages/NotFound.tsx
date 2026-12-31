import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <section className="bg-paper px-5 py-28 text-center text-ink sm:px-8">
      <p className="font-mono text-xs tracking-[0.16em] text-royal uppercase">404 &middot; Off Air</p>
      <h1 className="anton-display mt-3 text-[clamp(3.2rem,8vw,6rem)] text-ink">
        NOTHING ON THIS CHANNEL
      </h1>
      <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
        Wrong turn, or a page we haven’t built yet. Head back to the studio.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link
          to="/"
          className="inline-flex h-11 items-center bg-ink px-6 font-mono text-xs font-semibold tracking-[0.1em] uppercase text-white hover:bg-royal"
        >
          Home
        </Link>
        <Link
          to="/signal"
          className="inline-flex h-11 items-center border border-ink px-6 font-mono text-xs font-semibold tracking-[0.1em] uppercase text-ink hover:bg-ink hover:text-white"
        >
          The Signal
        </Link>
      </div>
    </section>
  );
}
