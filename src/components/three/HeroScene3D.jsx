import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import {
  buildHeroWorkstationScene,
  tickHeroWorkstationScene,
} from './assets/HeroWorkstation3D.js';

function HeroWorkstationFallback() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        background:
          'radial-gradient(circle at 68% 46%, rgba(52,120,246,0.16) 0%, rgba(0,213,255,0.08) 36%, transparent 65%)',
      }}
    >
      <svg viewBox="0 0 420 340" style={{ width: '68%', maxWidth: 420, opacity: 0.9 }}>
        <rect x="70" y="70" width="230" height="190" rx="6" fill="#0d111a" stroke="#3478F6" strokeWidth="1.5" />
        <rect x="125" y="108" width="84" height="84" rx="4" fill="#182030" stroke="#00D5FF" strokeWidth="1.5" />
        <text x="167" y="154" textAnchor="middle" fill="#FFFFFF" fontFamily="monospace" fontSize="10">AW-CPU</text>
        <rect x="195" y="185" width="175" height="68" rx="5" fill="#131722" stroke="#D4DAE6" strokeWidth="1.2" />
        <circle cx="242" cy="219" r="18" fill="none" stroke="#00D5FF" strokeWidth="1.2" />
        <circle cx="300" cy="219" r="18" fill="none" stroke="#3478F6" strokeWidth="1.2" />
        <rect x="260" y="46" width="110" height="72" rx="4" fill="#090d16" stroke="#9164FF" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

export default function HeroScene3D({ scrubProgressRef = null }) {
  const handleBuild = useCallback((ctx) => buildHeroWorkstationScene(ctx), []);
  const handleTick = useCallback((ctx) => tickHeroWorkstationScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      scrubProgressRef={scrubProgressRef}
      textSide="left"
      pointerParallax={true}
      interactive={true}
      fallback={<HeroWorkstationFallback />}
      ariaLabel="Interactive 3D exploded workstation assembly featuring motherboard, GPU, CPU, RAM, and glass laptop"
    />
  );
}
