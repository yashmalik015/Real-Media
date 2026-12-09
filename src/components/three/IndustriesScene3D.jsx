import { useCallback, useEffect, useRef } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import {
  buildIndustriesWorldsScene,
  tickIndustriesWorldsScene,
} from './assets/IndustriesWorlds3D.js';

function IndustriesFallback() {
  return (
    <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'radial-gradient(circle, rgba(0,213,255,0.12) 0%, transparent 65%)' }}>
      <svg viewBox="0 0 320 260" style={{ width: '76%', maxWidth: 280 }}>
        <rect x="64" y="54" width="192" height="132" rx="6" fill="#0d1322" stroke="#00D5FF" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

export default function IndustriesScene3D({ activeIndustry = 'education', alignRight = true, scrubProgressRef = null }) {
  const sectorRef = useRef(activeIndustry);

  useEffect(() => {
    sectorRef.current = activeIndustry;
  }, [activeIndustry]);

  const handleBuild = useCallback(
    (ctx) => buildIndustriesWorldsScene({ ...ctx, alignRight }),
    [alignRight]
  );
  const handleTick = useCallback(
    (ctx) => tickIndustriesWorldsScene({ ...ctx, activeIndustry: sectorRef.current }),
    []
  );

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      scrubProgressRef={scrubProgressRef}
      textSide={alignRight ? 'left' : 'right'}
      pointerParallax={true}
      interactive={true}
      fallback={<IndustriesFallback />}
      ariaLabel="Interactive 3D industry technology environment"
    />
  );
}
