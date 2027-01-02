import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Check,
  Lock,
  LogOut,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useFirebaseAuth } from '../components/firebase/FirebaseProvider';
import { useEditorAuth } from '../components/editor/EditorAuthContext';
import { EditorLoginModal } from '../components/editor/EditorLoginModal';
import { useSignal } from '../components/signal/SignalContext';
import { useHamster } from '../components/hamster/HamsterContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_HAMSTER,
  DEFAULT_RGB_PRESETS,
  DEFAULT_SIGNAL,
  HAMSTER_DECORATIONS,
  STUDIO_STATUSES,
  type HamsterMood,
  type MailboxMessageDoc,
  type StudioSignalDoc,
  type StudioStatus,
  type StudioUpdateDoc,
} from '../lib/studioDefaults';

export function ControlCenter() {
  const navigate = useNavigate();
  const { user, authReady, isAdmin, authError, signInWithGoogle, signOutUser } = useFirebaseAuth();
  const { token, username: editorUser, logout: editorLogout } = useEditorAuth();
  const { signal, rgbPresets, refreshPublicLists } = useSignal();
  const { hamster, namingPoll } = useHamster();
  const [gateOpen, setGateOpen] = useState(true);

  const [tab, setTab] = useState<'signal' | 'updates' | 'mailbox' | 'hamster' | 'polls' | 'rgb'>('signal');
  const [notice, setNotice] = useState<string | null>(null);

  // Signal draft form
  const [sigDraft, setSigDraft] = useState<StudioSignalDoc>(signal);
  useEffect(() => {
    setSigDraft(signal);
  }, [signal]);

  // Updates & Mailbox admin lists
  const [allUpdates, setAllUpdates] = useState<StudioUpdateDoc[]>([]);
  const [inbox, setInbox] = useState<MailboxMessageDoc[]>([]);
  const [newUpdateTitle, setNewUpdateTitle] = useState('');
  const [newUpdateBody, setNewUpdateBody] = useState('');
  const [newUpdateCat, setNewUpdateCat] = useState<'Studio' | 'Project' | 'Signal' | 'Note'>('Studio');

  // Hamster admin form
  const [hName, setHName] = useState(hamster.name);
  const [hMood, setHMood] = useState<HamsterMood>(hamster.mood);
  const [hNote, setHNote] = useState(hamster.customNote);
  const [journalTitle, setJournalTitle] = useState('');
  const [journalBody, setJournalBody] = useState('');

  // Poll creation
  const [pollTitle, setPollTitle] = useState('Name our shared community hamster');
  const [pollOptionsText, setPollOptionsText] = useState('Barnaby, Biscuit, Cobalt, Pixel');

  // RGB preset creation
  const [presetName, setPresetName] = useState('');
  const [presetPrimary, setPresetPrimary] = useState('#013296');
  const [presetSecondary, setPresetSecondary] = useState('#38bdf8');
  const [presetDesc, setPresetDesc] = useState('');

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((c) => (c === msg ? null : c)), 3400);
  };

  const loadAdminCollections = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const uSnap = await getDocs(
        query(collection(db, 'studio_updates'), orderBy('createdAt', 'desc'), limit(30)),
      );
      setAllUpdates(
        uSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudioUpdateDoc, 'id'>) })),
      );
    } catch {
      // Optional
    }
    try {
      const mSnap = await getDocs(
        query(collection(db, 'mailbox_messages'), orderBy('createdAt', 'desc'), limit(40)),
      );
      setInbox(
        mSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MailboxMessageDoc, 'id'>) })),
      );
    } catch {
      // Optional
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) void loadAdminCollections();
  }, [isAdmin, loadAdminCollections]);

  useEffect(() => {
    setHName(hamster.name);
    setHMood(hamster.mood);
    setHNote(hamster.customNote);
  }, [hamster.name, hamster.mood, hamster.customNote]);

  async function saveSignal() {
    if (!user || !isAdmin) return;
    try {
      await setDoc(doc(db, 'studio_signal', 'current'), {
        status: sigDraft.status,
        workingOn: sigDraft.workingOn.slice(0, 240),
        message: sigDraft.message.slice(0, 500),
        musicTitle: sigDraft.musicTitle.slice(0, 140),
        musicArtist: sigDraft.musicArtist.slice(0, 140),
        musicUrl: sigDraft.musicUrl.trim().slice(0, 300),
        musicPlatform: sigDraft.musicPlatform,
        rgbPresetId: sigDraft.rgbPresetId || 'royal-cobalt',
        signalVisible: Boolean(sigDraft.signalVisible),
        hamsterVisible: Boolean(sigDraft.hamsterVisible),
        mailboxEnabled: Boolean(sigDraft.mailboxEnabled),
        updatesVisible: Boolean(sigDraft.updatesVisible),
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
      showNotice('Studio Signal updated live.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'studio_signal/current');
    }
  }

  async function initializeStarterData() {
    if (!user || !isAdmin) return;
    try {
      await setDoc(doc(db, 'studio_signal', 'current'), {
        ...DEFAULT_SIGNAL,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
      await setDoc(doc(db, 'hamster_state', 'main'), {
        ...DEFAULT_HAMSTER,
        lastFedAt: serverTimestamp(),
        lastPetAt: serverTimestamp(),
        lastPlayedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      for (const preset of DEFAULT_RGB_PRESETS) {
        await setDoc(doc(db, 'rgb_presets', preset.id), {
          name: preset.name,
          hexPrimary: preset.hexPrimary,
          hexSecondary: preset.hexSecondary,
          description: preset.description,
          brightness: preset.brightness,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await refreshPublicLists();
      showNotice('Initialized Signal, Community Hamster, and RGB presets.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'bootstrap');
    }
  }

  async function createUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !isAdmin || !newUpdateTitle.trim() || !newUpdateBody.trim()) return;
    try {
      await addDoc(collection(db, 'studio_updates'), {
        title: newUpdateTitle.trim().slice(0, 140),
        body: newUpdateBody.trim().slice(0, 1500),
        category: newUpdateCat,
        published: true,
        pinned: false,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewUpdateTitle('');
      setNewUpdateBody('');
      await loadAdminCollections();
      await refreshPublicLists();
      showNotice('Studio update published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'studio_updates');
    }
  }

  async function toggleUpdatePublished(item: StudioUpdateDoc) {
    try {
      await updateDoc(doc(db, 'studio_updates', item.id), {
        published: !item.published,
        updatedAt: serverTimestamp(),
      });
      await loadAdminCollections();
      await refreshPublicLists();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `studio_updates/${item.id}`);
    }
  }

  async function deleteUpdate(id: string) {
    try {
      await deleteDoc(doc(db, 'studio_updates', id));
      await loadAdminCollections();
      await refreshPublicLists();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `studio_updates/${id}`);
    }
  }

  async function featureMessage(msg: MailboxMessageDoc) {
    if (!user || !isAdmin) return;
    try {
      await updateDoc(doc(db, 'mailbox_messages', msg.id), { status: 'approved' });
      await setDoc(doc(db, 'featured_messages', msg.id), {
        displayName: msg.displayName.slice(0, 60),
        body: msg.body.slice(0, 600),
        adminNote: '',
        featuredAt: serverTimestamp(),
        featuredBy: user.uid,
      });
      await loadAdminCollections();
      await refreshPublicLists();
      showNotice('Message approved & featured publicly.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `featured_messages/${msg.id}`);
    }
  }

  async function archiveMessage(id: string) {
    try {
      await updateDoc(doc(db, 'mailbox_messages', id), { status: 'archived' });
      await loadAdminCollections();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `mailbox_messages/${id}`);
    }
  }

  async function deleteMessage(id: string) {
    try {
      await deleteDoc(doc(db, 'mailbox_messages', id));
      await loadAdminCollections();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `mailbox_messages/${id}`);
    }
  }

  async function saveHamsterSettings() {
    if (!user || !isAdmin) return;
    try {
      const unlocked = Array.from(
        new Set([
          ...hamster.unlockedDecorations,
          ...HAMSTER_DECORATIONS.filter((d) => hamster.totalInteractions >= d.unlockAt).map((d) => d.id),
        ]),
      );
      await setDoc(doc(db, 'hamster_state', 'main'), {
        name: hName.trim().slice(0, 40) || 'Barnaby',
        mood: hMood,
        customNote: hNote.trim().slice(0, 200),
        totalFeeds: hamster.totalFeeds,
        totalPets: hamster.totalPets,
        totalPlays: hamster.totalPlays,
        totalInteractions: hamster.totalInteractions,
        unlockedDecorations: unlocked,
        activeDecoration: hamster.activeDecoration || 'wheel',
        lastFedAt: hamster.lastFedAt ?? serverTimestamp(),
        lastPetAt: hamster.lastPetAt ?? serverTimestamp(),
        lastPlayedAt: hamster.lastPlayedAt ?? serverTimestamp(),
        lastActorLabel: 'Studio',
        updatedAt: serverTimestamp(),
      });
      showNotice('Community hamster updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'hamster_state/main');
    }
  }

  async function addHamsterJournalEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !isAdmin || !journalTitle.trim() || !journalBody.trim()) return;
    try {
      await addDoc(collection(db, 'hamster_journal'), {
        title: journalTitle.trim().slice(0, 120),
        body: journalBody.trim().slice(0, 600),
        kind: 'note',
        milestoneCount: hamster.totalInteractions,
        createdAt: serverTimestamp(),
        authorId: user.uid,
      });
      setJournalTitle('');
      setJournalBody('');
      showNotice('Journal note posted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'hamster_journal');
    }
  }

  async function createNamingPoll(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !isAdmin) return;
    const opts = pollOptionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6);
    if (opts.length < 2) return;
    try {
      await setDoc(doc(db, 'polls', 'hamster-name'), {
        title: pollTitle.trim().slice(0, 120),
        description: 'Pick the official name for the shared Metrivox Studios hamster.',
        kind: 'hamster_name',
        active: true,
        options: opts,
        v0: 0,
        v1: 0,
        v2: 0,
        v3: 0,
        v4: 0,
        v5: 0,
        totalVotes: 0,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showNotice('Hamster naming poll published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'polls/hamster-name');
    }
  }

  async function addRgbPreset(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || !presetName.trim()) return;
    const id = presetName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || `preset-${Date.now()}`;
    try {
      await setDoc(doc(db, 'rgb_presets', id), {
        name: presetName.trim().slice(0, 60),
        hexPrimary: presetPrimary,
        hexSecondary: presetSecondary,
        description: presetDesc.trim().slice(0, 200) || 'Custom studio lighting preset.',
        brightness: 70,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setPresetName('');
      setPresetDesc('');
      await refreshPublicLists();
      showNotice('RGB preset saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rgb_presets/${id}`);
    }
  }

  // Step 1: Same unified 3-attempt Studio Access gate used on Journal & Bulletin Board
  if (!token) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center bg-void px-5 py-20 text-white">
        <div className="w-full max-w-md border border-line bg-[#06184c] p-8">
          <div className="inline-flex h-10 w-10 items-center justify-center border border-line bg-royal text-white">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </div>
          <h1 className="anton-display mt-5 text-4xl text-white">STUDIO CONTROL</h1>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Private management console for Metrivox Studios. Enter your studio credentials to
            continue.
          </p>
          <button
            type="button"
            onClick={() => setGateOpen(true)}
            className="mt-6 h-12 w-full cursor-pointer bg-white font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#030e2c] transition-colors hover:bg-mv-cyan"
          >
            Enter Credentials
          </button>
        </div>

        <EditorLoginModal
          open={gateOpen}
          onClose={() => {
            setGateOpen(false);
            navigate('/');
          }}
          onSuccess={() => {
            setGateOpen(false);
          }}
          title="STUDIO CONTROL"
        />
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-void text-fg-muted">
        <span className="font-mono text-xs uppercase tracking-[0.12em]">Checking session…</span>
      </div>
    );
  }

  // Step 2: Authorized Google sign-in required by Firestore security rules for live database edits
  if (!user) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center bg-void px-5 py-20 text-white">
        <div className="w-full max-w-md border border-line bg-[#06184c] p-8">
          <div className="inline-flex h-10 w-10 items-center justify-center border border-line bg-royal text-white">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-mv-cyan">
            Signed in as {editorUser}
          </p>
          <h1 className="anton-display mt-1 text-4xl text-white">CONNECT DATABASE</h1>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Studio access unlocked. Sign in with your authorized Google account to save live
            changes to Signal, Mailbox, updates, and Hammy.
          </p>
          {authError ? (
            <p className="mt-4 border-l-2 border-wachita-red bg-void px-3 py-2 text-xs text-red-200">
              {authError}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="mt-6 h-12 w-full cursor-pointer bg-white font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#030e2c] transition-colors hover:bg-mv-cyan"
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={() => {
              editorLogout();
              setGateOpen(true);
            }}
            className="mt-3 h-10 w-full cursor-pointer border border-line bg-transparent font-mono text-[11px] uppercase tracking-[0.1em] text-fg-muted hover:border-white hover:text-white"
          >
            Lock Console
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center bg-void px-5 py-20 text-white">
        <div className="w-full max-w-md border border-line bg-[#06184c] p-8">
          <ShieldAlert className="h-6 w-6 text-wachita-red" aria-hidden="true" />
          <h1 className="anton-display mt-4 text-4xl text-white">ACCESS RESTRICTED</h1>
          <p className="mt-2 text-sm text-fg-muted">
            Signed in as <strong className="text-white">{user.email}</strong>, which is not on the
            Metrivox Studios admin list.
          </p>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="mt-6 h-11 w-full cursor-pointer border border-line bg-void font-mono text-xs uppercase tracking-[0.1em] text-white hover:border-white"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="border-b border-ink-line bg-[#030e2c] text-white">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-5 py-8 sm:px-8 lg:px-10">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-mv-cyan">
              Private Studio Console · {user.email}
            </span>
            <h1 className="anton-display mt-1 text-4xl text-white sm:text-5xl">CONTROL CENTER</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void initializeStarterData()}
              className="inline-flex h-10 cursor-pointer items-center gap-2 border border-line bg-royal px-4 font-mono text-[11px] uppercase tracking-[0.08em] text-white hover:bg-mv-cyan hover:text-[#030e2c]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Initialize Defaults</span>
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex h-10 cursor-pointer items-center gap-2 border border-line bg-transparent px-4 font-mono text-[11px] uppercase tracking-[0.08em] text-fg-muted hover:border-white hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1380px] px-5 py-10 sm:px-8 lg:px-10">
        {notice ? (
          <div className="mb-6 border-l-4 border-royal bg-white px-4 py-3 font-mono text-xs text-ink shadow-xs">
            {notice}
          </div>
        ) : null}

        {/* Tab Bar */}
        <div className="mb-8 flex flex-wrap border border-ink-line bg-white">
          {(
            [
              ['signal', 'Signal & Music'],
              ['updates', `Updates (${allUpdates.length})`],
              ['mailbox', `Mailbox (${inbox.filter((m) => m.status === 'pending').length})`],
              ['hamster', 'Hamster'],
              ['polls', 'Polls'],
              ['rgb', 'RGB Presets'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`cursor-pointer border-r border-ink-line px-5 py-3 font-mono text-xs uppercase tracking-[0.08em] transition-colors ${
                tab === key ? 'bg-ink text-white' : 'text-ink-muted hover:bg-paper-warm hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Signal & Music Tab */}
        {tab === 'signal' ? (
          <div className="grid grid-cols-1 gap-6 border border-ink-line bg-white p-6 sm:p-8 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  Current Status
                </label>
                <select
                  value={sigDraft.status}
                  onChange={(e) => setSigDraft({ ...sigDraft, status: e.target.value as StudioStatus })}
                  className="mt-1.5 h-11 w-full border border-ink-line bg-paper px-3 text-sm text-ink focus:border-royal focus:outline-none"
                >
                  {STUDIO_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  What we&apos;re working on
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={sigDraft.workingOn}
                  onChange={(e) => setSigDraft({ ...sigDraft, workingOn: e.target.value })}
                  className="mt-1.5 h-11 w-full border border-ink-line bg-paper px-3 text-sm text-ink focus:border-royal focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  Studio note
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={sigDraft.message}
                  onChange={(e) => setSigDraft({ ...sigDraft, message: e.target.value })}
                  className="mt-1.5 w-full border border-ink-line bg-paper p-3 text-sm text-ink focus:border-royal focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    Music Title
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={sigDraft.musicTitle}
                    onChange={(e) => setSigDraft({ ...sigDraft, musicTitle: e.target.value })}
                    className="mt-1.5 h-11 w-full border border-ink-line bg-paper px-3 text-sm text-ink focus:border-royal focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    Artist
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={sigDraft.musicArtist}
                    onChange={(e) => setSigDraft({ ...sigDraft, musicArtist: e.target.value })}
                    className="mt-1.5 h-11 w-full border border-ink-line bg-paper px-3 text-sm text-ink focus:border-royal focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    Platform
                  </label>
                  <select
                    value={sigDraft.musicPlatform}
                    onChange={(e) =>
                      setSigDraft({
                        ...sigDraft,
                        musicPlatform: e.target.value as 'manual' | 'spotify' | 'youtube',
                      })
                    }
                    className="mt-1.5 h-11 w-full border border-ink-line bg-paper px-3 text-sm text-ink focus:border-royal focus:outline-none"
                  >
                    <option value="manual">Manual</option>
                    <option value="spotify">Spotify</option>
                    <option value="youtube">YouTube</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    HTTPS Link (optional)
                  </label>
                  <input
                    type="url"
                    maxLength={300}
                    value={sigDraft.musicUrl}
                    onChange={(e) => setSigDraft({ ...sigDraft, musicUrl: e.target.value })}
                    placeholder="https://open.spotify.com/track/..."
                    className="mt-1.5 h-11 w-full border border-ink-line bg-paper px-3 text-sm text-ink focus:border-royal focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  Active RGB Preset (Software-only)
                </label>
                <select
                  value={sigDraft.rgbPresetId}
                  onChange={(e) => setSigDraft({ ...sigDraft, rgbPresetId: e.target.value })}
                  className="mt-1.5 h-11 w-full border border-ink-line bg-paper px-3 text-sm text-ink focus:border-royal focus:outline-none"
                >
                  {rgbPresets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-4 pt-2 font-mono text-xs">
                {(
                  [
                    ['signalVisible', 'Show Signal'],
                    ['hamsterVisible', 'Show Hamster'],
                    ['mailboxEnabled', 'Mailbox On'],
                    ['updatesVisible', 'Show Updates'],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field} className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(sigDraft[field])}
                      onChange={(e) => setSigDraft({ ...sigDraft, [field]: e.target.checked })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2">
              <button
                type="button"
                onClick={() => void saveSignal()}
                className="h-12 cursor-pointer bg-royal px-8 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-ink"
              >
                Publish Signal Changes
              </button>
            </div>
          </div>
        ) : null}

        {/* Updates Tab */}
        {tab === 'updates' ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={createUpdate}
              className="space-y-4 border border-ink-line bg-white p-6 lg:col-span-5"
            >
              <h2 className="anton-display text-2xl text-ink">POST STUDIO UPDATE</h2>
              <input
                type="text"
                required
                maxLength={140}
                value={newUpdateTitle}
                onChange={(e) => setNewUpdateTitle(e.target.value)}
                placeholder="Update headline"
                className="h-11 w-full border border-ink-line bg-paper px-3 text-sm"
              />
              <select
                value={newUpdateCat}
                onChange={(e) => setNewUpdateCat(e.target.value as 'Studio' | 'Project' | 'Signal' | 'Note')}
                className="h-11 w-full border border-ink-line bg-paper px-3 text-sm"
              >
                <option value="Studio">Studio</option>
                <option value="Project">Project</option>
                <option value="Signal">Signal</option>
                <option value="Note">Note</option>
              </select>
              <textarea
                rows={4}
                required
                maxLength={1500}
                value={newUpdateBody}
                onChange={(e) => setNewUpdateBody(e.target.value)}
                placeholder="Write the update..."
                className="w-full border border-ink-line bg-paper p-3 text-sm"
              />
              <button
                type="submit"
                className="inline-flex h-11 cursor-pointer items-center gap-2 bg-royal px-6 font-mono text-xs uppercase tracking-[0.08em] text-white hover:bg-ink"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Publish Update</span>
              </button>
            </form>

            <div className="divide-y divide-ink-line border border-ink-line bg-white p-6 lg:col-span-7">
              {allUpdates.length === 0 ? (
                <p className="text-sm text-ink-muted">No updates posted yet.</p>
              ) : (
                allUpdates.map((u) => (
                  <div key={u.id} className="flex items-start justify-between gap-4 py-4 first:pt-0">
                    <div>
                      <h3 className="font-bold text-ink">{u.title}</h3>
                      <p className="mt-1 text-xs text-ink-muted">
                        {u.category} · {u.published ? 'Published' : 'Hidden'}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleUpdatePublished(u)}
                        className="cursor-pointer border border-ink-line px-2.5 py-1 font-mono text-[10px] uppercase hover:bg-paper"
                      >
                        {u.published ? 'Hide' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteUpdate(u.id)}
                        aria-label="Delete update"
                        className="cursor-pointer border border-ink-line p-1.5 text-wachita-red hover:bg-paper"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}

        {/* Mailbox Moderation Tab */}
        {tab === 'mailbox' ? (
          <div className="divide-y divide-ink-line border border-ink-line bg-white p-6 sm:p-8">
            <h2 className="anton-display pb-4 text-3xl text-ink">PRIVATE VISITOR INBOX</h2>
            {inbox.length === 0 ? (
              <p className="py-6 text-sm text-ink-muted">No mailbox messages yet.</p>
            ) : (
              inbox.map((msg) => (
                <div key={msg.id} className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex items-center gap-3 font-mono text-[11px] uppercase">
                      <strong className="text-ink">{msg.displayName || 'Anonymous'}</strong>
                      <span className="text-royal">{msg.status}</span>
                    </div>
                    <p className="mt-2 max-w-2xl text-sm text-ink">{msg.body}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {msg.status !== 'approved' ? (
                      <button
                        type="button"
                        onClick={() => void featureMessage(msg)}
                        className="inline-flex cursor-pointer items-center gap-1 bg-royal px-3 py-2 font-mono text-[10px] uppercase text-white hover:bg-ink"
                      >
                        <Check className="h-3 w-3" />
                        <span>Approve & Feature</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void archiveMessage(msg.id)}
                      className="cursor-pointer border border-ink-line px-3 py-2 font-mono text-[10px] uppercase text-ink hover:bg-paper"
                    >
                      Archive
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteMessage(msg.id)}
                      aria-label="Delete message"
                      className="cursor-pointer border border-ink-line p-2 text-wachita-red hover:bg-paper"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}

        {/* Hamster Admin Tab */}
        {tab === 'hamster' ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="space-y-4 border border-ink-line bg-white p-6">
              <h2 className="anton-display text-2xl text-ink">HAMSTER SETTINGS</h2>
              <input
                type="text"
                maxLength={40}
                value={hName}
                onChange={(e) => setHName(e.target.value)}
                placeholder="Hamster name"
                className="h-11 w-full border border-ink-line bg-paper px-3 text-sm"
              />
              <select
                value={hMood}
                onChange={(e) => setHMood(e.target.value as HamsterMood)}
                className="h-11 w-full border border-ink-line bg-paper px-3 text-sm"
              >
                {(['sleeping', 'eating', 'running', 'exploring', 'happy', 'silly'] as const).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                maxLength={200}
                value={hNote}
                onChange={(e) => setHNote(e.target.value)}
                className="w-full border border-ink-line bg-paper p-3 text-sm"
              />
              <button
                type="button"
                onClick={() => void saveHamsterSettings()}
                className="h-11 cursor-pointer bg-royal px-6 font-mono text-xs uppercase text-white hover:bg-ink"
              >
                Save Hamster
              </button>
            </div>

            <form
              onSubmit={addHamsterJournalEntry}
              className="space-y-4 border border-ink-line bg-white p-6"
            >
              <h2 className="anton-display text-2xl text-ink">ADD JOURNAL ENTRY</h2>
              <input
                type="text"
                required
                maxLength={120}
                value={journalTitle}
                onChange={(e) => setJournalTitle(e.target.value)}
                placeholder="Journal title"
                className="h-11 w-full border border-ink-line bg-paper px-3 text-sm"
              />
              <textarea
                rows={3}
                required
                maxLength={600}
                value={journalBody}
                onChange={(e) => setJournalBody(e.target.value)}
                placeholder="What happened in the habitat today?"
                className="w-full border border-ink-line bg-paper p-3 text-sm"
              />
              <button
                type="submit"
                className="h-11 cursor-pointer bg-ink px-6 font-mono text-xs uppercase text-white hover:bg-royal"
              >
                Post to Journal
              </button>
            </form>
          </div>
        ) : null}

        {/* Polls Tab */}
        {tab === 'polls' ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <form
              onSubmit={createNamingPoll}
              className="space-y-4 border border-ink-line bg-white p-6"
            >
              <h2 className="anton-display text-2xl text-ink">HAMSTER NAMING VOTE</h2>
              <input
                type="text"
                required
                maxLength={120}
                value={pollTitle}
                onChange={(e) => setPollTitle(e.target.value)}
                className="h-11 w-full border border-ink-line bg-paper px-3 text-sm"
              />
              <input
                type="text"
                required
                value={pollOptionsText}
                onChange={(e) => setPollOptionsText(e.target.value)}
                placeholder="Comma-separated options (2-6)"
                className="h-11 w-full border border-ink-line bg-paper px-3 text-sm"
              />
              <button
                type="submit"
                className="h-11 cursor-pointer bg-royal px-6 font-mono text-xs uppercase text-white hover:bg-ink"
              >
                Launch / Reset Naming Poll
              </button>
            </form>

            <div className="border border-ink-line bg-white p-6">
              <h2 className="anton-display text-2xl text-ink">ACTIVE POLL</h2>
              {namingPoll ? (
                <div className="mt-4 space-y-2">
                  <p className="font-semibold text-ink">{namingPoll.title}</p>
                  {namingPoll.options.map((opt, idx) => {
                    const key = `v${idx}` as 'v0' | 'v1' | 'v2' | 'v3' | 'v4' | 'v5';
                    return (
                      <div key={opt} className="flex justify-between border-b border-ink-line py-2 font-mono text-xs">
                        <span>{opt}</span>
                        <span className="tabular-nums">{namingPoll[key] ?? 0}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-3 text-sm text-ink-muted">No active poll yet.</p>
              )}
            </div>
          </div>
        ) : null}

        {/* RGB Presets Tab */}
        {tab === 'rgb' ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <form
              onSubmit={addRgbPreset}
              className="space-y-4 border border-ink-line bg-white p-6"
            >
              <h2 className="anton-display text-2xl text-ink">ADD RGB PRESET</h2>
              <p className="text-xs text-ink-muted">
                Presets are stored in Firestore for display and future hardware integration.
              </p>
              <input
                type="text"
                required
                maxLength={60}
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Preset name"
                className="h-11 w-full border border-ink-line bg-paper px-3 text-sm"
              />
              <div className="flex gap-4">
                <label className="flex-1 font-mono text-[10px] uppercase">
                  Primary
                  <input
                    type="color"
                    value={presetPrimary}
                    onChange={(e) => setPresetPrimary(e.target.value)}
                    className="mt-1 h-10 w-full cursor-pointer border border-ink-line"
                  />
                </label>
                <label className="flex-1 font-mono text-[10px] uppercase">
                  Secondary
                  <input
                    type="color"
                    value={presetSecondary}
                    onChange={(e) => setPresetSecondary(e.target.value)}
                    className="mt-1 h-10 w-full cursor-pointer border border-ink-line"
                  />
                </label>
              </div>
              <input
                type="text"
                maxLength={200}
                value={presetDesc}
                onChange={(e) => setPresetDesc(e.target.value)}
                placeholder="Short description"
                className="h-11 w-full border border-ink-line bg-paper px-3 text-sm"
              />
              <button
                type="submit"
                className="h-11 cursor-pointer bg-royal px-6 font-mono text-xs uppercase text-white hover:bg-ink"
              >
                Save Preset
              </button>
            </form>

            <div className="grid grid-cols-1 gap-3 border border-ink-line bg-white p-6 sm:grid-cols-2">
              {rgbPresets.map((p) => (
                <div key={p.id} className="border border-ink-line p-3">
                  <div
                    className="h-12 w-full"
                    style={{ background: `linear-gradient(90deg, ${p.hexPrimary}, ${p.hexSecondary})` }}
                  />
                  <p className="mt-2 font-mono text-xs font-semibold text-ink">{p.name}</p>
                  <p className="text-[11px] text-ink-muted">{p.description}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
