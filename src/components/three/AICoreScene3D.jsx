import { useCallback, useEffect, useRef } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import { buildAINeuralCoreScene, tickAINeuralCoreScene } from './assets/AINeuralCore3D.js';

function AINeuralFallback() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        background: 'radial-gradient(circle, rgba(145,100,255,0.14) 0%, transparent 65%)',
      }}
    >
      <svg viewBox="0 0 320 300" style={{ width: '78%', maxWidth: 280 }}>
        <rect x="85" y="70" width="150" height="36" rx="4" fill="#141724" stroke="#9164FF" strokeWidth="1.5" />
        <rect x="95" y="132" width="130" height="36" rx="4" fill="#141724" stroke="#00D5FF" strokeWidth="1.5" />
        <rect x="105" y="194" width="110" height="36" rx="4" fill="#141724" stroke="#45D483" strokeWidth="1.5" />
        <text x="160" y="154" textAnchor="middle" fill="#FFFFFF" fontFamily="monospace" fontSize="10" letterSpacing="1.5">
          AW // NPU MATRIX
        </text>
      </svg>
    </div>
  );
}

export default function AICoreScene3D({ activeStage = 0, alignLeft = true, scrubProgressRef = null }) {
  const activeStageRef = useRef(activeStage);

  useEffect(() => {
    activeStageRef.current = activeStage;
  }, [activeStage]);

  const handleBuild = useCallback(
    (ctx) => buildAINeuralCoreScene({ ...ctx, alignLeft }),
    [alignLeft]
  );
  const handleTick = useCallback(
    (ctx) => tickAINeuralCoreScene({ ...ctx, activeStage: activeStageRef.current }),
    []
  );

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      scrubProgressRef={scrubProgressRef}
      textSide={alignLeft ? 'right' : 'left'}
      pointerParallax={true}
      interactive={true}
      fallback={<AINeuralFallback />}
      ariaLabel="Interactive 3D AI tensor processing blades and automation network"
    />
  );
}
