export const STUDIO_STATUSES = [
  'Working on Metrivox',
  'Spending time with family',
  'Studying',
  'Gaming',
  'Listening to music',
  'Taking a break',
  'Sleeping',
  'Offline',
] as const;

export type StudioStatus = (typeof STUDIO_STATUSES)[number];

export interface StudioSignalDoc {
  status: StudioStatus;
  workingOn: string;
  message: string;
  musicTitle: string;
  musicArtist: string;
  musicUrl: string;
  musicPlatform: 'manual' | 'spotify' | 'youtube';
  rgbPresetId: string;
  signalVisible: boolean;
  hamsterVisible: boolean;
  mailboxEnabled: boolean;
  updatesVisible: boolean;
  updatedAt?: unknown;
  updatedBy?: string;
}

export const DEFAULT_SIGNAL: StudioSignalDoc = {
  status: 'Working on Metrivox',
  workingOn: 'Rebuilding the Metrivox Studios website from the ground up.',
  message: 'Good to have you here. Poke around the studio and sign the mailbox between 7 AM and 7 PM Central.',
  musicTitle: '',
  musicArtist: '',
  musicUrl: '',
  musicPlatform: 'manual',
  rgbPresetId: 'royal-cobalt',
  signalVisible: true,
  hamsterVisible: true,
  mailboxEnabled: true,
  updatesVisible: true,
};

export interface StudioUpdateDoc {
  id: string;
  title: string;
  body: string;
  category: 'Studio' | 'Project' | 'Signal' | 'Note';
  published: boolean;
  pinned: boolean;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MailboxMessageDoc {
  id: string;
  displayName: string;
  body: string;
  status: 'pending' | 'approved' | 'archived';
  createdAt?: unknown;
}

export interface FeaturedMessageDoc {
  id: string;
  displayName: string;
  body: string;
  adminNote: string;
  featuredAt?: unknown;
  featuredBy?: string;
}

export type HamsterMood =
  | 'sleeping'
  | 'eating'
  | 'running'
  | 'exploring'
  | 'happy'
  | 'silly';

export interface HamsterStateDoc {
  name: string;
  mood: HamsterMood;
  customNote: string;
  totalFeeds: number;
  totalPets: number;
  totalPlays: number;
  totalInteractions: number;
  unlockedDecorations: string[];
  activeDecoration: string;
  lastFedAt?: { toMillis: () => number } | null;
  lastPetAt?: { toMillis: () => number } | null;
  lastPlayedAt?: { toMillis: () => number } | null;
  lastActorLabel: string;
  updatedAt?: unknown;
}

export const DEFAULT_HAMSTER: HamsterStateDoc = {
  name: 'Hammy',
  mood: 'exploring',
  customNote: 'Hammy lives right inside Metrivox Studios. Feed him, refill his water, spin his wheel, and catch him if he slips out of the cage!',
  totalFeeds: 0,
  totalPets: 0,
  totalPlays: 0,
  totalInteractions: 0,
  unlockedDecorations: ['wheel', 'bowl'],
  activeDecoration: 'wheel',
  lastFedAt: null,
  lastPetAt: null,
  lastPlayedAt: null,
  lastActorLabel: 'Studio',
};

export interface HamsterDecorationMeta {
  id: string;
  label: string;
  unlockAt: number;
  note: string;
}

export const HAMSTER_DECORATIONS: HamsterDecorationMeta[] = [
  { id: 'wheel', label: 'Brass Wheel', unlockAt: 0, note: 'Standard studio issue.' },
  { id: 'bowl', label: 'Seed Bowl', unlockAt: 0, note: 'Always stocked.' },
  { id: 'lamp', label: 'Desk Lamp', unlockAt: 10, note: 'Unlocks at 10 community visits.' },
  { id: 'flag', label: 'Mini Pennant', unlockAt: 25, note: 'Unlocks at 25 community visits.' },
  { id: 'headphones', label: 'Tiny Cans', unlockAt: 50, note: 'Unlocks at 50 community visits.' },
  { id: 'cabin', label: 'Pine Cabin', unlockAt: 100, note: 'Unlocks at 100 community visits.' },
];

export interface HamsterJournalDoc {
  id: string;
  title: string;
  body: string;
  kind: 'milestone' | 'note' | 'unlock' | 'naming';
  milestoneCount: number;
  createdAt?: unknown;
  authorId: string;
}

export interface CommunityPollDoc {
  id: string;
  title: string;
  description: string;
  kind: 'hamster_name' | 'community';
  active: boolean;
  options: string[];
  v0: number;
  v1: number;
  v2: number;
  v3: number;
  v4: number;
  v5: number;
  totalVotes: number;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RgbPresetDoc {
  id: string;
  name: string;
  hexPrimary: string;
  hexSecondary: string;
  description: string;
  brightness: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const DEFAULT_RGB_PRESETS: RgbPresetDoc[] = [
  {
    id: 'royal-cobalt',
    name: 'Royal Cobalt',
    hexPrimary: '#013296',
    hexSecondary: '#38bdf8',
    description: 'Default Metrivox studio ambient wash.',
    brightness: 80,
  },
  {
    id: 'late-night',
    name: 'Midnight Desk',
    hexPrimary: '#0b1938',
    hexSecondary: '#1e40af',
    description: 'Low-glare blue for late editing sessions.',
    brightness: 35,
  },
  {
    id: 'warm-hearth',
    name: 'Warm Hearth',
    hexPrimary: '#b45309',
    hexSecondary: '#f59e0b',
    description: 'Amber lighting for family evenings and reading.',
    brightness: 60,
  },
  {
    id: 'pine-ridge',
    name: 'Wachita Dusk',
    hexPrimary: '#334155',
    hexSecondary: '#d95143',
    description: 'Muted slate and porch-light red for horror dev.',
    brightness: 45,
  },
];

export interface ArcadeScoreDoc {
  id: string;
  initials: string;
  score: number;
  stage: number;
  dotsCollected: number;
  hamsterSeen: boolean;
  createdAt?: unknown;
}

/**
 * Returns live Central Time (America/Chicago) open state for the Visitor Mailbox.
 * Open strictly from 07:00 to 18:59:59 CT.
 */
export function getCentralMailboxStatus(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const hour24Fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    hour: 'numeric',
    hour12: false,
  });
  const rawHour = parseInt(hour24Fmt.format(now), 10);
  const hour = Number.isNaN(rawHour) ? 0 : rawHour % 24;
  const isOpen = hour >= 7 && hour < 19;
  return {
    isOpen,
    hour,
    formattedTime: `${formatter.format(now)} CT`,
  };
}

/**
 * Converts a Spotify or YouTube URL into a safe embed URL, or null if unsupported.
 */
export function toSafeMusicEmbedUrl(
  rawUrl: string,
  platform: 'manual' | 'spotify' | 'youtube',
): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return null;
    if (platform === 'spotify' && url.hostname.endsWith('spotify.com')) {
      const match = url.pathname.match(/^\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/);
      if (match) {
        return `https://open.spotify.com/embed/${match[1]}/${match[2]}`;
      }
    }
    if (platform === 'youtube') {
      if (url.hostname === 'youtu.be') {
        const id = url.pathname.replace('/', '');
        if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return `https://www.youtube-nocookie.com/embed/${id}`;
        }
      }
      if (url.hostname.endsWith('youtube.com')) {
        const id = url.searchParams.get('v');
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return `https://www.youtube-nocookie.com/embed/${id}`;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function tsToMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'number') return val;
  return 0;
}
