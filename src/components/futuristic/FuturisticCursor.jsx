import { useEffect, useRef } from 'react';

export function FuturisticCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  const pos = useRef({ x: -100, y: -100 });
  const target = useRef({ x: -100, y: -100 });
  const hoveringRef = useRef(false);

  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isTouch || reduced) return;

    const handleMouseMove = (e) => {
      target.current.x = e.clientX;
      target.current.y = e.clientY;
      const interactive = e.target?.closest?.('a, button, [role="button"], [data-cursor="interactive"], input, select, textarea');
      hoveringRef.current = Boolean(interactive);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    let animId = null;
    let isHidden = false;

    const handleVisibilityChange = () => {
      isHidden = document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const render = () => {
      if (!isHidden) {
        pos.current.x += (target.current.x - pos.current.x) * 0.22;
        pos.current.y += (target.current.y - pos.current.y) * 0.22;

        const isHover = hoveringRef.current;

        if (dotRef.current) {
          dotRef.current.style.transform = `translate3d(${target.current.x}px, ${target.current.y}px, 0px) scale(${isHover ? 1.5 : 1})`;
        }
        if (ringRef.current) {
          ringRef.current.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0px) scale(${isHover ? 1.45 : 1})`;
          ringRef.current.style.borderColor = isHover ? '#FF174F' : 'rgba(255, 23, 79, 0.45)';
          ringRef.current.style.backgroundColor = isHover ? 'rgba(255, 23, 79, 0.08)' : 'transparent';
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (animId) cancelAnimationFrame(animId);
    };
  }, []);

  if (typeof window !== 'undefined') {
    if (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return null;
    }
  }

  return (
    <>
      <div
        ref={dotRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: -3,
          left: -3,
          width: 6,
          height: 6,
          borderRadius: '50%',
          backgroundColor: '#FF174F',
          pointerEvents: 'none',
          zIndex: 99999,
          willChange: 'transform',
        }}
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: -16,
          left: -16,
          width: 32,
          height: 32,
          borderRadius: '50%',
          border: '1px solid rgba(255, 23, 79, 0.45)',
          pointerEvents: 'none',
          zIndex: 99998,
          transition: 'border-color 0.2s ease, background-color 0.2s ease',
          willChange: 'transform',
        }}
      />
    </>
  );
}
