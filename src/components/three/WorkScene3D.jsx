import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import { buildWorkShowcaseScene, tickWorkShowcaseScene } from './assets/WorkShowcase3D.js';

function WorkFallback() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        background:
          'radial-gradient(circle, rgba(255, 150, 61, 0.14) 0%, rgba(0, 213, 255, 0.08) 45%, transparent 72%)',
      }}
    >
      <svg viewBox="0 0 320 260" style={{ width: '78%', maxWidth: 290 }}>
        <rect x="75" y="54" width="170" height="106" rx="6" fill="#0d1322" stroke="#00D5FF" strokeWidth="1.5" />
        <rect x="26" y="34" width="106" height="68" rx="4" fill="#151924" stroke="#FF963D" strokeWidth="1.2" />
        <rect x="194" y="132" width="104" height="68" rx="4" fill="#151924" stroke="#9164FF" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

export default function WorkScene3D({ alignRight = true, scrubProgressRef = null }) {
  const handleBuild = useCallback(
    (ctx) => buildWorkShowcaseScene({ ...ctx, alignRight }),
    [alignRight]
  );
  const handleTick = useCallback((ctx) => tickWorkShowcaseScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      scrubProgressRef={scrubProgressRef}
      textSide={alignRight ? 'left' : 'right'}
      pointerParallax={true}
      interactive={true}
      fallback={<WorkFallback />}
      ariaLabel="Interactive 3D exhibition screen rig displaying selected client software, mobile builds, and creative reels"
    />
  );
}
