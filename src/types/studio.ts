export type ProjectId =
  | 'ezbible'
  | 'american-table'
  | 'overtime-tools'
  | 'project-wachita'
  | 'aspen';

export type ProjectStatus =
  | 'Priority Project'
  | 'In Development'
  | 'Available Online'
  | 'Active Collective'
  | 'Coming Soon';

export interface ProjectRecord {
  slug: ProjectId;
  code: string;
  name: string;
  shortTagline: string;
  description: string;
  statement: string;
  category: string;
  status: ProjectStatus;
  priority: boolean;
  externalUrl?: string;
  image: string;
  imageAlt: string;
  accent: string;
  accentSecondary: string;
  surfaceBg: string;
  reactionMessage: string;
  reactionEmojis: string[];
  orbitPosition: [number, number, number];
  universeNote: string;
}

export type AchievementId =
  | 'first_contact'
  | 'search_sleuth'
  | 'triple_mark'
  | 'konami_master'
  | 'wachita_signal'
  | 'dev_room_entry';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  hint: string;
  emoji: string;
}

export interface JournalEntry {
  slug: string;
  title: string;
  category: string;
  publishedAt: string;
  summary: string;
  body: string[];
}

export interface ContactFormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}
