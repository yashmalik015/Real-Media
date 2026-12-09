import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import {
  buildProductsShowcaseScene,
  tickProductsShowcaseScene,
} from './assets/ProductsShowcase3D.js';

function ProductsFallback() {
  return (
    <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'radial-gradient(circle, rgba(69,212,131,0.12) 0%, transparent 65%)' }}>
      <svg viewBox="0 0 320 260" style={{ width: '78%', maxWidth: 290 }}>
        <rect x="64" y="48" width="180" height="114" rx="5" fill="#0d1322" stroke="#3478F6" strokeWidth="1.5" />
        <rect x="132" y="106" width="144" height="92" rx="5" fill="#0e161d" stroke="#45D483" strokeWidth="1.5" />
        <rect x="28" y="96" width="52" height="106" rx="6" fill="#141824" stroke="#9164FF" strokeWidth="1.4" />
      </svg>
    </div>
  );
}

export default function ProductsScene3D({ alignRight = true, scrubProgressRef = null }) {
  const handleBuild = useCallback(
    (ctx) => buildProductsShowcaseScene({ ...ctx, alignRight }),
    [alignRight]
  );
  const handleTick = useCallback((ctx) => tickProductsShowcaseScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      scrubProgressRef={scrubProgressRef}
      textSide={alignRight ? 'left' : 'right'}
      pointerParallax={true}
      interactive={true}
      fallback={<ProductsFallback />}
      ariaLabel="Interactive 3D proprietary software windows, CRM workspace, and mobile companion showcase"
    />
  );
}
