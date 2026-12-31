import type { AchievementDefinition } from '../types/studio';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_contact',
    title: 'Orbital Explorer',
    description: 'Inspected a project inside the 3D Project Universe.',
    hint: 'Rotate the 3D Universe and click any orbiting sculpture.',
    emoji: '🛰️',
  },
  {
    id: 'search_sleuth',
    title: 'Signal Seeker',
    description: 'Uncovered a hidden entry through the 3D Search palette.',
    hint: 'Press Ctrl+K / ⌘K and try searching for "secret" or "dev".',
    emoji: '🔎',
  },
  {
    id: 'triple_mark',
    title: 'The Architect',
    description: 'Explored the deeper corners of Metrivox Studios.',
    hint: 'Curiosity goes a long way.',
    emoji: '📐',
  },
  {
    id: 'konami_master',
    title: 'Old School',
    description: 'Entered the classic Konami code anywhere on the site.',
    hint: '↑ ↑ ↓ ↓ ← → ← → B A',
    emoji: '🕹️',
  },
  {
    id: 'wachita_signal',
    title: 'After Hours',
    description: 'Locked onto the late-night frequency inside Project: Wachita.',
    hint: 'Tune the emergency radio dial on Project: Wachita to 104.7.',
    emoji: '📻',
  },
  {
    id: 'dev_room_entry',
    title: 'Behind the Curtain',
    description: 'Found and entered the hidden Developer Room.',
    hint: 'Look for subtle coordinates, use Search, or trigger Old School.',
    emoji: '🏆',
  },
];

export const ACHIEVEMENT_MAP = Object.fromEntries(
  ACHIEVEMENTS.map((item) => [item.id, item])
) as Record<AchievementDefinition['id'], AchievementDefinition>;
