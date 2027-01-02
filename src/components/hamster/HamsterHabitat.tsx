import { useState } from 'react';
import { Cookie, Droplets, Heart, Play, Sparkles, Trophy } from 'lucide-react';
import { HammyCage } from './HammyCage';
import { useHamster } from './HamsterContext';
import { HAMSTER_DECORATIONS } from '../../lib/studioDefaults';

interface HamsterHabitatProps {
  compact?: boolean;
}

export function HamsterHabitat({ compact = false }: HamsterHabitatProps) {
  const {
    hamster,
    journal,
    namingPoll,
    cageStats,
    actionFeedback,
    busyAction,
    cooldownLeft,
    feedHamster,
    refillWater,
    petHamster,
    playHamster,
    voteInPoll,
    votedPollIds,
  } = useHamster();
  const [visitorName, setVisitorName] = useState('');
  const [tab, setTab] = useState<'cage' | 'journal' | 'vote'>('cage');

  const unlockedIds = Array.from(
    new Set([
      ...hamster.unlockedDecorations,
      ...HAMSTER_DECORATIONS.filter((d) => hamster.totalInteractions >= d.unlockAt).map((d) => d.id),
    ]),
  );

  const hasVoted = namingPoll ? votedPollIds.includes(namingPoll.id) : false;

  return (
    <div className="border border-ink-line bg-paper text-ink">
      {/* Top editorial bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-line px-5 py-4 sm:px-7">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            Shared Community Pet
          </span>
          <h3 className="anton-display mt-1 text-3xl text-ink sm:text-4xl">
            {hamster.name}&apos;s Habitat
          </h3>
        </div>

        <div className="flex items-center border border-ink-line bg-paper-warm">
          {(['cage', 'journal', 'vote'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`cursor-pointer px-4 py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                tab === key
                  ? 'bg-ink text-white'
                  : 'text-ink-muted hover:bg-white hover:text-ink'
              }`}
            >
              {key === 'vote' ? 'Polls' : key}
            </button>
          ))}
        </div>
      </div>

      {tab === 'cage' ? (
        <div className="p-5 sm:p-7">
          <HammyCage unlockedDecorations={unlockedIds} compact={compact} />

          {/* Live Care Meters */}
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Food Bowl', value: cageStats.foodLevel, color: '#d9a441' },
              { label: 'Water Bottle', value: cageStats.waterLevel, color: '#38bdf8' },
              { label: 'Energy', value: cageStats.energyLevel, color: '#22c55e' },
              { label: 'Happiness', value: cageStats.happiness, color: '#013296' },
            ].map((m) => (
              <div key={m.label} className="border border-ink-line bg-white p-3">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                  <span>{m.label}</span>
                  <span className="font-semibold text-ink tabular-nums">{m.value}%</span>
                </div>
                <div className="mt-2 h-2 w-full bg-paper-warm">
                  <div
                    className="h-full transition-all duration-500"
                    style={{ width: `${Math.min(100, m.value)}%`, backgroundColor: m.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void feedHamster(visitorName)}
              className="inline-flex h-11 cursor-pointer items-center gap-2 bg-royal px-5 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-ink disabled:opacity-60"
            >
              <Cookie className="h-4 w-4" aria-hidden="true" />
              <span>{cooldownLeft.feed > 0 ? `Feed (${cooldownLeft.feed}s)` : 'Refill Food'}</span>
            </button>

            <button
              type="button"
              onClick={refillWater}
              className="inline-flex h-11 cursor-pointer items-center gap-2 border border-ink bg-white px-5 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-mv-cyan hover:border-mv-cyan"
            >
              <Droplets className="h-4 w-4" aria-hidden="true" />
              <span>Water Sip</span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void petHamster(visitorName)}
              className="inline-flex h-11 cursor-pointer items-center gap-2 border border-ink bg-white px-5 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-60"
            >
              <Heart className="h-4 w-4" aria-hidden="true" />
              <span>{cooldownLeft.pet > 0 ? `Pet (${cooldownLeft.pet}s)` : 'Pet Hammy'}</span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void playHamster(visitorName)}
              className="inline-flex h-11 cursor-pointer items-center gap-2 border border-ink bg-white px-5 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-60"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{cooldownLeft.play > 0 ? `Wheel (${cooldownLeft.play}s)` : 'Spin Wheel'}</span>
            </button>

            <input
              type="text"
              maxLength={28}
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              placeholder="Your name (optional)"
              className="ml-auto h-11 border border-ink-line bg-white px-3 text-xs text-ink placeholder:text-ink-muted/70 focus:border-royal focus:outline-none"
            />
          </div>

          {actionFeedback ? (
            <p className="mt-4 border-l-2 border-royal bg-paper-warm px-3 py-2 font-mono text-xs text-ink">
              {actionFeedback}
            </p>
          ) : null}

          {/* Shared community counts + Props */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-ink-line pt-4 font-mono text-[11px] text-ink-muted">
            <div className="flex flex-wrap gap-5 tabular-nums">
              <span>
                <strong className="text-ink">{hamster.totalFeeds + cageStats.seedsDropped}</strong> seeds fed
              </span>
              <span>
                <strong className="text-ink">{hamster.totalPets}</strong> pets
              </span>
              <span>
                <strong className="text-ink">{hamster.totalPlays + cageStats.wheelLaps}</strong> wheel runs
              </span>
              <span>
                <strong className="text-ink">{cageStats.caughtCount}</strong> escapes caught
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-royal" aria-hidden="true" />
              {HAMSTER_DECORATIONS.map((dec) => {
                const unlocked = unlockedIds.includes(dec.id);
                return (
                  <span
                    key={dec.id}
                    title={dec.note}
                    className={`border px-2 py-0.5 text-[10px] uppercase ${
                      unlocked
                        ? 'border-ink bg-white text-ink'
                        : 'border-ink-line text-ink-muted/55 line-through'
                    }`}
                  >
                    {dec.label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {tab === 'journal' ? (
        <div className="divide-y divide-ink-line p-6 sm:p-8">
          {journal.length === 0 ? (
            <div className="py-6 text-center">
              <Sparkles className="mx-auto h-5 w-5 text-royal" aria-hidden="true" />
              <p className="mt-2 font-mono text-xs uppercase tracking-[0.12em] text-ink">
                Hammy&apos;s logbook is warming up
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                As milestones unlock, new notes about Hammy appear right here.
              </p>
            </div>
          ) : (
            journal.map((entry) => (
              <article key={entry.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-4">
                  <h4 className="font-semibold text-ink">{entry.title}</h4>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    {entry.kind}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{entry.body}</p>
              </article>
            ))
          )}
        </div>
      ) : null}

      {tab === 'vote' ? (
        <div className="p-6 sm:p-8">
          {namingPoll ? (
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-royal">
                Community Poll
              </span>
              <h4 className="anton-display mt-1 text-3xl text-ink">{namingPoll.title}</h4>
              <div className="mt-6 space-y-2.5">
                {namingPoll.options.map((opt, idx) => {
                  const key = `v${idx}` as 'v0' | 'v1' | 'v2' | 'v3' | 'v4' | 'v5';
                  const votes = namingPoll[key] ?? 0;
                  const pct =
                    namingPoll.totalVotes > 0
                      ? Math.round((votes / namingPoll.totalVotes) * 100)
                      : 0;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={hasVoted}
                      onClick={() => void voteInPoll(namingPoll.id, idx)}
                      className="relative flex h-12 w-full cursor-pointer items-center justify-between overflow-hidden border border-ink-line bg-white px-4 text-left transition-colors hover:border-royal disabled:cursor-default"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 bg-royal/12 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                      <span className="relative z-10 text-sm font-semibold text-ink">{opt}</span>
                      <span className="relative z-10 font-mono text-xs text-ink-muted tabular-nums">
                        {votes} ({pct}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center">
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink">
                No active poll right now
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Hammy already has his official name — future studio votes appear here!
              </p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
