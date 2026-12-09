import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import { buildExplodedGPUScene, tickExplodedGPUScene } from './assets/ExplodedGPU3D.js';

function GPUFallback() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        background:
          'radial-gradient(circle at 60% 50%, rgba(0, 213, 255, 0.14) 0%, rgba(52, 120, 246, 0.08) 40%, transparent 70%)',
      }}
    >
      <svg viewBox="0 0 380 260" style={{ width: '78%', maxWidth: 360 }}>
        <rect x="40" y="34" width="300" height="44" rx="8" fill="#181c26" stroke="#D4DAE6" strokeWidth="1.4" />
        <rect x="52" y="106" width="276" height="42" rx="4" fill="#141822" stroke="#FF963D" strokeWidth="1.3" />
        <rect x="44" y="176" width="292" height="48" rx="4" fill="#0d121d" stroke="#00D5FF" strokeWidth="1.4" />
        <rect x="158" y="184" width="52" height="32" rx="3" fill="#00D5FF" fillOpacity="0.28" stroke="#00D5FF" />
      </svg>
    </div>
  );
}

export default function GPUDisassemblyScene3D({ scrubProgressRef }) {
  const handleBuild = useCallback((ctx) => buildExplodedGPUScene(ctx), []);
  const handleTick = useCallback((ctx) => tickExplodedGPUScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      scrubProgressRef={scrubProgressRef}
      textSide="left"
      pointerParallax={true}
      interactive={true}
      fallback={<GPUFallback />}
      ariaLabel="Interactive 3D exploded graphics processor assembly showing outer casing, cooling fans, heatsink fin array, silicon die, VRAM, and PCB layers"
    />
  );
}
