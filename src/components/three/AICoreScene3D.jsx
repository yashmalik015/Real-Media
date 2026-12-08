import { useCallback, useEffect, useRef } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import { buildAINeuralCoreScene, tickAINeuralCoreScene } from './assets/AINeuralCore3D.js';

function AICoreFallback() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        background: 'radial-gradient(circle, rgba(255,23,79,0.12) 0%, transparent 65%)',
      }}
    >
      <svg viewBox="0 0 320 320" style={{ width: '80%', maxWidth: 280 }}>
        <polygon points="160,30 270,95 270,225 160,290 50,225 50,95" fill="none" stroke="rgba(255,23,79,0.5)" strokeWidth="1.5" />
        <circle cx="160" cy="160" r="56" fill="#111116" stroke="#FF174F" strokeWidth="1.5" />
        <text x="160" y="164" textAnchor="middle" fill="#FFFFFF" fontFamily="monospace" fontSize="11" letterSpacing="2">
          AI CORE
        </text>
      </svg>
    </div>
  );
}

export default function AICoreScene3D({ activeStage = 0 }) {
  const activeStageRef = useRef(activeStage);

  useEffect(() => {
    activeStageRef.current = activeStage;
  }, [activeStage]);

  const handleBuild = useCallback((ctx) => buildAINeuralCoreScene(ctx), []);
  const handleTick = useCallback(
    (ctx) => tickAINeuralCoreScene({ ...ctx, activeStage: activeStageRef.current }),
    []
  );

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      pointerParallax={true}
      fallback={<AICoreFallback />}
      ariaLabel="Interactive 3D AI neural processing core"
    />
  );
}
