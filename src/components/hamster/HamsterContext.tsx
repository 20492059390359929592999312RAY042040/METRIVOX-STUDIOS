import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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

interface HamsterContextValue {
  hamster: HamsterStateDoc;
  hasLiveDoc: boolean;
  journal: HamsterJournalDoc[];
  namingPoll: CommunityPollDoc | null;
  actionFeedback: string | null;
  busyAction: string | null;
  cooldownLeft: { feed: number; pet: number; play: number };
  feedHamster: (visitorName?: string) => Promise<void>;
  petHamster: (visitorName?: string) => Promise<void>;
  playHamster: (visitorName?: string) => Promise<void>;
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
  const [votedPollIds, setVotedPollIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(VOTED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Live subscription to the single shared hamster document
  useEffect(() => {
    const ref = doc(db, 'hamster_state', 'main');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setHasLiveDoc(true);
          setHamster(snap.data() as HamsterStateDoc);
        } else {
          setHasLiveDoc(false);
          setHamster(DEFAULT_HAMSTER);
        }
      },
      (error) => {
        console.warn('Hamster live stream unavailable:', error.message);
      },
    );
    return unsub;
  }, []);

  // Load curated hamster journal + active naming poll (bounded one-time reads)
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
        // Optional collection empty or unavailable
      }
      try {
        const pQuery = query(
          collection(db, 'polls'),
          where('active', '==', true),
          limit(4),
        );
        const pSnap = await getDocs(pQuery);
        if (active) {
          const all = pSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CommunityPollDoc, 'id'>),
          }));
          setNamingPoll(all.find((p) => p.kind === 'hamster_name') ?? all[0] ?? null);
        }
      } catch {
        // Optional collection empty or unavailable
      }
    }
    void loadExtras();
    return () => {
      active = false;
    };
  }, []);

  // Lightweight cooldown clock ticker
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const feedMs = Math.max(0, COOLDOWN_FEED_MS - (nowMs - tsToMillis(hamster.lastFedAt)));
  const petMs = Math.max(0, COOLDOWN_PET_MS - (nowMs - tsToMillis(hamster.lastPetAt)));
  const playMs = Math.max(0, COOLDOWN_PLAY_MS - (nowMs - tsToMillis(hamster.lastPlayedAt)));

  const flashFeedback = useCallback((msg: string) => {
    setActionFeedback(msg);
    window.setTimeout(() => {
      setActionFeedback((curr) => (curr === msg ? null : curr));
    }, 3600);
  }, []);

  const sanitizeLabel = (raw?: string) => {
    const trimmed = (raw ?? 'Visitor').trim().slice(0, 32);
    return trimmed || 'Visitor';
  };

  const feedHamster = useCallback(
    async (visitorName?: string) => {
      if (busyAction) return;
      if (!hasLiveDoc) {
        setHamster((prev) => ({
          ...prev,
          mood: 'eating',
          totalFeeds: prev.totalFeeds + 1,
          totalInteractions: prev.totalInteractions + 1,
          lastActorLabel: sanitizeLabel(visitorName),
        }));
        flashFeedback('Crunchy sunflower seed delivered.');
        return;
      }
      if (feedMs > 0) {
        flashFeedback(`Still nibbling! Ready in ${Math.ceil(feedMs / 1000)}s.`);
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
        flashFeedback('Crunchy sunflower seed delivered to the shared habitat.');
      } catch (err) {
        flashFeedback('Holding steady — try again in a few seconds.');
        try {
          handleFirestoreError(err, OperationType.UPDATE, 'hamster_state/main');
        } catch {
          // Logged by handleFirestoreError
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
      const nextMood: HamsterMood = Math.random() > 0.72 ? 'silly' : 'happy';
      if (!hasLiveDoc) {
        setHamster((prev) => ({
          ...prev,
          mood: nextMood,
          totalPets: prev.totalPets + 1,
          totalInteractions: prev.totalInteractions + 1,
          lastActorLabel: sanitizeLabel(visitorName),
        }));
        flashFeedback(nextMood === 'silly' ? 'Did a tiny cheek wiggle!' : 'Warmly appreciated.');
        return;
      }
      if (petMs > 0) {
        flashFeedback(`Enjoying the last pat! Ready in ${Math.ceil(petMs / 1000)}s.`);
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
        flashFeedback(nextMood === 'silly' ? 'Did a tiny cheek wiggle!' : 'Warmly appreciated.');
      } catch (err) {
        flashFeedback('Still soaking in the pets — give it a moment.');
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
        flashFeedback(
          nextMood === 'running'
            ? 'Full speed on the brass wheel!'
            : 'Exploring the studio corners.',
        );
        return;
      }
      if (playMs > 0) {
        flashFeedback(`Catching breath! Ready in ${Math.ceil(playMs / 1000)}s.`);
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
        flashFeedback(
          nextMood === 'running'
            ? 'Full speed on the brass wheel!'
            : 'Exploring the studio corners.',
        );
      } catch (err) {
        flashFeedback('Catching breath on the wheel — try again shortly.');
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
          // Ignore storage quota errors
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
        feedHamster,
        petHamster,
        playHamster,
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
