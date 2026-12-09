import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import {
  buildCreativeStudioScene,
  tickCreativeStudioScene,
} from './assets/CreativeStudio3D.js';

function CreativeFallback() {
  return (
    <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'radial-gradient(circle, rgba(255,150,61,0.14) 0%, transparent 65%)' }}>
      <svg viewBox="0 0 320 260" style={{ width: '80%', maxWidth: 290 }}>
        <rect x="36" y="76" width="94" height="68" rx="6" fill="#171b26" stroke="#FF963D" strokeWidth="1.5" />
        <circle cx="152" cy="110" r="24" fill="#111520" stroke="#9164FF" strokeWidth="1.5" />
        <rect x="172" y="42" width="118" height="86" rx="4" fill="#10141f" stroke="#00D5FF" strokeWidth="1.2" />
        <rect x="175" y="160" width="96" height="44" rx="14" fill="#181c28" stroke="#3478F6" strokeWidth="1.4" />
      </svg>
    </div>
  );
}

export default function CreativeScene3D({ alignLeft = true, scrubProgressRef = null }) {
  const handleBuild = useCallback(
    (ctx) => buildCreativeStudioScene({ ...ctx, alignLeft }),
    [alignLeft]
  );
  const handleTick = useCallback((ctx) => tickCreativeStudioScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      scrubProgressRef={scrubProgressRef}
      textSide={alignLeft ? 'right' : 'none'}
      pointerParallax={true}
      interactive={true}
      fallback={<CreativeFallback />}
      ariaLabel="Interactive 3D cinema camera, studio key light, VFX compositing layers, editing timeline, and game controller"
    />
  );
}
