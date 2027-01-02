import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT ?? 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const AUTH_FILE = path.join(DATA_DIR, 'editor-auth.json');
const JOURNAL_FILE = path.join(DATA_DIR, 'journal.json');
const BULLETIN_FILE = path.join(DATA_DIR, 'bulletin.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Ephemeral in-memory signing secret if SESSION_SECRET isn't configured
const SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface StoredAuth {
  username: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

interface JournalEntry {
  id: string;
  kind: 'review' | 'journal' | 'announcement';
  title: string;
  body: string;
  imageUrl: string;
  rating: number | null;
  author: string;
  createdAt: string;
  updatedAt: string;
}

interface BulletinItem {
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
  createdAt: string;
}

interface BulletinString {
  id: string;
  fromId: string;
  toId: string;
  color: string;
}

interface BulletinBoardData {
  items: BulletinItem[];
  strings: BulletinString[];
}

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(filePath: string, data: unknown) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function seedBulletinIfMissing(): BulletinBoardData {
  const existing = readJson<BulletinBoardData | null>(BULLETIN_FILE, null);
  if (existing && Array.isArray(existing.items)) return existing;
  const seeded: BulletinBoardData = {
    items: [
      {
        id: 'pin-studio',
        type: 'clue',
        title: 'CASE FILE: METRIVOX',
        body: 'Independent studio. Five official builds. Zero corporate filler. Start here.',
        imageUrl: '',
        color: '#f5f0e1',
        tackColor: '#c93f32',
        x: 70,
        y: 65,
        rotation: -2.2,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'pin-ezbible',
        type: 'photo',
        title: 'EZBible — Priority #1',
        body: 'Free and easy access to Scripture. Everything else orbits this.',
        imageUrl: '/images/projects/ezbible.jpg',
        color: '#fafaf7',
        tackColor: '#d9a441',
        x: 360,
        y: 48,
        rotation: 1.8,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'pin-wachita',
        type: 'photo',
        title: '104.7 MHz — Do Not Ignore',
        body: 'Static on every other dial. Clear signal only at 104.7.',
        imageUrl: '/images/projects/project-wachita.jpg',
        color: '#f4f4f1',
        tackColor: '#c93f32',
        x: 685,
        y: 72,
        rotation: -3.1,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'pin-sticky-hammy',
        type: 'sticky',
        title: 'WHO LEFT THE CAGE OPEN?',
        body: 'Check on Hammy every visit. If he runs across the screen, click him immediately!',
        imageUrl: '',
        color: '#fef08a',
        tackColor: '#013296',
        x: 200,
        y: 345,
        rotation: 3.4,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'pin-sticky-unknown',
        type: 'sticky',
        title: '5 DARK PLANETS ???',
        body: 'Spotted outside the main orbit in the 3D Universe. No intel yet.',
        imageUrl: '',
        color: '#bfdbfe',
        tackColor: '#c93f32',
        x: 525,
        y: 360,
        rotation: -1.6,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'pin-aspen',
        type: 'photo',
        title: 'ASPEN',
        body: 'Creative team & upcoming builds tucked in the valley.',
        imageUrl: '/images/projects/aspen.jpg',
        color: '#fafaf7',
        tackColor: '#38bdf8',
        x: 840,
        y: 320,
        rotation: 2.5,
        createdAt: new Date().toISOString(),
      },
    ],
    strings: [
      { id: 'str-1', fromId: 'pin-studio', toId: 'pin-ezbible', color: '#dc2626' },
      { id: 'str-2', fromId: 'pin-studio', toId: 'pin-sticky-hammy', color: '#dc2626' },
      { id: 'str-3', fromId: 'pin-ezbible', toId: 'pin-wachita', color: '#dc2626' },
      { id: 'str-4', fromId: 'pin-wachita', toId: 'pin-sticky-unknown', color: '#dc2626' },
      { id: 'str-5', fromId: 'pin-sticky-unknown', toId: 'pin-aspen', color: '#dc2626' },
    ],
  };
  writeJson(BULLETIN_FILE, seeded);
  return seeded;
}

function sanitizeImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 500);
  if (!trimmed) return '';
  if (trimmed.startsWith('/images/') || trimmed.startsWith('/api/uploads/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    return '';
  }
  return '';
}

function hashPassword(password: string, salt?: string) {
  const s = salt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, s, 64).toString('hex');
  return { salt: s, hash };
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function createToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: Date.now() + 1000 * 60 * 60 * 6 }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined): { username: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SIGNING_SECRET).update(payload).digest('base64url');
  if (!safeEqual(sig, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      u?: string;
      exp?: number;
    };
    if (!decoded.u || !decoded.exp || decoded.exp < Date.now()) return null;
    return { username: decoded.u };
  } catch {
    return null;
  }
}

