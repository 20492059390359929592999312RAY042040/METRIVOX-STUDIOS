import { useState } from 'react';
import { Cookie, Heart, Play, Sparkles, Trophy } from 'lucide-react';
import { HamsterAvatar } from './HamsterAvatar';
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
    actionFeedback,
    busyAction,
    cooldownLeft,
    feedHamster,
    petHamster,
    playHamster,
    voteInPoll,
    votedPollIds,
  } = useHamster();
  const [visitorName, setVisitorName] = useState('');
  const [tab, setTab] = useState<'habitat' | 'journal' | 'vote'>('habitat');

  const unlockedIds = Array.from(
    new Set([
      ...hamster.unlockedDecorations,
      ...HAMSTER_DECORATIONS.filter((d) => hamster.totalInteractions >= d.unlockAt).map(
        (d) => d.id,
      ),
    ]),
  );

  const nextMilestone = HAMSTER_DECORATIONS.find((d) => hamster.totalInteractions < d.unlockAt);
  const moodLabels: Record<string, string> = {
    sleeping: 'Napping peacefully',
    eating: 'Munching seeds',
    running: 'Sprinting the wheel',
    exploring: 'Checking out the studio',
    happy: 'Feeling spoiled',
    silly: 'Doing something goofy',
  };

  const hasVoted = namingPoll ? votedPollIds.includes(namingPoll.id) : false;

  return (
    <div className="border border-ink-line bg-paper text-ink">
      {/* Top editorial bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-line px-5 py-4 sm:px-7">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            Shared Community Resident
          </span>
          <h3 className="anton-display mt-1 text-3xl text-ink sm:text-4xl">{hamster.name}</h3>
        </div>

        <div className="flex items-center border border-ink-line bg-paper-warm">
          {(['habitat', 'journal', 'vote'] as const).map((key) => (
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
              {key === 'vote' ? 'Name Vote' : key}
            </button>
          ))}
        </div>
      </div>

      {tab === 'habitat' ? (
        <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-12' : 'lg:grid-cols-12'}`}>
          {/* Stage */}
          <div className="relative flex flex-col items-center justify-center border-b border-ink-line bg-[#06184c] p-8 text-white lg:col-span-5 lg:border-r lg:border-b-0">
            <div className="studio-grid-bg pointer-events-none absolute inset-0 opacity-60" />
            <HamsterAvatar
              mood={hamster.mood}
              size={compact ? 148 : 184}
              showProps
              unlockedDecorations={unlockedIds}
              className="relative z-10"
            />
            <p className="relative z-10 mt-4 font-mono text-xs uppercase tracking-[0.12em] text-mv-cyan">
              {moodLabels[hamster.mood] ?? 'Cozy'}
            </p>
            <p className="relative z-10 mt-2 max-w-xs text-center text-xs leading-relaxed text-fg-muted">
              {hamster.customNote}
            </p>
          </div>

          {/* Interactions + Milestones */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-ink-muted">
                  One shared hamster for everyone visiting Metrivox. It never gets sick or
                  lonely—just stop by whenever.
                </p>
                <input
                  type="text"
                  maxLength={28}
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="Optional first name"
                  className="h-9 border border-ink-line bg-white px-3 text-xs text-ink placeholder:text-ink-muted/70 focus:border-royal focus:outline-none"
                />
              </div>

              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void feedHamster(visitorName)}
                  className="group flex h-12 cursor-pointer items-center justify-center gap-2 bg-royal px-4 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-ink disabled:opacity-60"
                >
                  <Cookie className="h-4 w-4" aria-hidden="true" />
                  <span>{cooldownLeft.feed > 0 ? `Feed (${cooldownLeft.feed}s)` : 'Feed'}</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void petHamster(visitorName)}
                  className="group flex h-12 cursor-pointer items-center justify-center gap-2 border border-ink bg-white px-4 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-60"
                >
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  <span>{cooldownLeft.pet > 0 ? `Pet (${cooldownLeft.pet}s)` : 'Pet'}</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void playHamster(visitorName)}
                  className="group flex h-12 cursor-pointer items-center justify-center gap-2 border border-ink bg-white px-4 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-60"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{cooldownLeft.play > 0 ? `Play (${cooldownLeft.play}s)` : 'Play'}</span>
                </button>
              </div>

              {actionFeedback ? (
                <p className="mt-4 border-l-2 border-royal bg-paper-warm px-3 py-2 font-mono text-xs text-ink">
                  {actionFeedback}
                </p>
              ) : null}

              {/* Shared counts */}
              <div className="mt-6 grid grid-cols-3 border-t border-b border-ink-line py-4 text-center font-mono">
                <div>
                  <span className="block text-xl font-semibold text-ink tabular-nums">
                    {hamster.totalFeeds}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    Seeds Fed
                  </span>
                </div>
                <div className="border-x border-ink-line">
                  <span className="block text-xl font-semibold text-ink tabular-nums">
                    {hamster.totalPets}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    Pets Given
                  </span>
                </div>
                <div>
                  <span className="block text-xl font-semibold text-ink tabular-nums">
                    {hamster.totalPlays}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    Wheel Runs
                  </span>
                </div>
              </div>
            </div>

            {/* Unlockable Habitat Items */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.1em] text-ink">
                  <Trophy className="h-3.5 w-3.5 text-royal" aria-hidden="true" />
                  Habitat Props ({unlockedIds.length}/{HAMSTER_DECORATIONS.length})
                </span>
                {nextMilestone ? (
                  <span className="font-mono text-[11px] text-ink-muted">
                    Next: {nextMilestone.label} at {nextMilestone.unlockAt}
                  </span>
                ) : (
                  <span className="font-mono text-[11px] text-royal">All props unlocked</span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {HAMSTER_DECORATIONS.map((dec) => {
                  const unlocked = unlockedIds.includes(dec.id);
                  return (
                    <span
                      key={dec.id}
                      title={dec.note}
                      className={`border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] ${
                        unlocked
                          ? 'border-ink bg-white text-ink'
                          : 'border-ink-line text-ink-muted/60 line-through'
                      }`}
                    >
                      {dec.label}
                    </span>
                  );
                })}
              </div>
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
                Journal starts here
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                As community milestones unlock, the studio adds fresh hamster notes from the
                Control Center.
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
              {namingPoll.description ? (
                <p className="mt-2 text-sm text-ink-muted">{namingPoll.description}</p>
              ) : null}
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
              <p className="mt-4 font-mono text-[11px] text-ink-muted tabular-nums">
                {namingPoll.totalVotes} total community votes
                {hasVoted ? ' · Thanks for voting.' : ' · Click a name to cast your vote.'}
              </p>
            </div>
          ) : (
            <div className="py-6 text-center">
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink">
                No active naming poll right now
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Check back soon—the studio opens community votes from the Control Center.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
