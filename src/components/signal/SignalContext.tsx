import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import {
  DEFAULT_RGB_PRESETS,
  DEFAULT_SIGNAL,
  type FeaturedMessageDoc,
  type RgbPresetDoc,
  type StudioSignalDoc,
  type StudioUpdateDoc,
} from '../../lib/studioDefaults';

interface SignalContextValue {
  signal: StudioSignalDoc;
  hasLiveSignal: boolean;
  updates: StudioUpdateDoc[];
  featuredMessages: FeaturedMessageDoc[];
  rgbPresets: RgbPresetDoc[];
  refreshPublicLists: () => Promise<void>;
}

const SignalContext = createContext<SignalContextValue | null>(null);

export function SignalProvider({ children }: { children: ReactNode }) {
  const [signal, setSignal] = useState<StudioSignalDoc>(DEFAULT_SIGNAL);
  const [hasLiveSignal, setHasLiveSignal] = useState(false);
  const [updates, setUpdates] = useState<StudioUpdateDoc[]>([]);
  const [featuredMessages, setFeaturedMessages] = useState<FeaturedMessageDoc[]>([]);
  const [rgbPresets, setRgbPresets] = useState<RgbPresetDoc[]>(DEFAULT_RGB_PRESETS);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'studio_signal', 'current'),
      (snap) => {
        if (snap.exists()) {
          setHasLiveSignal(true);
          setSignal({ ...DEFAULT_SIGNAL, ...(snap.data() as Partial<StudioSignalDoc>) });
        } else {
          setHasLiveSignal(false);
          setSignal(DEFAULT_SIGNAL);
        }
      },
      (err) => {
        console.warn('Signal stream unavailable:', err.message);
      },
    );
    return unsub;
  }, []);

  const refreshPublicLists = async () => {
    try {
      const uQuery = query(
        collection(db, 'studio_updates'),
        where('published', '==', true),
        orderBy('createdAt', 'desc'),
        limit(12),
      );
      const uSnap = await getDocs(uQuery);
      setUpdates(
        uSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudioUpdateDoc, 'id'>) })),
      );
    } catch {
      // Optional before index/first post
    }
    try {
      const mQuery = query(
        collection(db, 'featured_messages'),
        orderBy('featuredAt', 'desc'),
        limit(12),
      );
      const mSnap = await getDocs(mQuery);
      setFeaturedMessages(
        mSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FeaturedMessageDoc, 'id'>) })),
      );
    } catch {
      // Optional
    }
    try {
      const rQuery = query(collection(db, 'rgb_presets'), limit(12));
      const rSnap = await getDocs(rQuery);
      if (!rSnap.empty) {
        setRgbPresets(
          rSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RgbPresetDoc, 'id'>) })),
        );
      }
    } catch {
      // Keep default presets
    }
  };

  useEffect(() => {
    void refreshPublicLists();
  }, []);

  return (
    <SignalContext.Provider
      value={{
        signal,
        hasLiveSignal,
        updates,
        featuredMessages,
        rgbPresets,
        refreshPublicLists,
      }}
    >
      {children}
    </SignalContext.Provider>
  );
}

export function useSignal() {
  const ctx = useContext(SignalContext);
  if (!ctx) throw new Error('useSignal must be used inside SignalProvider');
  return ctx;
}