function getConfiguredCreds(): { mode: 'env' | 'claimed' | 'unclaimed'; username?: string; auth?: StoredAuth } {
  const claimed = readJson<StoredAuth | null>(AUTH_FILE, null);
  if (claimed && claimed.username && claimed.salt && claimed.hash) {
    return { mode: 'claimed', username: claimed.username, auth: claimed };
  }
  const envUser = process.env.STUDIO_EDITOR_USER?.trim();
  const envPass = process.env.STUDIO_EDITOR_PASS;
  if (envUser && envPass) {
    return { mode: 'env', username: envUser };
  }
  return { mode: 'unclaimed' };
}

function checkCredentials(username: string, password: string): boolean {
  const cfg = getConfiguredCreds();
  if (cfg.mode === 'env') {
    const envUser = process.env.STUDIO_EDITOR_USER ?? '';
    const envPass = process.env.STUDIO_EDITOR_PASS ?? '';
    return safeEqual(username, envUser) && safeEqual(password, envPass);
  }
  if (cfg.mode === 'claimed' && cfg.auth) {
    const { hash } = hashPassword(password, cfg.auth.salt);
    return safeEqual(username, cfg.auth.username) && safeEqual(hash, cfg.auth.hash);
  }
  return false;
}

// Per-client 3-attempt tracker (resets after brief cooldown or success)
const attemptsMap = new Map<string, { fails: number; lockedUntil: number }>();

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress ?? 'local';
  return ip;
}

function requireEditorAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  const verified = verifyToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Editor sign-in required.' });
    return;
  }
  (req as Request & { editorUser?: string }).editorUser = verified.username;
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // Ensure initial bulletin data exists
  seedBulletinIfMissing();

  // ---- Safe Uploaded Image Serving ----
  app.get('/api/uploads/:filename', (req, res) => {
    const rawName = String(req.params.filename ?? '');
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/.test(rawName)) {
      res.status(400).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.sendFile(resolved);
  });

  app.post('/api/upload', requireEditorAuth, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, WEBP, or GIF images are supported.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.byteLength === 0 || buf.byteLength > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 3 MB.' });
      return;
    }
    // Lightweight magic byte check
    const isPng = buf[0] === 0x89 && buf[1] === 0x50;
    const isJpg = buf[0] === 0xff && buf[1] === 0xd8;
    const isGif = buf[0] === 0x47 && buf[1] === 0x49;
    const isWebp = buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';
    if (!isPng && !isJpg && !isGif && !isWebp) {
      res.status(400).json({ error: 'Uploaded file is not a valid image.' });
      return;
    }
    const filename = `${crypto.randomUUID()}.${ext}`;
    const target = path.resolve(UPLOADS_DIR, filename);
    if (!target.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(target, buf);
    res.json({ url: `/api/uploads/${filename}` });
  });

  // ---- Editor Auth Status / One-Time Claim / 3-Attempt Login ----
  app.get('/api/editor/status', (req, res) => {
    const cfg = getConfiguredCreds();
    const key = getClientKey(req);
    const rec = attemptsMap.get(key);
    const now = Date.now();
    const lockedUntil = rec && rec.lockedUntil > now ? rec.lockedUntil : null;
    const fails = rec && !lockedUntil ? (rec.lockedUntil > 0 ? 0 : rec.fails) : rec?.fails ?? 0;
    const header = req.headers.authorization;
    const verified = verifyToken(header?.startsWith('Bearer ') ? header.slice(7) : undefined);

    res.json({
      configured: cfg.mode !== 'unclaimed',
      authenticated: Boolean(verified),
      user: verified?.username ?? null,
      attemptsLeft: Math.max(0, 3 - (lockedUntil ? 3 : fails)),
      lockedUntil,
    });
  });

  app.post('/api/editor/claim', (req, res) => {
    const cfg = getConfiguredCreds();
    if (cfg.mode !== 'unclaimed') {
      res.status(409).json({ error: 'Editor login is already configured.' });
      return;
    }
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username.length < 3 || username.length > 64 || password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Provide a username (3+ chars) and password (6+ chars).' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const record: StoredAuth = { username, salt, hash, claimedAt: new Date().toISOString() };
    writeJson(AUTH_FILE, record);
    const token = createToken(username);
    res.json({ ok: true, token, user: username });
  });

  app.post('/api/editor/login', (req, res) => {
    const cfg = getConfiguredCreds();
    if (cfg.mode === 'unclaimed') {
      res.status(428).json({ error: 'Editor login has not been set up yet.' });
      return;
    }
    const key = getClientKey(req);
    const now = Date.now();
    const rec = attemptsMap.get(key) ?? { fails: 0, lockedUntil: 0 };
    if (rec.lockedUntil > now) {
      res.status(429).json({
        ok: false,
        lockedOut: true,
        attemptsLeft: 0,
        message: 'Nice Try Bud, sorry!',
      });
      return;
    }
    if (rec.lockedUntil > 0 && rec.lockedUntil <= now) {
      rec.fails = 0;
      rec.lockedUntil = 0;
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (checkCredentials(username, password)) {
      attemptsMap.delete(key);
      const token = createToken(username);
      res.json({ ok: true, token, user: username, attemptsLeft: 3 });
      return;
    }

    rec.fails += 1;
    if (rec.fails >= 3) {
      rec.lockedUntil = now + 20_000;
      attemptsMap.set(key, rec);
      res.status(401).json({
        ok: false,
        lockedOut: true,
        attemptsLeft: 0,
        message: 'Nice Try Bud, sorry!',
      });
      return;
    }
    attemptsMap.set(key, rec);
    res.status(401).json({
      ok: false,
      lockedOut: false,
      attemptsLeft: 3 - rec.fails,
      message: `Wrong name or password. ${3 - rec.fails} attempt${3 - rec.fails === 1 ? '' : 's'} left.`,
    });
  });

  // ---- Journal CRUD ----
  app.get('/api/journal', (_req, res) => {
    const entries = readJson<JournalEntry[]>(JOURNAL_FILE, []);
    res.json({ entries });
  });

  app.post('/api/journal', requireEditorAuth, (req, res) => {
    const kind = req.body?.kind;
    if (kind !== 'review' && kind !== 'journal' && kind !== 'announcement') {
      res.status(400).json({ error: 'Invalid entry category.' });
      return;
    }
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
    const body = typeof req.body?.body === 'string' ? req.body.body.trim().slice(0, 4000) : '';
    if (!title || !body) {
      res.status(400).json({ error: 'Title and body are required.' });
      return;
    }
    const rawRating = Number(req.body?.rating);
    const rating =
      kind === 'review' && Number.isFinite(rawRating) && rawRating >= 1 && rawRating <= 5
        ? Math.round(rawRating)
        : null;
    const entry: JournalEntry = {
      id: `j-${crypto.randomUUID().slice(0, 10)}`,
      kind,
      title,
      body,
      imageUrl: sanitizeImageUrl(req.body?.imageUrl),
      rating,
      author: (req as Request & { editorUser?: string }).editorUser ?? 'Studio',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const entries = readJson<JournalEntry[]>(JOURNAL_FILE, []);
    entries.unshift(entry);
    writeJson(JOURNAL_FILE, entries.slice(0, 200));
    res.status(201).json({ entry });
  });

  app.delete('/api/journal/:id', requireEditorAuth, (req, res) => {
    const id = String(req.params.id ?? '');
    const entries = readJson<JournalEntry[]>(JOURNAL_FILE, []);
    const next = entries.filter((e) => e.id !== id);
    writeJson(JOURNAL_FILE, next);
    res.json({ ok: true });
  });

  // ---- Bulletin Board CRUD ----
  app.get('/api/bulletin', (_req, res) => {
    const board = seedBulletinIfMissing();
    res.json(board);
  });

  app.post('/api/bulletin/items', requireEditorAuth, (req, res) => {
    const type = req.body?.type;
    if (type !== 'note' && type !== 'photo' && type !== 'clue' && type !== 'sticky') {
      res.status(400).json({ error: 'Invalid board item type.' });
      return;
    }
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 100) : '';
    const body = typeof req.body?.body === 'string' ? req.body.body.trim().slice(0, 600) : '';
    const color = typeof req.body?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.color)
      ? req.body.color
      : type === 'sticky'
        ? '#fef08a'
        : '#f5f0e1';
    const tackColor = typeof req.body?.tackColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.tackColor)
      ? req.body.tackColor
      : '#c93f32';

    const item: BulletinItem = {
      id: `pin-${crypto.randomUUID().slice(0, 10)}`,
      type,
      title: title || 'New Pin',
      body,
      imageUrl: sanitizeImageUrl(req.body?.imageUrl),
      color,
      tackColor,
      x: Math.max(20, Math.min(1000, Number(req.body?.x) || 120 + Math.floor(Math.random() * 240))),
      y: Math.max(20, Math.min(640, Number(req.body?.y) || 90 + Math.floor(Math.random() * 180))),
      rotation: Math.max(-12, Math.min(12, Number(req.body?.rotation) || (Math.random() * 6 - 3))),
      createdAt: new Date().toISOString(),
    };
    const board = seedBulletinIfMissing();
    board.items.push(item);
    writeJson(BULLETIN_FILE, board);
    res.status(201).json({ item });
  });

  app.patch('/api/bulletin/items/:id', requireEditorAuth, (req, res) => {
    const id = String(req.params.id ?? '');
    const board = seedBulletinIfMissing();
    const idx = board.items.findIndex((i) => i.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Item not found.' });
      return;
    }
    const curr = board.items[idx];
    board.items[idx] = {
      ...curr,
      title: typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 100) : curr.title,
      body: typeof req.body?.body === 'string' ? req.body.body.trim().slice(0, 600) : curr.body,
      imageUrl: req.body?.imageUrl !== undefined ? sanitizeImageUrl(req.body.imageUrl) : curr.imageUrl,
      color: typeof req.body?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.color)
        ? req.body.color
        : curr.color,
      tackColor: typeof req.body?.tackColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.tackColor)
        ? req.body.tackColor
        : curr.tackColor,
      x: typeof req.body?.x === 'number' ? Math.max(10, Math.min(1200, Math.round(req.body.x))) : curr.x,
      y: typeof req.body?.y === 'number' ? Math.max(10, Math.min(820, Math.round(req.body.y))) : curr.y,
      rotation: typeof req.body?.rotation === 'number' ? Math.max(-18, Math.min(18, req.body.rotation)) : curr.rotation,
    };
    writeJson(BULLETIN_FILE, board);
    res.json({ item: board.items[idx] });
  });

  app.delete('/api/bulletin/items/:id', requireEditorAuth, (req, res) => {
    const id = String(req.params.id ?? '');
    const board = seedBulletinIfMissing();
    board.items = board.items.filter((i) => i.id !== id);
    board.strings = board.strings.filter((s) => s.fromId !== id && s.toId !== id);
    writeJson(BULLETIN_FILE, board);
    res.json({ ok: true });
  });

  app.post('/api/bulletin/strings', requireEditorAuth, (req, res) => {
    const fromId = typeof req.body?.fromId === 'string' ? req.body.fromId : '';
    const toId = typeof req.body?.toId === 'string' ? req.body.toId : '';
    if (!fromId || !toId || fromId === toId) {
      res.status(400).json({ error: 'Choose two distinct pins to connect.' });
      return;
    }
    const board = seedBulletinIfMissing();
    const exists = board.strings.some(
      (s) => (s.fromId === fromId && s.toId === toId) || (s.fromId === toId && s.toId === fromId),
    );
    if (exists) {
      res.status(409).json({ error: 'String already connects those pins.' });
      return;
    }
    const newStr: BulletinString = {
      id: `str-${crypto.randomUUID().slice(0, 8)}`,
      fromId,
      toId,
      color: '#dc2626',
    };
    board.strings.push(newStr);
    writeJson(BULLETIN_FILE, board);
    res.status(201).json({ string: newStr });
  });

  app.delete('/api/bulletin/strings/:id', requireEditorAuth, (req, res) => {
    const id = String(req.params.id ?? '');
    const board = seedBulletinIfMissing();
    board.strings = board.strings.filter((s) => s.id !== id);
    writeJson(BULLETIN_FILE, board);
    res.json({ ok: true });
  });

  // ---- Vite Dev Middleware / Production Static Serve ----
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Metrivox Studios server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
