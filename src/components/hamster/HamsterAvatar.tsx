import { useId } from 'react';
import type { HamsterMood } from '../../lib/studioDefaults';

interface HamsterAvatarProps {
  mood: HamsterMood;
  size?: number;
  className?: string;
  showProps?: boolean;
  unlockedDecorations?: string[];
  drinking?: boolean;
}

/**
 * Hand-illustrated golden Syrian hamster (Hammy) with layered fur shading,
 * expressive ears/whiskers/cheeks, knitted studio scarf, and animated poses.
 */
export function HamsterAvatar({
  mood,
  size = 116,
  className = '',
  showProps = false,
  unlockedDecorations = [],
  drinking = false,
}: HamsterAvatarProps) {
  const uid = useId().replace(/:/g, '');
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
      viewBox="0 0 140 132"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${
        isRunning
          ? 'animate-hamster-bob'
          : isSleeping
            ? 'animate-hamster-breathe'
            : ''
      } ${className}`}
      role="img"
      aria-label={`Hammy feeling ${mood}`}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id={`furBody-${uid}`} cx="42%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#f4cfa0" />
          <stop offset="48%" stopColor="#d99f62" />
          <stop offset="86%" stopColor="#b9773f" />
          <stop offset="100%" stopColor="#94592a" />
        </radialGradient>

        <radialGradient id={`furCrown-${uid}`} cx="46%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#efc28b" />
          <stop offset="65%" stopColor="#c9854a" />
          <stop offset="100%" stopColor="#9c5d2c" />
        </radialGradient>

        <radialGradient id={`bellyFur-${uid}`} cx="50%" cy="38%" r="68%">
          <stop offset="0%" stopColor="#fffaf1" />
          <stop offset="72%" stopColor="#f4e6cf" />
          <stop offset="100%" stopColor="#e2c9a6" />
        </radialGradient>

        <radialGradient id={`cheekFur-${uid}`} cx="50%" cy="40%" r="62%">
          <stop offset="0%" stopColor="#fff4e3" />
          <stop offset="68%" stopColor="#f1d3b1" />
          <stop offset="100%" stopColor="#d59d6d" />
        </radialGradient>

        <radialGradient id={`earInner-${uid}`} cx="45%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#f5c3b6" />
          <stop offset="75%" stopColor="#d98f82" />
          <stop offset="100%" stopColor="#b56c63" />
        </radialGradient>

        <linearGradient id={`scarfGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1e4db7" />
          <stop offset="55%" stopColor="#0f3488" />
          <stop offset="100%" stopColor="#091f59" />
        </linearGradient>

        <radialGradient id={`noseGrad-${uid}`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#f9b5b8" />
          <stop offset="70%" stopColor="#d6787e" />
          <stop offset="100%" stopColor="#a75259" />
        </radialGradient>

        <radialGradient id={`groundShadow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1e1308" stopOpacity="0.48" />
          <stop offset="70%" stopColor="#1e1308" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#1e1308" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Contact Ground Shadow */}
      <ellipse
        cx="70"
        cy="115"
        rx={isRunning ? 33 : isSleeping ? 42 : 36}
        ry={isSleeping ? 7 : 6.5}
        fill={`url(#groundShadow-${uid})`}
      />

      {/* Optional mini studio headphones stand/worn */}
      {showProps && has('headphones') && !isSleeping ? (
        <g>
          <path
            d="M36 48 C36 16, 104 16, 104 48"
            stroke="#1e293b"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="30" y="42" width="11" height="20" rx="5" fill="#0ea5e9" stroke="#0b1120" strokeWidth="1.5" />
          <rect x="99" y="42" width="11" height="20" rx="5" fill="#0ea5e9" stroke="#0b1120" strokeWidth="1.5" />
        </g>
      ) : null}

      {isSleeping ? (
        /* ================= COZY CURLED SLEEPING POSE ================= */
        <g transform="translate(0, 14)">
          {/* Curled plump back */}
          <path
            d="M27 84 C24 58, 44 40, 74 41 C100 42, 114 59, 113 82 C112 97, 94 103, 70 103 C46 103, 29 97, 27 84 Z"
            fill={`url(#furBody-${uid})`}
          />
          {/* Soft cream under-curl */}
          <path
            d="M34 86 C36 74, 52 67, 74 68 C94 69, 104 77, 103 88 C99 98, 86 101, 69 101 C51 101, 36 96, 34 86 Z"
            fill={`url(#bellyFur-${uid})`}
            opacity="0.92"
          />
          {/* Dorsal honey stripe highlight */}
          <path
            d="M52 46 Q73 42 94 50"
            stroke="#8e5225"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.22"
          />
          {/* Fluffy stub tail */}
          <circle cx="109" cy="83" r="6.5" fill="#fff6e8" stroke="#d9b28a" strokeWidth="0.8" />
          {/* Folded ear */}
          <path
            d="M42 52 C33 44, 34 32, 46 34 C53 35, 57 42, 55 49 Z"
            fill="#c78348"
          />
          <ellipse cx="45" cy="42" rx="5.5" ry="4.5" transform="rotate(-18 45 42)" fill={`url(#earInner-${uid})`} />
          {/* Resting front ear */}
          <path
            d="M68 48 C65 37, 74 31, 82 37 C86 41, 85 49, 78 52 Z"
            fill="#b9773f"
          />
          <ellipse cx="76" cy="42" rx="4.5" ry="3.8" transform="rotate(14 76 42)" fill={`url(#earInner-${uid})`} />
          {/* Cozy face resting on paws */}
          <ellipse cx="55" cy="70" rx="20" ry="15" fill={`url(#cheekFur-${uid})`} />
          <path
            d="M43 68 Q48 72 53 68"
            stroke="#3a2315"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M61 69 Q66 73 71 69"
            stroke="#3a2315"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="57" cy="75" rx="3.4" ry="2.4" fill={`url(#noseGrad-${uid})`} />
          {/* Tucked tiny paw */}
          <ellipse cx="48" cy="88" rx="8" ry="5" fill="#f3c6b8" stroke="#cb9484" strokeWidth="0.8" />
          <ellipse cx="64" cy="91" rx="7.5" ry="4.5" fill="#f3c6b8" stroke="#cb9484" strokeWidth="0.8" />
          {/* Subtle floating z */}
          <text x="95" y="34" fill="#e2e8f0" fontSize="13" fontWeight="600" fontFamily="monospace" opacity="0.85">
            z
          </text>
          <text x="106" y="23" fill="#e2e8f0" fontSize="10" fontWeight="600" fontFamily="monospace" opacity="0.55">
            z
          </text>
        </g>
      ) : (
        /* ================= ACTIVE ILLUSTRATED HAMMY POSE ================= */
        <g transform={drinking ? 'translate(0, -4) rotate(-8 70 72)' : undefined}>
          {/* Cute little stub tail peeking at back */}
          <circle cx="38" cy="92" r="6" fill="#fff5e6" stroke="#d9b794" strokeWidth="0.8" />

          {/* Back rounded ears with inner velvet peach & tiny rim tufts */}
          <g>
            <path
              d="M36 44 C26 34, 28 19, 41 20 C51 21, 56 31, 53 43 Z"
              fill="#b8743a"
            />
            <ellipse cx="42" cy="31" rx="7.8" ry="8.5" transform="rotate(-14 42 31)" fill={`url(#earInner-${uid})`} />
            <path d="M35 30 Q39 33 41 37" stroke="#f5d5b6" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
          </g>
          <g>
            <path
              d="M87 43 C84 31, 89 21, 99 20 C112 19, 114 34, 104 44 Z"
              fill="#b8743a"
            />
            <ellipse cx="98" cy="31" rx="7.8" ry="8.5" transform="rotate(14 98 31)" fill={`url(#earInner-${uid})`} />
            <path d="M105 30 Q101 33 99 37" stroke="#f5d5b6" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
          </g>

          {/* Back hind paws */}
          <g transform={isRunning ? 'translate(-4, -3) rotate(-18 48 108)' : undefined}>
            <ellipse cx="48" cy="109" rx="10" ry="5.5" fill="#eab3a5" stroke="#be8375" strokeWidth="0.8" />
            <line x1="43" y1="108" x2="43" y2="112" stroke="#b9776a" strokeWidth="1" strokeLinecap="round" />
            <line x1="48" y1="109" x2="48" y2="113" stroke="#b9776a" strokeWidth="1" strokeLinecap="round" />
            <line x1="53" y1="108" x2="53" y2="112" stroke="#b9776a" strokeWidth="1" strokeLinecap="round" />
          </g>
          <g transform={isRunning ? 'translate(4, 2) rotate(18 92 108)' : undefined}>
            <ellipse cx="92" cy="109" rx="10" ry="5.5" fill="#eab3a5" stroke="#be8375" strokeWidth="0.8" />
            <line x1="87" y1="108" x2="87" y2="112" stroke="#b9776a" strokeWidth="1" strokeLinecap="round" />
            <line x1="92" y1="109" x2="92" y2="113" stroke="#b9776a" strokeWidth="1" strokeLinecap="round" />
            <line x1="97" y1="108" x2="97" y2="112" stroke="#b9776a" strokeWidth="1" strokeLinecap="round" />
          </g>

          {/* Organic Plump Hamster Torso Silhouette */}
          <path
            d="M35 66 C32 45, 48 28, 70 28 C92 28, 108 45, 105 66 C112 76, 111 94, 98 103 C88 110, 52 110, 42 103 C29 94, 28 76, 35 66 Z"
            fill={`url(#furBody-${uid})`}
          />

          {/* Warm Crown Fur Tuft Shading */}
          <path
            d="M42 46 C46 31, 61 28, 70 29 C79 28, 94 31, 98 46 C90 42, 79 44, 70 39 C61 44, 50 42, 42 46 Z"
            fill={`url(#furCrown-${uid})`}
            opacity="0.7"
          />

          {/* Soft cream belly fur with tufted edges */}
          <path
            d="M46 78 C49 64, 59 58, 70 58 C81 58, 91 64, 94 78 C96 92, 88 105, 70 105 C52 105, 44 92, 46 78 Z"
            fill={`url(#bellyFur-${uid})`}
          />

          {/* Subtle fur cheek/side tuft lines */}
          <path d="M36 60 Q32 63 35 66" stroke="#fff3de" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
          <path d="M104 60 Q108 63 105 66" stroke="#fff3de" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />

          {/* Plump cream cheeks (puff noticeably wider while munching!) */}
          <ellipse
            cx={isEating ? 42 : 46}
            cy="66"
            rx={isEating ? 19.5 : 15.5}
            ry={isEating ? 14 : 12.5}
            fill={`url(#cheekFur-${uid})`}
          />
          <ellipse
            cx={isEating ? 98 : 94}
            cy="66"
            rx={isEating ? 19.5 : 15.5}
            ry={isEating ? 14 : 12.5}
            fill={`url(#cheekFur-${uid})`}
          />

          {/* Subtle rosy blush under eyes */}
          <ellipse cx="46" cy="64" rx="6.5" ry="3.8" fill="#ea8a8f" opacity="0.34" />
          <ellipse cx="94" cy="64" rx="6.5" ry="3.8" fill="#ea8a8f" opacity="0.34" />

          {/* Subtle cream forehead blaze */}
          <path
            d="M66 36 C67 44, 62 49, 70 54 C78 49, 73 44, 74 36 C71 34, 69 34, 66 36 Z"
            fill="#fff8ea"
            opacity="0.45"
          />

          {/* Knitted Cobalt Metrivox Studio Scarf */}
          <g>
            <path
              d="M40 79 C55 90, 85 90, 100 79 L97 87 C82 97, 58 97, 43 87 Z"
              fill={`url(#scarfGrad-${uid})`}
            />
            <path
              d="M43 82 C57 92, 83 92, 97 82"
              stroke="#60a5fa"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.65"
            />
            {/* Scarf tail with fringes */}
            <path d="M80 86 L87 101 L76 102 L72 88 Z" fill="#1d4ed8" />
            <line x1="76.5" y1="102" x2="76" y2="105.5" stroke="#93c5fd" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="80" y1="102" x2="80" y2="106" stroke="#93c5fd" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="83.5" y1="101.5" x2="84" y2="105.5" stroke="#93c5fd" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="86.5" y1="101" x2="87.5" y2="104.5" stroke="#93c5fd" strokeWidth="1.2" strokeLinecap="round" />
          </g>

          {/* Expressive Eyes */}
          {isHappy ? (
            <>
              <path d="M49 54 Q55 47 61 54" stroke="#24160e" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M79 54 Q85 47 91 54" stroke="#24160e" strokeWidth="3" strokeLinecap="round" fill="none" />
            </>
          ) : isSilly ? (
            <>
              <ellipse cx="55" cy="53" rx="5.5" ry="6" fill="#1c120b" />
              <circle cx="53.3" cy="50.5" r="2.1" fill="#ffffff" />
              <circle cx="56.8" cy="55" r="1" fill="#ffffff" opacity="0.7" />
              <path d="M79 53 Q85 57 91 52" stroke="#24160e" strokeWidth="3" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              {/* Left glossy eye */}
              <ellipse cx="55" cy="53" rx="5.6" ry="6" fill="#1b110a" />
              <circle cx="53" cy="50.6" r="2.2" fill="#ffffff" />
              <circle cx="57" cy="55.2" r="1" fill="#ffffff" opacity="0.72" />
              {/* Right glossy eye */}
              <ellipse cx="85" cy="53" rx="5.6" ry="6" fill="#1b110a" />
              <circle cx="83" cy="50.6" r="2.2" fill="#ffffff" />
              <circle cx="87" cy="55.2" r="1" fill="#ffffff" opacity="0.72" />
            </>
          )}

          {/* Soft glossy pink teardrop nose */}
          <path
            d="M65 59 C65 56.5, 75 56.5, 75 59 C75 62.5, 71.8 64.8, 70 64.8 C68.2 64.8, 65 62.5, 65 59 Z"
            fill={`url(#noseGrad-${uid})`}
          />
          <ellipse cx="68.2" cy="59" rx="1.6" ry="1" fill="#fff0f0" opacity="0.85" />

          {/* Fine curved whiskers */}
          <g stroke="#5c4230" strokeWidth="1.05" strokeLinecap="round" opacity="0.62">
            <path d="M44 61 Q31 58 21 56" />
            <path d="M43 65 Q30 65 19 66" />
            <path d="M44 69 Q32 71 23 75" />
            <path d="M96 61 Q109 58 119 56" />
            <path d="M97 65 Q110 65 121 66" />
            <path d="M96 69 Q108 71 117 75" />
          </g>

          {/* Mouth + Seed when eating */}
          {isEating ? (
            <g>
              <ellipse cx="70" cy="70" rx="5.5" ry="4" fill="#6b2f2f" />
              {/* Buck tooth hint */}
              <rect x="68.5" y="66.8" width="3" height="2.4" rx="0.6" fill="#fffdf7" />
              {/* Striped sunflower seed held up */}
              <g transform="translate(70, 74) rotate(-18)">
                <path
                  d="M0 -8 C5 -5, 6.5 2, 4 7 C2 10, -2 10, -4 7 C-6.5 2, -5 -5, 0 -8 Z"
                  fill="#2d343d"
                  stroke="#e7e1d4"
                  strokeWidth="1.1"
                />
                <path d="M-1.5 -6 C-2.5 0, -2.2 5, -1 8" stroke="#f0ebe0" strokeWidth="1" opacity="0.9" />
                <path d="M1.8 -5 C2.5 0, 2.2 5, 1.3 8" stroke="#f0ebe0" strokeWidth="0.9" opacity="0.7" />
              </g>
            </g>
          ) : drinking ? (
            <ellipse cx="70" cy="68.5" rx="3.2" ry="3.6" fill="#c96f73" />
          ) : isSilly ? (
            <path d="M63 67 Q70 74 77 67 Z" fill="#e5868b" stroke="#472a1c" strokeWidth="1.3" />
          ) : (
            <path
              d="M62 67 Q66 71 70 67.5 Q74 71 78 67"
              stroke="#472d1f"
              strokeWidth="1.9"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Front tiny paws (holding seed if eating, reaching up if drinking) */}
          {isEating ? (
            <>
              <ellipse cx="62" cy="77" rx="5.5" ry="4" transform="rotate(-18 62 77)" fill="#f4c7b8" stroke="#c38777" strokeWidth="0.8" />
              <ellipse cx="78" cy="77" rx="5.5" ry="4" transform="rotate(18 78 77)" fill="#f4c7b8" stroke="#c38777" strokeWidth="0.8" />
            </>
          ) : (
            <>
              <ellipse
                cx="56"
                cy={drinking ? 79 : 88}
                rx="6.2"
                ry="4.2"
                fill="#f4c7b8"
                stroke="#c38777"
                strokeWidth="0.8"
              />
              <ellipse
                cx="84"
                cy={drinking ? 79 : 88}
                rx="6.2"
                ry="4.2"
                fill="#f4c7b8"
                stroke="#c38777"
                strokeWidth="0.8"
              />
            </>
          )}
        </g>
      )}
    </svg>
  );
}
