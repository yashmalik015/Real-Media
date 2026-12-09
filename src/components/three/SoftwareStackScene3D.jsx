import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import {
  buildSoftwareArchitectureScene,
  tickSoftwareArchitectureScene,
} from './assets/SoftwareArchitecture3D.js';

function SoftwareFallback() {
  return (
    <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'radial-gradient(circle, rgba(52,120,246,0.14) 0%, transparent 65%)' }}>
      <svg viewBox="0 0 320 260" style={{ width: '80%', maxWidth: 290 }}>
        <rect x="110" y="34" width="175" height="118" rx="5" fill="#0c1220" stroke="#3478F6" strokeWidth="1.5" />
        <rect x="34" y="64" width="60" height="128" rx="4" fill="#161b26" stroke="#00D5FF" strokeWidth="1.4" />
        <ellipse cx="145" cy="212" rx="46" ry="16" fill="#161b26" stroke="#45D483" strokeWidth="1.4" />
      </svg>
    </div>
  );
}

export default function SoftwareStackScene3D({ alignRight = true, scrubProgressRef = null }) {
  const handleBuild = useCallback(
    (ctx) => buildSoftwareArchitectureScene({ ...ctx, alignRight }),
    [alignRight]
  );
  const handleTick = useCallback((ctx) => tickSoftwareArchitectureScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      scrubProgressRef={scrubProgressRef}
      textSide={alignRight ? 'left' : 'right'}
      pointerParallax={true}
      interactive={true}
      fallback={<SoftwareFallback />}
      ariaLabel="Interactive 3D software architecture showing open laptop, floating browser windows, mobile mockup, API node, and database stack"
    />
  );
}
