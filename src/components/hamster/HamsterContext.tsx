import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  DEFAULT_HAMSTER,
  tsToMillis,
  type CommunityPollDoc,
  type HamsterJournalDoc,
  type HamsterMood,
  type HamsterStateDoc,
} from '../../lib/studioDefaults';

const COOLDOWN_FEED_MS = 16000;
const COOLDOWN_PET_MS = 11000;
const COOLDOWN_PLAY_MS = 16000;
const STATS_STORAGE_KEY = 'mvx_hammy_cage_stats_v1';

export type HammyActivity =
  | 'idle'
  | 'walking'
  | 'eating'
  | 'drinking'
  | 'wheel'
  | 'chasing'
  | 'sleeping'
  | 'petted'
  | 'waving';

export type EscapeMode = 'bottom-run' | 'left-corner';

interface LocalCageStats {
  foodLevel: number;
  waterLevel: number;
  energyLevel: number;
  wheelLaps: number;
  seedsDropped: number;
  caughtCount: number;
  happiness: number;
}

const DEFAULT_LOCAL_STATS: LocalCageStats = {
  foodLevel: 72,
  waterLevel: 80,
  energyLevel: 88,
  wheelLaps: 14,
  seedsDropped: 0,
  caughtCount: 0,
  happiness: 94,
};

interface HamsterContextValue {
  hamster: HamsterStateDoc;
  hasLiveDoc: boolean;
  journal: HamsterJournalDoc[];
  namingPoll: CommunityPollDoc | null;
  actionFeedback: string | null;
  busyAction: string | null;
  cooldownLeft: { feed: number; pet: number; play: number };
  cageStats: LocalCageStats;
  activity: HammyActivity;
  setActivity: (a: HammyActivity) => void;
  escaped: boolean;
  escapeMode: EscapeMode;
  justCaught: boolean;
  triggerEscape: () => void;
  catchHammy: () => void;
  feedHamster: (visitorName?: string) => Promise<void>;
  refillWater: () => void;
  petHamster: (visitorName?: string) => Promise<void>;
  playHamster: (visitorName?: string) => Promise<void>;
  recordWheelLap: () => void;
  recordSeedDrop: () => void;
  voteInPoll: (pollId: string, optionIndex: number) => Promise<void>;
  votedPollIds: string[];
  clearFeedback: () => void;
}

const HamsterContext = createContext<HamsterContextValue | null>(null);
const VOTED_STORAGE_KEY = 'mvx_voted_polls_v1';

