import { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

/**
 * Subtle magnetic cursor crosshair + ambient cyan spotlight for desktop fine pointers.
 * Fully disabled on touch screens and when prefers-reduced-motion is enabled.
 */
export function CursorFollower() {
  const prefersReduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const smoothX = useSpring(mouseX, { stiffness: 320, damping: 28, mass: 0.4 });
  const smoothY = useSpring(mouseY, { stiffness: 320, damping: 28, mass: 0.4 });

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)');
    setEnabled(finePointer.matches);
    if (!finePointer.matches) return;

    function handleMove(event: PointerEvent) {
      mouseX.set(event.clientX);
      mouseY.set(event.clientY);
      const target = event.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, [role="button"], input, textarea, select')
      );
      setIsHovering(interactive);
    }

    function handleLeave() {
      mouseX.set(-200);
      mouseY.set(-200);
    }

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerleave', handleLeave);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerleave', handleLeave);
    };
  }, [mouseX, mouseY, prefersReduced]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {/* Subtle ambient mouse-reactive light */}
      <motion.div
        className="absolute top-0 left-0 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.07]"
        style={{
          x: smoothX,
          y: smoothY,
          background: 'radial-gradient(circle, #22D3EE 0%, #2563EB 40%, transparent 72%)',
        }}
      />

      {/* Precision sharp reticle ring */}
      <motion.div
        className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 border border-mv-cyan/70 transition-[width,height,background-color] duration-150"
        style={{
          x: smoothX,
          y: smoothY,
          width: isHovering ? 34 : 18,
          height: isHovering ? 34 : 18,
          rotate: isHovering ? 45 : 0,
          backgroundColor: isHovering ? 'rgba(34,211,238,0.08)' : 'transparent',
        }}
      />
    </div>
  );
}
