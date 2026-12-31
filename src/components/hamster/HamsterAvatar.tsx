import type { HamsterMood } from '../../lib/studioDefaults';

interface HamsterAvatarProps {
  mood: HamsterMood;
  size?: number;
  className?: string;
  showProps?: boolean;
  unlockedDecorations?: string[];
}

/**
 * Original hand-crafted SVG Metrivox community hamster with animated moods
 * and optional habitat decorations. Always cozy and healthy.
 */
export function HamsterAvatar({
  mood,
  size = 110,
  className = '',
  showProps = false,
  unlockedDecorations = [],
}: HamsterAvatarProps) {
  const isSleeping = mood === 'sleeping';
  const isEating = mood === 'eating';
  const isRunning = mood === 'running';
  const isSilly = mood === 'silly';
  const isHappy = mood === 'happy';

  const has = (id: string) => unlockedDecorations.includes(id);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${isRunning ? 'animate-hamster-bob' : isSleeping ? 'animate-hamster-breathe' : ''} ${className}`}
      role="img"
      aria-label={`Metrivox community hamster feeling ${mood}`}
    >
      {/* Optional Habitat Wheel behind hamster */}
      {showProps && has('wheel') ? (
        <g opacity={isRunning ? 1 : 0.72}>
          <circle
            cx="60"
            cy="58"
            r="44"
            stroke="#c2d2f2"
            strokeWidth="3"
            strokeDasharray="10 6"
            className={isRunning ? 'animate-wheel-spin' : ''}
            style={{ transformOrigin: '60px 58px' }}
          />
          <circle cx="60" cy="58" r="39" stroke="#38bdf8" strokeWidth="1" opacity="0.5" />
        </g>
      ) : null}

      {/* Optional Mini Pennant */}
      {showProps && has('flag') ? (
        <g transform="translate(88, 16)">
          <line x1="0" y1="0" x2="0" y2="34" stroke="#e2e8f0" strokeWidth="2" />
          <polygon points="0,0 20,6 0,13" fill="#c23b2b" />
          <rect x="0" y="0" width="7" height="7" fill="#013296" />
        </g>
      ) : null}

      {/* Optional Desk Lamp */}
      {showProps && has('lamp') ? (
        <g transform="translate(14, 24)">
          <line x1="6" y1="48" x2="6" y2="18" stroke="#cbd5e1" strokeWidth="2.5" />
          <path d="M2 20 L14 8 L22 16 L10 26 Z" fill="#f5c469" />
          <polygon points="10,26 22,16 32,48 0,48" fill="#f5c469" opacity="0.16" />
        </g>
      ) : null}

      {/* Soft ground shadow */}
      <ellipse cx="60" cy="98" rx="30" ry="6" fill="#020b28" opacity="0.32" />

      {/* Ears */}
      <circle cx="38" cy="36" r="11" fill="#c79563" />
      <circle cx="38" cy="37" r="6" fill="#f3c6b6" />
      <circle cx="82" cy="36" r="11" fill="#c79563" />
      <circle cx="82" cy="37" r="6" fill="#f3c6b6" />

      {/* Body */}
      <ellipse cx="60" cy="69" rx="34" ry="29" fill="#d9a875" />
      {/* Warm cream belly */}
      <ellipse cx="60" cy="76" rx="22" ry="19" fill="#faf3e6" />

      {/* Fluffy cheeks */}
      <circle cx="38" cy="64" r="11" fill="#f5d5b3" />
      <circle cx="82" cy="64" r="11" fill="#f5d5b3" />

      {/* Tiny Royal Cobalt Metrivox Scarf */}
      <path d="M36 77 Q60 88 84 77 L81 84 Q60 94 39 84 Z" fill="#013296" />
      <path d="M68 82 L75 94 L66 95 L63 83 Z" fill="#1f5eff" />

      {/* Tiny Headphones if unlocked */}
      {showProps && has('headphones') ? (
        <g>
          <path d="M30 48 C30 22, 90 22, 90 48" stroke="#0b1120" strokeWidth="4" fill="none" />
          <rect x="24" y="45" width="9" height="16" rx="3" fill="#38bdf8" />
          <rect x="87" y="45" width="9" height="16" rx="3" fill="#38bdf8" />
        </g>
      ) : null}

      {/* Eyes based on mood */}
      {isSleeping ? (
        <>
          <path d="M44 55 Q49 59 54 55" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M66 55 Q71 59 76 55" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <text x="86" y="34" fill="#38bdf8" fontSize="13" fontWeight="700" fontFamily="monospace">
            z
          </text>
          <text x="95" y="25" fill="#38bdf8" fontSize="10" fontWeight="700" fontFamily="monospace" opacity="0.7">
            z
          </text>
        </>
      ) : isHappy ? (
        <>
          <path d="M44 55 Q49 49 54 55" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M66 55 Q71 49 76 55" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </>
      ) : isSilly ? (
        <>
          <circle cx="49" cy="54" r="5" fill="#1e293b" />
          <circle cx="47.5" cy="52" r="1.8" fill="#ffffff" />
          <path d="M66 54 L76 54" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="49" cy="54" r="4.6" fill="#0f172a" />
          <circle cx="47.5" cy="52.3" r="1.6" fill="#ffffff" />
          <circle cx="71" cy="54" r="4.6" fill="#0f172a" />
          <circle cx="69.5" cy="52.3" r="1.6" fill="#ffffff" />
        </>
      )}

      {/* Pink nose & whiskers */}
      <ellipse cx="60" cy="61" rx="4" ry="2.8" fill="#e89494" />
      <line x1="30" y1="60" x2="41" y2="62" stroke="#574133" strokeWidth="1.2" opacity="0.6" />
      <line x1="29" y1="65" x2="41" y2="65" stroke="#574133" strokeWidth="1.2" opacity="0.6" />
      <line x1="79" y1="62" x2="90" y2="60" stroke="#574133" strokeWidth="1.2" opacity="0.6" />
      <line x1="79" y1="65" x2="91" y2="65" stroke="#574133" strokeWidth="1.2" opacity="0.6" />

      {/* Mouth */}
      {isEating ? (
        <g>
          <ellipse cx="60" cy="69" rx="5.5" ry="4" fill="#6b2e2e" />
          {/* Sunflower seed */}
          <ellipse cx="60" cy="70" rx="5" ry="7.5" transform="rotate(-22 60 70)" fill="#2d3748" stroke="#e2e8f0" strokeWidth="1.2" />
          <line x1="58" y1="64" x2="61" y2="76" stroke="#cbd5e1" strokeWidth="1" />
        </g>
      ) : isSilly ? (
        <path d="M54 67 Q60 73 66 67" stroke="#1e293b" strokeWidth="2" fill="#e89494" />
      ) : (
        <path
          d="M54 66 Q57 69 60 66 Q63 69 66 66"
          stroke="#473428"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Little paws */}
      <ellipse cx="45" cy="95" rx="7" ry="4.5" fill="#f3c6b6" />
      <ellipse cx="75" cy="95" rx="7" ry="4.5" fill="#f3c6b6" />

      {/* Optional Seed Bowl */}
      {showProps && has('bowl') ? (
        <g transform="translate(82, 86)">
          <path d="M0 4 L28 4 L24 14 L4 14 Z" fill="#013296" stroke="#38bdf8" strokeWidth="1" />
          <ellipse cx="14" cy="4" rx="14" ry="3.5" fill="#f5c469" />
        </g>
      ) : null}
    </svg>
  );
}
