import type { ProjectRecord } from '../types/studio';

/**
 * Official Metrivox Studios project lineup.
 * Descriptions reflect strictly what has been stated—no invented capabilities.
 */
export const PROJECTS: ProjectRecord[] = [
  {
    slug: 'ezbible',
    code: '01',
    name: 'EZBible',
    shortTagline: 'A free and accessible Bible experience.',
    description:
      'Our highest-priority project. Built around a simple conviction: access to the Bible should be free and easy.',
    statement: 'We believe access to the Bible should be free and easy.',
    category: 'Flagship Experience',
    status: 'Priority Project',
    priority: true,
    image: '/images/projects/ezbible.jpg',
    imageAlt:
      'A real open Bible resting on a dark surface with thin pages fanned open in soft warm natural light.',
    accent: '#F5C469',
    accentSecondary: '#FDE68A',
    surfaceBg: '#090C14',
    reactionMessage: 'EXCELLENT CHOICE!',
    reactionEmojis: ['🙏', '✨', '❤️', '👏', '💯'],
    orbitPosition: [0, 0.8, 3.7],
    universeNote: 'Highest-priority flagship node',
  },
  {
    slug: 'american-table',
    code: '02',
    name: 'American Table',
    shortTagline: 'An American-focused creative project.',
    description:
      'An American-focused creative project developed under Metrivox Studios with its own distinct identity and direction.',
    statement: 'Crafted around American character, storytelling, and creative expression.',
    category: 'Creative Project',
    status: 'Coming Soon',
    priority: false,
    image: '/images/projects/american-table.jpg',
    imageAlt:
      'A real golden-crusted rustic sourdough hearth loaf resting on dark textured slate stone.',
    accent: '#E87A3D',
    accentSecondary: '#D9463B',
    surfaceBg: '#120B09',
    reactionMessage: "SOMETHING'S BREWING!",
    reactionEmojis: ['🔥', '❤️', '✨', '👏', '🎉'],
    orbitPosition: [3.85, 0.35, 1.35],
    universeNote: 'American-focused creative node',
  },
  {
    slug: 'overtime-tools',
    code: '03',
    name: 'Overtime Tools',
    shortTagline: 'A collection of tools and functionality.',
    description:
      'A collection of tools and functionality built to get real things done cleanly inside your browser.',
    statement: 'Practical tools and functionality, ready when you need them.',
    category: 'Tools & Utilities',
    status: 'Available Online',
    priority: false,
    externalUrl: 'https://overtime-tools.netlify.app',
    image: '/images/projects/overtime-tools.jpg',
    imageAlt:
      'A real monochrome workshop packed with a drill press, hand tools, labeled bins, and precision bench hardware.',
    accent: '#22D3EE',
    accentSecondary: '#2563EB',
    surfaceBg: '#060B12',
    reactionMessage: 'GOOD CHOICE!',
    reactionEmojis: ['⚡', '🔥', '💯', '👏', '✨'],
    orbitPosition: [2.4, -0.7, -3.15],
    universeNote: 'Live utility hub · overtime-tools.netlify.app',
  },
  {
    slug: 'project-wachita',
    code: '04',
    name: 'Project: Wachita',
    shortTagline: 'Our small-town horror gaming experience.',
    description:
      'A small-town horror gaming experience shrouded in fog, quiet streets, and lingering unease.',
    statement: 'Small-town quiet doesn’t always mean nobody is listening.',
    category: 'Horror Game',
    status: 'In Development',
    priority: false,
    image: '/images/projects/project-wachita.jpg',
    imageAlt:
      'A real black-and-white photograph of an empty quiet road at night shrouded in thick fog beneath a lone streetlamp.',
    accent: '#D1483B',
    accentSecondary: '#C8CFC2',
    surfaceBg: '#060706',
    reactionMessage: "SOMETHING'S BREWING!",
    reactionEmojis: ['👀', '🔥', '🌲', '✨', '🎉'],
    orbitPosition: [-2.65, -0.5, -2.95],
    universeNote: 'Small-town horror · signal detected on 104.7',
  },
  {
    slug: 'aspen',
    code: '05',
    name: 'ASPEN',
    shortTagline: 'Our creative studio team and associated projects.',
    description:
      'The creative studio team and associated projects expanding what Metrivox Studios builds and imagines next.',
    statement: 'Creative minds, shared ambition, and projects taking shape together.',
    category: 'Creative Team',
    status: 'Active Collective',
    priority: false,
    image: '/images/projects/aspen.jpg',
    imageAlt:
      'A real twilight photograph of a warmly lit cabin tucked into a dark alpine pine valley beneath mountain peaks.',
    accent: '#7DD3FC',
    accentSecondary: '#E2E8F0',
    surfaceBg: '#070E16',
    reactionMessage: 'GOOD CHOICE!',
    reactionEmojis: ['🙌', '✨', '👏', '❤️', '🔥'],
    orbitPosition: [-3.9, 0.65, 1.2],
    universeNote: 'Studio team & associated projects',
  },
];

export const PROJECT_CATEGORIES = [
  'All Projects',
  'Flagship Experience',
  'Creative Project',
  'Tools & Utilities',
  'Horror Game',
  'Creative Team',
] as const;

export function getProjectBySlug(slug: string | undefined): ProjectRecord | undefined {
  if (!slug) return undefined;
  return PROJECTS.find((p) => p.slug === slug);
}
