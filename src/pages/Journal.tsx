import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ImagePlus, LogOut, Plus, Star, Trash2 } from 'lucide-react';
import { useSignal } from '../components/signal/SignalContext';
import { useEditorAuth } from '../components/editor/EditorAuthContext';
import { EditorLoginModal } from '../components/editor/EditorLoginModal';

interface JournalEntry {
  id: string;
  kind: 'review' | 'journal' | 'announcement';
  title: string;
  body: string;
  imageUrl: string;
  rating: number | null;
  author: string;
  createdAt: string;
}

export function Journal() {
  const { updates } = useSignal();
  const { token, username, logout } = useEditorAuth();

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [filter, setFilter] = useState<'all' | 'journal' | 'review' | 'announcement'>('all');
  const [loginOpen, setLoginOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);

  // Composer state
  const [kind, setKind] = useState<'journal' | 'review' | 'announcement'>('journal');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [rating, setRating] = useState(5);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    try {
      const res = await fetch('/api/journal');
      if (!res.ok) return;
      const data = (await res.json()) as { entries: JournalEntry[] };
      setEntries(Array.isArray(data.entries) ? data.entries : []);
    } catch {
      // Optional offline fallback
    }
  }, []);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  function handlePlusClick() {
    if (token) {
      setEditorOpen((prev) => !prev);
    } else {
      setLoginOpen(true);
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
    setMsg(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ dataUrl: String(reader.result ?? '') }),
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (res.ok && data.url) {
          setImageUrl(data.url);
          setMsg('Image uploaded cleanly.');
        } else {
          setMsg(data.error ?? 'Upload failed.');
        }
      } catch {
        setMsg('Upload failed.');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !title.trim() || !body.trim()) return;
    const res = await fetch('/api/journal', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        kind,
        title: title.trim(),
        body: body.trim(),
        imageUrl: imageUrl.trim(),
        rating: kind === 'review' ? rating : null,
      }),
    });
    if (res.ok) {
      setTitle('');
      setBody('');
      setImageUrl('');
      setMsg('Published live to the Journal!');
      await loadEntries();
    } else {
      setMsg('Could not publish entry.');
    }
  }

  async function handleDelete(id: string) {
    if (!token) return;
    await fetch(`/api/journal/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadEntries();
  }

  const visibleEntries =
    filter === 'all' ? entries : entries.filter((item) => item.kind === filter);
  const hasAnything = visibleEntries.length > 0 || (filter === 'all' && updates.length > 0);

  return (
    <div className="relative bg-paper text-ink">
      <section className="border-b border-ink-line bg-[#030e2c] text-white">
        <div className="mx-auto max-w-[1380px] px-5 pt-16 pb-16 sm:px-8 lg:px-10 lg:pt-24 lg:pb-20">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-mv-cyan">
            Reviews · Journals · Announcements
          </span>
          <h1 className="anton-display mt-3 text-[clamp(3.6rem,9vw,7.4rem)] text-white">
            JOURNAL
          </h1>

          <div className="mt-8 flex flex-wrap gap-2">
            {(['all', 'journal', 'review', 'announcement'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`h-9 cursor-pointer border px-4 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors ${
                  filter === tab
                    ? 'border-white bg-white text-[#030e2c]'
                    : 'border-line text-fg-muted hover:border-mv-cyan hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Editable Studio Publisher (Unlocked via hidden '+' login) */}
      {token && editorOpen ? (
        <section className="border-b border-ink-line bg-[#06184c] text-white">
          <div className="mx-auto max-w-[1380px] px-5 py-10 sm:px-8 lg:px-10">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-mv-cyan">
                  Signed in as {username}
                </span>
                <h2 className="anton-display mt-1 text-3xl text-white">JOURNAL PUBLISHER</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setEditorOpen(false);
                }}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-line px-3 font-mono text-[11px] uppercase text-fg-muted hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Lock</span>
              </button>
            </div>

            <form onSubmit={handlePublish} className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-4">
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as 'journal' | 'review' | 'announcement')}
                  className="h-11 w-full border border-line bg-[#030e2c] px-3 font-mono text-xs uppercase text-white"
                >
                  <option value="journal">Journal Entry</option>
                  <option value="review">Review</option>
                  <option value="announcement">Announcement</option>
                </select>

                {kind === 'review' ? (
                  <div className="flex items-center gap-2 border border-line bg-[#030e2c] px-3 py-2.5">
                    <span className="font-mono text-[10px] uppercase text-fg-subtle">Rating:</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className="cursor-pointer"
                        aria-label={`${n} stars`}
                      >
                        <Star
                          className={`h-4 w-4 ${n <= rating ? 'fill-ez-gold text-ez-gold' : 'text-fg-subtle'}`}
                        />
                      </button>
                    ))}
                  </div>
                ) : null}

                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Image URL (optional HTTPS)"
                  className="h-11 w-full border border-line bg-[#030e2c] px-3 text-xs text-white placeholder:text-fg-subtle"
                />

                <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 border border-dashed border-mv-cyan/60 font-mono text-[11px] uppercase text-mv-cyan hover:bg-[#030e2c]">
                  <ImagePlus className="h-4 w-4" />
                  <span>{uploading ? 'Uploading…' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="space-y-3 lg:col-span-8">
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Headline..."
                  className="h-11 w-full border border-line bg-[#030e2c] px-3.5 text-sm font-semibold text-white placeholder:text-fg-subtle"
                />
                <textarea
                  rows={4}
                  required
                  maxLength={4000}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write your journal, review, or announcement..."
                  className="w-full border border-line bg-[#030e2c] p-3.5 text-sm text-white placeholder:text-fg-subtle"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="h-11 cursor-pointer bg-white px-6 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#030e2c] hover:bg-mv-cyan"
                  >
                    Publish Entry
                  </button>
                  {msg ? <span className="font-mono text-xs text-mv-cyan">{msg}</span> : null}
                </div>
              </div>
            </form>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-[1380px] px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
        {!hasAnything ? (
          <div className="border border-ink-line bg-white p-10 sm:p-16">
            <span className="font-mono text-xs uppercase tracking-[0.14em] text-royal">
              Coming Soon
            </span>
            <h2 className="anton-display mt-3 text-[clamp(3rem,6vw,5rem)] text-ink">
              FIRST ENTRY IN PROGRESS
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">
              Long-form studio notes, reviews, and announcements will land here. For live status
              right now, tune into The Metrivox Signal.
            </p>
            <Link
              to="/signal"
              className="mt-8 inline-flex h-12 items-center gap-2 bg-royal px-7 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-ink"
            >
              <span>Open The Signal</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-ink-line border-t border-b border-ink-line">
            {visibleEntries.map((entry) => (
              <article key={entry.id} className="grid grid-cols-1 gap-6 py-10 lg:grid-cols-12">
                <div className="lg:col-span-3">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-royal">
                    {entry.kind}
                  </span>
                  {entry.rating ? (
                    <div className="mt-2 flex items-center gap-1">
                      {Array.from({ length: entry.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-ez-gold text-ez-gold" />
                      ))}
                    </div>
                  ) : null}
                  <p className="mt-2 font-mono text-[11px] text-ink-muted">
                    {new Date(entry.createdAt).toLocaleDateString()}
                  </p>
                  {token ? (
                    <button
                      type="button"
                      onClick={() => void handleDelete(entry.id)}
                      className="mt-4 inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] uppercase text-wachita-red hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  ) : null}
                </div>

                <div className="lg:col-span-9">
                  <h2 className="anton-display text-4xl text-ink">{entry.title}</h2>
                  {entry.imageUrl ? (
                    <img
                      src={entry.imageUrl}
                      alt={entry.title}
                      className="mt-5 max-h-[420px] w-full border border-ink-line object-cover"
                    />
                  ) : null}
                  <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted whitespace-pre-line">
                    {entry.body}
                  </p>
                </div>
              </article>
            ))}

            {filter === 'all'
              ? updates.map((u) => (
                  <article key={u.id} className="grid grid-cols-1 gap-4 py-10 lg:grid-cols-12">
                    <span className="font-mono text-xs uppercase tracking-[0.12em] text-royal lg:col-span-3">
                      {u.category}
                    </span>
                    <div className="lg:col-span-9">
                      <h2 className="anton-display text-4xl text-ink">{u.title}</h2>
                      <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted whitespace-pre-line">
                        {u.body}
                      </p>
                    </div>
                  </article>
                ))
              : null}
          </div>
        )}
      </section>

      {/* Subtle '+' trigger at the bottom-right corner */}
      <div className="mx-auto flex max-w-[1380px] justify-end px-5 pb-4 sm:px-8 lg:px-10">
        <button
          type="button"
          onClick={handlePlusClick}
          aria-label="Entry"
          className="cursor-pointer p-2 text-ink/40 transition-colors hover:text-royal focus:text-royal focus:outline-none"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <EditorLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={() => {
          setLoginOpen(false);
          setEditorOpen(true);
        }}
        title="JOURNAL ACCESS"
      />
    </div>
  );
}
