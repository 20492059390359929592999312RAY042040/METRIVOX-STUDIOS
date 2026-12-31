import { useEffect, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Clock, ExternalLink, Lightbulb, Mail, Music, Radio, Send } from 'lucide-react';
import { useSignal } from '../components/signal/SignalContext';
import { HamsterHabitat } from '../components/hamster/HamsterHabitat';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getCentralMailboxStatus, toSafeMusicEmbedUrl } from '../lib/studioDefaults';

const MAILBOX_COOLDOWN_KEY = 'mvx_mailbox_last_sent';
const MAILBOX_COOLDOWN_MS = 30000;

export function Signal() {
  const { signal, updates, featuredMessages, rgbPresets } = useSignal();
  const [ctStatus, setCtStatus] = useState(() => getCentralMailboxStatus());

  const [displayName, setDisplayName] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [submitState, setSubmitState] = useState<'idle' | 'sent' | 'error' | 'cooldown'>('idle');
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setCtStatus(getCentralMailboxStatus()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const activePreset =
    rgbPresets.find((p) => p.id === signal.rgbPresetId) ?? rgbPresets[0];
  const embedUrl = toSafeMusicEmbedUrl(signal.musicUrl, signal.musicPlatform);

  async function handleSubmitMailbox(e: React.FormEvent) {
    e.preventDefault();
    if (!ctStatus.isOpen || !signal.mailboxEnabled) return;

    const cleanBody = body.trim();
    const cleanName = displayName.trim().slice(0, 60);
    if (cleanBody.length < 2) {
      setErrorText('Write a short message before dropping it in the mailbox.');
      setSubmitState('error');
      return;
    }

    try {
      const lastSent = Number(localStorage.getItem(MAILBOX_COOLDOWN_KEY) ?? 0);
      if (Date.now() - lastSent < MAILBOX_COOLDOWN_MS) {
        setSubmitState('cooldown');
        setErrorText('Give it half a minute before sending another note.');
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    setSending(true);
    setErrorText('');
    try {
      await addDoc(collection(db, 'mailbox_messages'), {
        displayName: cleanName || 'Anonymous Visitor',
        body: cleanBody.slice(0, 600),
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      try {
        localStorage.setItem(MAILBOX_COOLDOWN_KEY, String(Date.now()));
      } catch {
        // Ignore
      }
      setBody('');
      setDisplayName('');
      setSubmitState('sent');
    } catch (err) {
      setSubmitState('error');
      setErrorText('Unable to deliver your note right now. Please try again soon.');
      try {
        handleFirestoreError(err, OperationType.CREATE, 'mailbox_messages');
      } catch {
        // Logged
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="bg-paper text-ink">
      {/* Bold Editorial Hero */}
      <section className="relative overflow-hidden border-b border-ink-line bg-[#030e2c] text-white">
        <div className="studio-grid-bg pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-[1380px] px-5 pt-16 pb-16 sm:px-8 lg:px-10 lg:pt-24 lg:pb-20">
          <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
            <div>
              <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-mv-cyan">
                <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                The Metrivox Signal
              </p>
              <h1 className="anton-display mt-4 text-[clamp(3.6rem,9vw,7.4rem)] text-white">
                {signal.status}
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-fg-muted">
                {signal.workingOn}
              </p>
            </div>

            <div className="border-t border-line pt-4 lg:w-80 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
                Studio Note
              </span>
              <p className="mt-2 text-sm leading-relaxed text-white">{signal.message}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Signal Grid */}
      <section className="mx-auto max-w-[1380px] px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Column: Music Share + RGB Presets + Studio Updates */}
          <div className="space-y-10 lg:col-span-7">
            {/* Music Sharing (honest manual/Spotify/YouTube support) */}
            <div className="border border-ink-line bg-white p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-ink-line pb-4">
                <h2 className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                  <Music className="h-4 w-4 text-royal" aria-hidden="true" />
                  Music Share
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                  Manual Studio Pick
                </span>
              </div>

              {signal.musicTitle ? (
                <div className="mt-5">
                  <p className="anton-display text-3xl text-ink">{signal.musicTitle}</p>
                  {signal.musicArtist ? (
                    <p className="mt-1 text-sm text-ink-muted">{signal.musicArtist}</p>
                  ) : null}
                  {embedUrl ? (
                    <div className="mt-4 overflow-hidden border border-ink-line">
                      <iframe
                        src={embedUrl}
                        title={signal.musicTitle}
                        className="h-[152px] w-full"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                      />
                    </div>
                  ) : signal.musicUrl ? (
                    <a
                      href={signal.musicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-royal hover:text-ink"
                    >
                      <span>Open link</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>
              ) : (
                <p className="mt-5 text-sm text-ink-muted">
                  No track posted right now. Music is shared manually—no fake live playback feeds.
                </p>
              )}
            </div>

            {/* Studio RGB Lighting Presets (honestly marked pending hardware) */}
            {activePreset ? (
              <div className="border border-ink-line bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-line pb-4">
                  <h2 className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                    <Lightbulb className="h-4 w-4 text-royal" aria-hidden="true" />
                    Studio RGB Preset
                  </h2>
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                    Hardware Link Pending
                  </span>
                </div>

                <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                  <div
                    className="h-24 w-full shrink-0 border border-ink-line sm:w-44"
                    style={{
                      background: `linear-gradient(125deg, ${activePreset.hexPrimary}, ${activePreset.hexSecondary})`,
                    }}
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="anton-display text-3xl text-ink">{activePreset.name}</h3>
                    <p className="mt-1 text-sm text-ink-muted">{activePreset.description}</p>
                    <p className="mt-2 font-mono text-[11px] text-ink-muted">
                      Preset only — not yet connected to physical studio lighting hardware.
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {rgbPresets.map((preset) => (
                    <div
                      key={preset.id}
                      className={`border p-2.5 ${
                        preset.id === activePreset.id
                          ? 'border-ink bg-paper-warm'
                          : 'border-ink-line bg-white'
                      }`}
                    >
                      <div
                        className="h-4 w-full"
                        style={{
                          background: `linear-gradient(90deg, ${preset.hexPrimary}, ${preset.hexSecondary})`,
                        }}
                      />
                      <span className="mt-1.5 block truncate font-mono text-[10px] uppercase text-ink">
                        {preset.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Studio Updates */}
            {signal.updatesVisible ? (
              <div className="border border-ink-line bg-white p-6 sm:p-8">
                <h2 className="border-b border-ink-line pb-4 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                  Studio Updates
                </h2>
                {updates.length === 0 ? (
                  <p className="mt-5 text-sm text-ink-muted">
                    No published updates yet. New studio notes appear here as soon as they go live.
                  </p>
                ) : (
                  <div className="divide-y divide-ink-line">
                    {updates.map((u) => (
                      <article key={u.id} className="py-5 first:pt-5 last:pb-0">
                        <div className="flex items-center justify-between gap-4">
                          <h3 className="text-lg font-bold text-ink">{u.title}</h3>
                          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-royal">
                            {u.category}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-ink-muted whitespace-pre-line">
                          {u.body}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Right Column: 7 AM - 7 PM CT Visitor Mailbox + Featured Messages */}
          <div className="space-y-10 lg:col-span-5">
            <div id="mailbox" className="border border-ink bg-[#030e2c] p-6 text-white sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <h2 className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-white">
                  <Mail className="h-4 w-4 text-mv-cyan" aria-hidden="true" />
                  Visitor Mailbox
                </h2>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-mv-cyan">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {ctStatus.formattedTime}
                </span>
              </div>

              {signal.mailboxEnabled && ctStatus.isOpen ? (
                <form onSubmit={handleSubmitMailbox} className="mt-5 space-y-4">
                  <p className="text-sm leading-relaxed text-fg-muted">
                    Mailbox is open daily from <strong className="text-white">7 AM to 7 PM Central</strong>.
                    Messages go to a private moderation inbox; favorites may be featured below.
                  </p>
                  <div>
                    <label
                      htmlFor="mb-name"
                      className="block font-mono text-[10px] uppercase tracking-[0.12em] text-fg-subtle"
                    >
                      Name (Optional)
                    </label>
                    <input
                      id="mb-name"
                      type="text"
                      maxLength={60}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="First name or handle"
                      className="mt-1.5 h-11 w-full border border-line bg-[#06184c] px-3.5 text-sm text-white placeholder:text-fg-subtle focus:border-mv-cyan focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mb-body"
                      className="block font-mono text-[10px] uppercase tracking-[0.12em] text-fg-subtle"
                    >
                      Message
                    </label>
                    <textarea
                      id="mb-body"
                      required
                      maxLength={600}
                      rows={4}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder="Say hello, ask about a project, or leave a note for the studio..."
                      className="mt-1.5 w-full resize-y border border-line bg-[#06184c] p-3.5 text-sm text-white placeholder:text-fg-subtle focus:border-mv-cyan focus:outline-none"
                    />
                    <span className="mt-1 block text-right font-mono text-[10px] text-fg-subtle tabular-nums">
                      {body.length}/600
                    </span>
                  </div>

                  {submitState === 'sent' ? (
                    <p className="border-l-2 border-mv-cyan bg-[#06184c] px-3 py-2 text-xs text-mv-cyan">
                      Dropped in the box. Thanks for writing to Metrivox Studios.
                    </p>
                  ) : null}
                  {submitState === 'error' || submitState === 'cooldown' ? (
                    <p className="border-l-2 border-wachita-red bg-[#06184c] px-3 py-2 text-xs text-red-200">
                      {errorText}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 bg-white font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#030e2c] transition-colors hover:bg-mv-cyan disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{sending ? 'Sending...' : 'Drop in Mailbox'}</span>
                  </button>
                </form>
              ) : (
                <div className="mt-6 space-y-3 py-4">
                  <p className="anton-display text-4xl text-white">AFTER HOURS</p>
                  <p className="text-sm leading-relaxed text-fg-muted">
                    {!signal.mailboxEnabled
                      ? 'The mailbox is paused right now from the studio desk.'
                      : 'The Visitor Mailbox closes after 7 PM Central so the studio can unwind. Come back at 7 AM CT to drop a note.'}
                  </p>
                </div>
              )}
            </div>

            {/* Featured Approved Community Messages */}
            <div className="border border-ink-line bg-white p-6 sm:p-8">
              <h2 className="border-b border-ink-line pb-4 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                Featured Community Notes
              </h2>
              {featuredMessages.length === 0 ? (
                <p className="mt-5 text-sm text-ink-muted">
                  Approved community notes featured by the studio will show up here.
                </p>
              ) : (
                <div className="divide-y divide-ink-line">
                  {featuredMessages.map((msg) => (
                    <blockquote key={msg.id} className="py-5 first:pt-5 last:pb-0">
                      <p className="text-sm leading-relaxed text-ink">“{msg.body}”</p>
                      <footer className="mt-2 flex items-center justify-between font-mono text-[11px] text-ink-muted">
                        <span>— {msg.displayName || 'Visitor'}</span>
                      </footer>
                      {msg.adminNote ? (
                        <p className="mt-2 border-l-2 border-royal bg-paper-warm px-3 py-1.5 text-xs text-ink">
                          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-royal">
                            Studio:{' '}
                          </span>
                          {msg.adminNote}
                        </p>
                      ) : null}
                    </blockquote>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Shared Community Hamster Habitat */}
        {signal.hamsterVisible ? (
          <div className="mt-14">
            <HamsterHabitat />
          </div>
        ) : null}
      </section>
    </div>
  );
}
