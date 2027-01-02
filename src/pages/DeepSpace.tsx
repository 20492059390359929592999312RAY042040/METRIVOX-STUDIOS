import { lazy, Suspense } from 'react';

const HiddenCosmos = lazy(() => import('../components/cosmos/HiddenCosmos'));

export function DeepSpace() {
  return (
    <div className="bg-[#020410] text-white">
      <Suspense
        fallback={
          <div className="flex h-[calc(100vh-72px)] min-h-[620px] w-full items-center justify-center bg-[#020410]">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-sky-300">
              Charting constellations…
            </p>
          </div>
        }
      >
        <HiddenCosmos />
      </Suspense>
    </div>
  );
}
