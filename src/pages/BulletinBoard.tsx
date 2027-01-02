import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ImagePlus, Link2, LogOut, Plus, Scissors, Trash2 } from 'lucide-react';
import { useEditorAuth } from '../components/editor/EditorAuthContext';
import { EditorLoginModal } from '../components/editor/EditorLoginModal';

interface BoardItem {
  id: string;
  type: 'note' | 'photo' | 'clue' | 'sticky';
  title: string;
  body: string;
  imageUrl: string;
  color: string;
  tackColor: string;
  x: number;
  y: number;
  rotation: number;
}

interface BoardString {
  id: string;
  fromId: string;
  toId: string;
  color: string;
}

const TACK_CYCLE = ['#dc2626', '#d9a441', '#013296', '#38bdf8', '#16a34a'];
const STICKY_COLORS = ['#fef08a', '#bfdbfe', '#fecdd3', '#bbf7d0', '#f5f0e1'];

export function BulletinBoard() {
  const { token, username, logout } = useEditorAuth();
  const boardRef = useRef<HTMLDivElement | null>(null);

  const [items, setItems] = useState<BoardItem[]>([]);
  const [strings, setStrings] = useState<BoardString[]>([]);
  const [connectMode, setConnectMode] = useState(false);
  const [pendingFromId, setPendingFromId] = useState<string | null>(null);

  const [loginOpen, setLoginOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  // New pin form
  const [newType, setNewType] = useState<'sticky' | 'photo' | 'clue' | 'note'>('sticky');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newImage, setNewImage] = useState('');
  const [newColor, setNewColor] = useState('#fef08a');
  const [uploading, setUploading] = useState(false);

  const loadBoard = useCallback(async () => {
    try {
      const res = await fetch('/api/bulletin');
      if (!res.ok) return;
      const data = (await res.json()) as { items: BoardItem[]; strings: BoardString[] };
      setItems(Array.isArray(data.items) ? data.items : []);
      setStrings(Array.isArray(data.strings) ? data.strings : []);
    } catch {
      // Optional offline
    }
  }, []);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  async function saveItemPosition(id: string, x: number, y: number) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, x, y } : it)));
    if (!token) return;
    await fetch(`/api/bulletin/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ x, y }),
    });
  }

  async function cycleTackColor(item: BoardItem) {
    const idx = TACK_CYCLE.indexOf(item.tackColor);
    const nextColor = TACK_CYCLE[(idx + 1) % TACK_CYCLE.length];
    setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, tackColor: nextColor } : it)));
    if (!token) return;
    await fetch(`/api/bulletin/items/${encodeURIComponent(item.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ tackColor: nextColor }),
    });
  }

  async function handlePinClick(item: BoardItem) {
    if (!connectMode) {
      await cycleTackColor(item);
      return;
    }
    if (!pendingFromId) {
      setPendingFromId(item.id);
      return;
    }
    if (pendingFromId === item.id) {
      setPendingFromId(null);
      return;
    }
    // Optimistically add red yarn string
    const tempId = `str-local-${Date.now()}`;
    const already = strings.some(
      (s) =>
        (s.fromId === pendingFromId && s.toId === item.id) ||
        (s.fromId === item.id && s.toId === pendingFromId),
    );
    if (!already) {
      setStrings((prev) => [...prev, { id: tempId, fromId: pendingFromId, toId: item.id, color: '#dc2626' }]);
      if (token) {
        await fetch('/api/bulletin/strings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ fromId: pendingFromId, toId: item.id }),
        });
        await loadBoard();
      }
    }
    setPendingFromId(null);
  }

  async function handleCutString(id: string) {
    setStrings((prev) => prev.filter((s) => s.id !== id));
    if (token && !id.startsWith('str-local-')) {
      await fetch(`/api/bulletin/strings/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  }

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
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
        const data = (await res.json()) as { url?: string };
        if (res.ok && data.url) setNewImage(data.url);
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !newTitle.trim()) return;
    const res = await fetch('/api/bulletin/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        type: newType,
        title: newTitle.trim(),
        body: newBody.trim(),
        imageUrl: newImage.trim(),
        color: newColor,
        tackColor: '#dc2626',
      }),
    });
    if (res.ok) {
      setNewTitle('');
      setNewBody('');
      setNewImage('');
      setAddOpen(false);
      await loadBoard();
    }
  }

  async function handleDeleteItem(id: string) {
    if (!token) return;
    await fetch(`/api/bulletin/items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadBoard();
  }

  const getPinCenter = (item: BoardItem) => ({
    x: item.x + 115,
    y: item.y + 16,
  });

  return (
    <div className="min-h-screen bg-[#1a1410] text-white">
      {/* Header Controls */}
      <div className="border-b border-white/10 bg-[#120d0a]">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8 lg:px-10">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-red-400">
              Detective Corkboard · Red String Room
            </span>
            <h1 className="anton-display mt-1 text-4xl text-white sm:text-5xl">
              BULLETIN BOARD
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setConnectMode((m) => !m);
                setPendingFromId(null);
              }}
              className={`inline-flex h-10 cursor-pointer items-center gap-2 border px-4 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors ${
                connectMode
                  ? 'border-red-500 bg-red-600 text-white'
                  : 'border-white/25 text-white hover:border-red-400'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>{connectMode ? (pendingFromId ? 'Pick 2nd Pin…' : 'String Mode On') : 'Connect String'}</span>
            </button>

            {token ? (
              <>
                <button
                  type="button"
                  onClick={() => setAddOpen((v) => !v)}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 bg-amber-300 px-4 font-mono text-[11px] font-semibold uppercase text-[#1a1410] hover:bg-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Pin</span>
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-white/25 px-3 font-mono text-[11px] uppercase text-white/75 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{username}</span>
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {/* Add Item Drawer (Owner only) */}
      {token && addOpen ? (
        <div className="border-b border-white/15 bg-[#231914] px-5 py-6 sm:px-8">
          <form onSubmit={handleAddItem} className="mx-auto grid max-w-[1380px] grid-cols-1 gap-3 lg:grid-cols-12">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as 'sticky' | 'photo' | 'clue' | 'note')}
              className="h-10 border border-white/20 bg-[#120d0a] px-3 font-mono text-xs uppercase text-white lg:col-span-2"
            >
              <option value="sticky">Sticky Note</option>
              <option value="photo">Photo Pin</option>
              <option value="clue">Case Clue</option>
              <option value="note">Paper Note</option>
            </select>
            <input
              type="text"
              required
              maxLength={100}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Title..."
              className="h-10 border border-white/20 bg-[#120d0a] px-3 text-sm text-white lg:col-span-3"
            />
            <input
              type="text"
              maxLength={600}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Note details..."
              className="h-10 border border-white/20 bg-[#120d0a] px-3 text-sm text-white lg:col-span-3"
            />
            <div className="flex items-center gap-2 lg:col-span-2">
              {STICKY_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewColor(c)}
                  className={`h-7 w-7 cursor-pointer border-2 ${newColor === c ? 'border-white' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 border border-dashed border-amber-300 font-mono text-[10px] uppercase text-amber-300 lg:col-span-1">
              <ImagePlus className="h-3.5 w-3.5" />
              <span>{uploading ? '...' : 'Img'}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleUploadImage} className="hidden" />
            </label>
            <button
              type="submit"
              className="h-10 cursor-pointer bg-red-600 px-4 font-mono text-xs font-semibold uppercase text-white hover:bg-red-500 lg:col-span-1"
            >
              Pin
            </button>
          </form>
        </div>
      ) : null}

      {/* Corkboard Canvas Area */}
      <div className="mx-auto max-w-[1380px] p-4 sm:p-8">
        <div
          ref={boardRef}
          className="relative min-h-[720px] w-full overflow-x-auto overflow-y-hidden border-[14px] border-[#3b2618] shadow-[inset_0_0_80px_rgba(0,0,0,0.45),0_28px_70px_rgba(0,0,0,0.6)]"
          style={{
            backgroundColor: '#a47549',
            backgroundImage:
              'radial-gradient(rgba(55,30,10,0.28) 1px, transparent 0), radial-gradient(rgba(255,225,180,0.12) 1px, transparent 0)',
            backgroundSize: '22px 22px',
            backgroundPosition: '0 0, 11px 11px',
          }}
        >
          <div className="relative h-[720px] w-[1160px]">
            {/* Red Yarn Catenary Strings */}
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 1160 720"
              preserveAspectRatio="none"
            >
              {strings.map((s) => {
                const a = items.find((i) => i.id === s.fromId);
                const b = items.find((i) => i.id === s.toId);
                if (!a || !b) return null;
                const p1 = getPinCenter(a);
                const p2 = getPinCenter(b);
                const mx = (p1.x + p2.x) / 2;
                const my = (p1.y + p2.y) / 2 + Math.min(48, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.14);
                const d = `M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`;
                return (
                  <g key={s.id} className="pointer-events-auto cursor-pointer" onClick={() => void handleCutString(s.id)}>
                    <path d={d} stroke="rgba(0,0,0,0.35)" strokeWidth="5" fill="none" />
                    <path d={d} stroke={s.color || '#dc2626'} strokeWidth="2.8" fill="none" />
                    <title>Click to snip red string</title>
                  </g>
                );
              })}
            </svg>

            {/* Draggable Pinned Cards / Photos / Sticky Notes */}
            {items.map((item) => {
              const isSelectedFrom = pendingFromId === item.id;
              return (
                <motion.div
                  key={item.id}
                  drag
                  dragMomentum={false}
                  dragConstraints={boardRef}
                  initial={false}
                  animate={{ x: item.x, y: item.y, rotate: item.rotation }}
                  whileDrag={{ scale: 1.04, zIndex: 40 }}
                  onDragEnd={(_e, info) => {
                    const nx = Math.max(10, Math.min(910, item.x + info.offset.x));
                    const ny = Math.max(10, Math.min(540, item.y + info.offset.y));
                    void saveItemPosition(item.id, Math.round(nx), Math.round(ny));
                  }}
                  style={{ backgroundColor: item.color }}
                  className={`absolute top-0 left-0 w-[230px] cursor-grab p-4 pt-7 text-[#1a1410] shadow-[4px_10px_22px_rgba(0,0,0,0.38)] active:cursor-grabbing ${
                    isSelectedFrom ? 'ring-2 ring-red-600' : ''
                  }`}
                >
                  {/* Interactive Thumbtack */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handlePinClick(item);
                    }}
                    title={connectMode ? 'Click to connect red string' : 'Click to swap tack color'}
                    style={{ backgroundColor: item.tackColor }}
                    className="absolute top-2 left-1/2 h-5 w-5 -translate-x-1/2 cursor-pointer rounded-full border-2 border-white/75 shadow-[0_3px_6px_rgba(0,0,0,0.55)] transition-transform hover:scale-125"
                  />

                  {token ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDeleteItem(item.id);
                      }}
                      aria-label="Remove pin"
                      className="absolute top-2 right-2 cursor-pointer p-1 text-black/40 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}

                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="mb-3 h-32 w-full border border-black/15 object-cover pointer-events-none"
                    />
                  ) : null}

                  <h3 className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-[#111]">
                    {item.title}
                  </h3>
                  {item.body ? (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#2d241c]">{item.body}</p>
                  ) : null}
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-white/60">
          <span className="inline-flex items-center gap-2">
            <Scissors className="h-3.5 w-3.5 text-red-400" />
            Drag cards freely · Tap tacks to recolor · Click any red string to snip it
          </span>
          <button
            type="button"
            onClick={() => (token ? setAddOpen(true) : setLoginOpen(true))}
            className="cursor-pointer p-2 text-white/45 transition-colors hover:text-amber-300 focus:text-amber-300 focus:outline-none"
            aria-label="Board editor"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <EditorLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={() => {
          setLoginOpen(false);
          setAddOpen(true);
        }}
        title="BOARD ACCESS"
      />
    </div>
  );
}
