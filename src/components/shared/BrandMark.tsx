export const OFFICIAL_LOGO_URL = '/assets/aistudio/l__2__bb2fe69f.png';

interface BrandMarkProps {
  className?: string;
  size?: number;
  variant?: 'tile' | 'clean';
}

/**
 * Official Metrivox Studios logo mark using the studio's uploaded PNG asset.
 */
export function BrandMark({ className = '', size = 38, variant = 'tile' }: BrandMarkProps) {
  return (
    <img
      src={OFFICIAL_LOGO_URL}
      alt="Metrivox Studios logo"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 object-cover ${
        variant === 'tile'
          ? 'ring-1 ring-white/25 shadow-[0_10px_28px_rgba(0,14,68,0.55)]'
          : ''
      } ${className}`}
    />
  );
}
