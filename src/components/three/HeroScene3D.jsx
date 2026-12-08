import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import {
  buildComputationalCoreScene,
  tickComputationalCoreScene,
} from './assets/ComputationalCore3D.js';

function HeroHardwareFallback() {
  return (
    <div
      aria-label="Assets Weber 3D Computational Architecture Diagram"
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        pointerEvents: 'none',
      }}
    >
      <svg viewBox="0 0 520 520" style={{ width: 'min(90%, 480px)', opacity: 0.9 }}>
        <defs>
          <radialGradient id="awCoreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF174F" stopOpacity="0.28" />
            <stop offset="70%" stopColor="#FF174F" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#050505" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="260" cy="260" r="220" fill="url(#awCoreGlow)" />
        <circle cx="260" cy="260" r="180" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="6 6" />
        <circle cx="260" cy="260" r="135" fill="none" stroke="rgba(255,23,79,0.45)" strokeWidth="1.5" />
        <rect x="195" y="195" width="130" height="130" rx="8" fill="#111116" stroke="#FF174F" strokeWidth="1.5" />
        <rect x="220" y="220" width="80" height="80" rx="4" fill="#0A0A0D" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <text x="260" y="264" textAnchor="middle" fill="#FFFFFF" fontFamily="monospace" fontSize="12" letterSpacing="3">
          AW-CORE
        </text>
      </svg>
    </div>
  );
}

export default function HeroScene3D() {
  const handleBuild = useCallback((ctx) => buildComputationalCoreScene(ctx), []);
  const handleTick = useCallback((ctx) => tickComputationalCoreScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      pointerParallax={true}
      fallback={<HeroHardwareFallback />}
      ariaLabel="Interactive 3D computational processor core and floating microchips"
    />
  );
}
