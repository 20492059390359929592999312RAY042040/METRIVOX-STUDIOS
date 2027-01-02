import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useReaction } from './ReactionProvider';
import { getProjectBySlug } from '../../data/projects';

const ROUTE_REACTIONS: Record<
  string,
  { message: string; emojis: string[]; sublabel: string; accent?: string }
> = {
  '/': {
    message: 'WELCOME HOME!',
    emojis: ['✨', '💙', '🔥', '👏'],
    sublabel: 'Metrivox Studios',
    accent: '#38BDF8',
  },
  '/universe': {
    message: 'LAUNCHING ORBIT!',
    emojis: ['🛰️', '✨', '🔥', '💯', '💙'],
    sublabel: '3D Project Universe',
    accent: '#38BDF8',
  },
  '/deep-space': {
    message: 'UNCHARTED SKY',
    emojis: ['✦', '🌌', '✨'],
    sublabel: 'Hidden 3D Celestial Atlas',
    accent: '#7DD3FC',
  },
  '/projects': {
    message: 'GOOD CHOICE!',
    emojis: ['❤️', '👏', '💯', '🔥', '✨'],
    sublabel: 'Official Projects',
    accent: '#38BDF8',
  },
  '/about': {
    message: 'BEHIND THE SCENES!',
    emojis: ['👏', '✨', '🙌', '💙'],
    sublabel: 'About Metrivox Studios',
    accent: '#38BDF8',
  },
  '/studio': {
    message: 'BEHIND THE SCENES!',
    emojis: ['👏', '✨', '🙌', '💙'],
    sublabel: 'About Metrivox Studios',
    accent: '#38BDF8',
  },
  '/signal': {
    message: 'TUNING IN!',
    emojis: ['📡', '✨', '🔥', '💙'],
    sublabel: 'The Metrivox Signal',
    accent: '#38BDF8',
  },
  '/journal': {
    message: "SOMETHING'S BREWING!",
    emojis: ['👀', '✨', '🔥', '🎉'],
    sublabel: 'Studio Journal',
    accent: '#38BDF8',
  },
  '/bulletin': {
    message: 'CASE OPENED!',
    emojis: ['📌', '🧵', '🕵️', '✨'],
    sublabel: 'Detective Bulletin Board',
    accent: '#DC2626',
  },
  '/contact': {
    message: "LET'S CONNECT!",
    emojis: ['🙌', '✨', '❤️', '👏'],
    sublabel: 'Contact',
    accent: '#38BDF8',
  },
  '/dev-room': {
    message: 'YOU FOUND IT!',
    emojis: ['💯', '🏆', '🔑', '✨', '🎉'],
    sublabel: 'Hidden Developer Room',
    accent: '#F5C469',
  },
};

/**
 * Triggers the Metrivox Reaction System strictly when navigating to a page.
 * Skips initial page load so visitors are never greeted by an unprompted toast.
 */
export function RouteReactionWatcher() {
  const { pathname } = useLocation();
  const { triggerReaction } = useReaction();
  const prevPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      return;
    }
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    if (pathname.startsWith('/projects/')) {
      const slug = pathname.replace('/projects/', '').split('/')[0];
      const project = getProjectBySlug(slug);
      if (project) {
        triggerReaction(project.reactionMessage, {
          emojis: project.reactionEmojis,
          sublabel: project.name,
          accent: project.accent,
        });
        return;
      }
    }

    const config = ROUTE_REACTIONS[pathname];
    if (config) {
      triggerReaction(config.message, {
        emojis: config.emojis,
        sublabel: config.sublabel,
        accent: config.accent,
      });
    }
  }, [pathname, triggerReaction]);

  return null;
}
