import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import { buildAcademyLabScene, tickAcademyLabScene } from './assets/AcademyLab3D.js';

function AcademyFallback() {
  return (
    <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'radial-gradient(circle, rgba(0,213,255,0.14) 0%, transparent 65%)' }}>
      <svg viewBox="0 0 320 260" style={{ width: '80%', maxWidth: 290 }}>
        <rect x="52" y="34" width="216" height="120" rx="5" fill="#090d16" stroke="#00D5FF" strokeWidth="1.5" />
        <rect x="40" y="176" width="240" height="54" rx="6" fill="#181c28" stroke="#45D483" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

export default function AcademyScene3D({ alignRight = true, scrubProgressRef = null }) {
  const handleBuild = useCallback(
    (ctx) => buildAcademyLabScene({ ...ctx, alignRight }),
    [alignRight]
  );
  const handleTick = useCallback((ctx) => tickAcademyLabScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      scrubProgressRef={scrubProgressRef}
      textSide={alignRight ? 'left' : 'right'}
      pointerParallax={true}
      interactive={true}
      fallback={<AcademyFallback />}
      ariaLabel="Interactive 3D developer desk with dual coding monitors, mechanical keyboard, and programming books"
    />
  );
}