export function HamsterProvider({ children }: { children: ReactNode }) {
  const [hamster, setHamster] = useState<HamsterStateDoc>(DEFAULT_HAMSTER);
  const [hasLiveDoc, setHasLiveDoc] = useState(false);
  const [journal, setJournal] = useState<HamsterJournalDoc[]>([]);
  const [namingPoll, setNamingPoll] = useState<CommunityPollDoc | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activity, setActivity] = useState<HammyActivity>('walking');

  // Connected Escape Event state across entire site
  const [escaped, setEscaped] = useState(false);
  const [escapeMode, setEscapeMode] = useState<EscapeMode>('bottom-run');
  const [justCaught, setJustCaught] = useState(false);
  const escapeTimerRef = useRef<number | null>(null);

  const [cageStats, setCageStats] = useState<LocalCageStats>(() => {
    try {
      const raw = localStorage.getItem(STATS_STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_LOCAL_STATS, ...(JSON.parse(raw) as Partial<LocalCageStats>) };
      }
    } catch {
      // Fallback defaults
    }
    return DEFAULT_LOCAL_STATS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(cageStats));
    } catch {
      // Ignore quota
    }
  }, [cageStats]);

  const [votedPollIds, setVotedPollIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(VOTED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Live subscription to shared Firestore hamster doc
  useEffect(() => {
    const ref = doc(db, 'hamster_state', 'main');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as HamsterStateDoc;
          setHasLiveDoc(true);
          // Always ensure our resident displays cleanly as Hammy unless renamed explicitly via admin poll
          setHamster({
            ...data,
            name: !data.name || data.name.includes('Barnaby') ? 'Hammy' : data.name,
          });
        } else {
          setHasLiveDoc(false);
          setHamster(DEFAULT_HAMSTER);
        }
      },
      (error) => {
        console.warn('Hammy live stream unavailable:', error.message);
      },
    );
    return unsub;
  }, []);

  // Load curated hamster journal + active naming poll
  useEffect(() => {
    let active = true;
    async function loadExtras() {
      try {
        const jQuery = query(
          collection(db, 'hamster_journal'),
          orderBy('createdAt', 'desc'),
          limit(10),
        );
        const jSnap = await getDocs(jQuery);
        if (active) {
          setJournal(
            jSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<HamsterJournalDoc, 'id'>),
            })),
          );
        }
      } catch {
        // Optional
      }
      try {
        const pQuery = query(collection(db, 'polls'), where('active', '==', true), limit(4));
        const pSnap = await getDocs(pQuery);
        if (active) {
          const all = pSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CommunityPollDoc, 'id'>),
          }));
          setNamingPoll(all.find((p) => p.kind === 'hamster_name') ?? all[0] ?? null);
        }
      } catch {
        // Optional
      }
    }
    void loadExtras();
    return () => {
      active = false;
    };
  }, []);

  // Cooldown clock ticker + gentle non-harmful meter drift so Hammy always feels alive!
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    const lifeTimer = window.setInterval(() => {
      setCageStats((prev) => ({
        ...prev,
        foodLevel: Math.max(18, prev.foodLevel - 1),
        waterLevel: Math.max(22, prev.waterLevel - 1),
        energyLevel: Math.min(100, Math.max(25, prev.energyLevel + (Math.random() > 0.5 ? 1 : -1))),
      }));
    }, 18000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(lifeTimer);
    };
  }, []);

  // Rare spontaneous Escape Event (every ~8–15 minutes, persisted per session so reloads don't spam escapes)
  useEffect(() => {
    if (escaped) return;
    const ESCAPE_KEY = 'metrivox_hammy_next_escape_v1';
    const minGap = 8 * 60_000;
    const maxExtra = 7 * 60_000;
    let nextAt = Date.now() + minGap + Math.floor(Math.random() * maxExtra);
    try {
      const stored = Number(sessionStorage.getItem(ESCAPE_KEY));
      if (Number.isFinite(stored) && stored > Date.now() + 30_000) {
        nextAt = stored;
      } else {
        sessionStorage.setItem(ESCAPE_KEY, String(nextAt));
      }
    } catch {
      // ignore storage errors
    }

    const waitMs = Math.max(30_000, nextAt - Date.now());
    escapeTimerRef.current = window.setTimeout(() => {
      try {
        sessionStorage.removeItem(ESCAPE_KEY);
      } catch {
        // ignore
      }
      setEscapeMode(Math.random() < 0.55 ? 'bottom-run' : 'left-corner');
      setEscaped(true);
    }, waitMs);
    return () => {
      if (escapeTimerRef.current) window.clearTimeout(escapeTimerRef.current);
    };
  }, [escaped]);

  const flashFeedback = useCallback((msg: string) => {
    setActionFeedback(msg);
    window.setTimeout(() => {
      setActionFeedback((curr) => (curr === msg ? null : curr));
    }, 3600);
  }, []);

  const triggerEscape = useCallback(() => {
    try {
      sessionStorage.removeItem('metrivox_hammy_next_escape_v1');
    } catch {
      // ignore
    }
    setEscapeMode(Math.random() < 0.5 ? 'bottom-run' : 'left-corner');
    setEscaped(true);
    flashFeedback('Oops—Hammy slipped past the latch!');
  }, [flashFeedback]);

  const catchHammy = useCallback(() => {
    if (!escaped) return;
    setEscaped(false);
    setJustCaught(true);
    setActivity('waving');
    setCageStats((prev) => ({
      ...prev,
      caughtCount: prev.caughtCount + 1,
      happiness: Math.min(100, prev.happiness + 8),
    }));
    flashFeedback('Caught him! Hammy is safely back inside his cage.');
    window.setTimeout(() => setJustCaught(false), 3200);
    window.setTimeout(() => setActivity('walking'), 2800);
  }, [escaped, flashFeedback]);

  const feedMs = Math.max(0, COOLDOWN_FEED_MS - (nowMs - tsToMillis(hamster.lastFedAt)));
  const petMs = Math.max(0, COOLDOWN_PET_MS - (nowMs - tsToMillis(hamster.lastPetAt)));
  const playMs = Math.max(0, COOLDOWN_PLAY_MS - (nowMs - tsToMillis(hamster.lastPlayedAt)));

  const sanitizeLabel = (raw?: string) => {
    const trimmed = (raw ?? 'Visitor').trim().slice(0, 32);
    return trimmed || 'Visitor';
  };

  const recordSeedDrop = useCallback(() => {
    setCageStats((prev) => ({
      ...prev,
      foodLevel: Math.min(100, prev.foodLevel + 8),
      seedsDropped: prev.seedsDropped + 1,
      happiness: Math.min(100, prev.happiness + 2),
    }));
    setActivity('eating');
  }, []);

  const recordWheelLap = useCallback(() => {
    setCageStats((prev) => ({
      ...prev,
      wheelLaps: prev.wheelLaps + 1,
      energyLevel: Math.max(25, prev.energyLevel - 2),
      happiness: Math.min(100, prev.happiness + 1),
    }));
  }, []);

  const refillWater = useCallback(() => {
    setCageStats((prev) => ({
      ...prev,
      waterLevel: 100,
      happiness: Math.min(100, prev.happiness + 4),
    }));
    setActivity('drinking');
    flashFeedback('Water bottle topped off! Hammy trots over for a sip.');
  }, [flashFeedback]);

  const feedHamster = useCallback(
    async (visitorName?: string) => {
      if (busyAction) return;
      setCageStats((prev) => ({
        ...prev,
        foodLevel: Math.min(100, prev.foodLevel + 28),
        seedsDropped: prev.seedsDropped + 3,
        happiness: Math.min(100, prev.happiness + 5),
      }));
      setActivity('eating');
      if (!hasLiveDoc) {
        setHamster((prev) => ({
          ...prev,
          mood: 'eating',
          totalFeeds: prev.totalFeeds + 1,
          totalInteractions: prev.totalInteractions + 1,
          lastActorLabel: sanitizeLabel(visitorName),
        }));
        flashFeedback('Refilled Hammy’s sunflower seed bowl!');
        return;
      }
      if (feedMs > 0) {
        flashFeedback(`Extra seed dropped! Shared bowl ready in ${Math.ceil(feedMs / 1000)}s.`);
        return;
      }
      setBusyAction('feed');
      try {
        await updateDoc(doc(db, 'hamster_state', 'main'), {
          mood: 'eating' as HamsterMood,
          totalFeeds: hamster.totalFeeds + 1,
          totalInteractions: hamster.totalInteractions + 1,
          lastFedAt: serverTimestamp(),
          lastActorLabel: sanitizeLabel(visitorName),
          updatedAt: serverTimestamp(),
        });
        flashFeedback('Shared seed bowl refilled for Hammy!');
      } catch (err) {
        flashFeedback('Seed dropped locally! Shared counter cools down for a moment.');
        try {
          handleFirestoreError(err, OperationType.UPDATE, 'hamster_state/main');
        } catch {
          // Logged
        }
      } finally {
        setBusyAction(null);
      }
    },
    [busyAction, feedMs, flashFeedback, hamster.totalFeeds, hamster.totalInteractions, hasLiveDoc],
  );

  const petHamster = useCallback(
    async (visitorName?: string) => {
      if (busyAction) return;
      setCageStats((prev) => ({
        ...prev,
        happiness: Math.min(100, prev.happiness + 7),
      }));
      setActivity('petted');
      const nextMood: HamsterMood = Math.random() > 0.72 ? 'silly' : 'happy';
      if (!hasLiveDoc) {
        setHamster((prev) => ({
          ...prev,
          mood: nextMood,
          totalPets: prev.totalPets + 1,
          totalInteractions: prev.totalInteractions + 1,
          lastActorLabel: sanitizeLabel(visitorName),
        }));
        flashFeedback(nextMood === 'silly' ? 'Hammy did a joyful cheek wiggle!' : 'Hammy loved the pets.');
        return;
      }
      if (petMs > 0) {
        flashFeedback(`Still happy from the last pat! Shared count ready in ${Math.ceil(petMs / 1000)}s.`);
        return;
      }
      setBusyAction('pet');
      try {
        await updateDoc(doc(db, 'hamster_state', 'main'), {
          mood: nextMood,
          totalPets: hamster.totalPets + 1,
          totalInteractions: hamster.totalInteractions + 1,
          lastPetAt: serverTimestamp(),
          lastActorLabel: sanitizeLabel(visitorName),
          updatedAt: serverTimestamp(),
        });
        flashFeedback(nextMood === 'silly' ? 'Hammy did a joyful cheek wiggle!' : 'Hammy loved the pets.');
      } catch (err) {
        flashFeedback('Soaking in the pets!');
        try {
          handleFirestoreError(err, OperationType.UPDATE, 'hamster_state/main');
        } catch {
          // Logged
        }
      } finally {
        setBusyAction(null);
      }
    },
    [busyAction, flashFeedback, hamster.totalInteractions, hamster.totalPets, hasLiveDoc, petMs],
  );

  const playHamster = useCallback(
    async (visitorName?: string) => {
      if (busyAction) return;
      setCageStats((prev) => ({
        ...prev,
        wheelLaps: prev.wheelLaps + 3,
        energyLevel: Math.max(25, prev.energyLevel - 6),
        happiness: Math.min(100, prev.happiness + 6),
      }));
      setActivity('wheel');
      const choices: HamsterMood[] = ['running', 'exploring', 'silly'];
      const nextMood = choices[Math.floor(Math.random() * choices.length)];
      if (!hasLiveDoc) {
        setHamster((prev) => ({
          ...prev,
          mood: nextMood,
          totalPlays: prev.totalPlays + 1,
          totalInteractions: prev.totalInteractions + 1,
          lastActorLabel: sanitizeLabel(visitorName),
        }));
        flashFeedback('Hammy is zooming on the wheel!');
        return;
      }
      if (playMs > 0) {
        flashFeedback(`Extra wheel spin! Shared play cools down in ${Math.ceil(playMs / 1000)}s.`);
        return;
      }
      setBusyAction('play');
      try {
        await updateDoc(doc(db, 'hamster_state', 'main'), {
          mood: nextMood,
          totalPlays: hamster.totalPlays + 1,
          totalInteractions: hamster.totalInteractions + 1,
          lastPlayedAt: serverTimestamp(),
          lastActorLabel: sanitizeLabel(visitorName),
          updatedAt: serverTimestamp(),
        });
        flashFeedback('Hammy is zooming on the wheel!');
      } catch (err) {
        flashFeedback('Spinning fast!');
        try {
          handleFirestoreError(err, OperationType.UPDATE, 'hamster_state/main');
        } catch {
          // Logged
        }
      } finally {
        setBusyAction(null);
      }
    },
    [busyAction, flashFeedback, hamster.totalInteractions, hamster.totalPlays, hasLiveDoc, playMs],
  );

  const voteInPoll = useCallback(
    async (pollId: string, optionIndex: number) => {
      if (!namingPoll || namingPoll.id !== pollId) return;
      if (votedPollIds.includes(pollId)) {
        flashFeedback('Your vote is already counted in this browser.');
        return;
      }
      if (optionIndex < 0 || optionIndex >= namingPoll.options.length || optionIndex > 5) return;
      const slotKey = `v${optionIndex}` as 'v0' | 'v1' | 'v2' | 'v3' | 'v4' | 'v5';
      const currentVal = namingPoll[slotKey] ?? 0;
      try {
        await updateDoc(doc(db, 'polls', pollId), {
          [slotKey]: currentVal + 1,
          totalVotes: (namingPoll.totalVotes ?? 0) + 1,
          updatedAt: serverTimestamp(),
        });
        setNamingPoll((prev) =>
          prev
            ? {
                ...prev,
                [slotKey]: currentVal + 1,
                totalVotes: (prev.totalVotes ?? 0) + 1,
              }
            : prev,
        );
        const nextVoted = [...votedPollIds, pollId];
        setVotedPollIds(nextVoted);
        try {
          localStorage.setItem(VOTED_STORAGE_KEY, JSON.stringify(nextVoted));
        } catch {
          // Ignore
        }
        flashFeedback(`Voted for "${namingPoll.options[optionIndex]}"!`);
      } catch (err) {
        flashFeedback('Could not record vote right now.');
        try {
          handleFirestoreError(err, OperationType.UPDATE, `polls/${pollId}`);
        } catch {
          // Logged
        }
      }
    },
    [flashFeedback, namingPoll, votedPollIds],
  );

  return (
    <HamsterContext.Provider
      value={{
        hamster,
        hasLiveDoc,
        journal,
        namingPoll,
        actionFeedback,
        busyAction,
        cooldownLeft: {
          feed: Math.ceil(feedMs / 1000),
          pet: Math.ceil(petMs / 1000),
          play: Math.ceil(playMs / 1000),
        },
        cageStats,
        activity,
        setActivity,
        escaped,
        escapeMode,
        justCaught,
        triggerEscape,
        catchHammy,
        feedHamster,
        refillWater,
        petHamster,
        playHamster,
        recordWheelLap,
        recordSeedDrop,
        voteInPoll,
        votedPollIds,
        clearFeedback: () => setActionFeedback(null),
      }}
    >
      {children}
    </HamsterContext.Provider>
  );
}

export function useHamster() {
  const ctx = useContext(HamsterContext);
  if (!ctx) throw new Error('useHamster must be used inside HamsterProvider');
  return ctx;
}
