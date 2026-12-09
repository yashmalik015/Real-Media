import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import {
  buildAboutArchitectureScene,
  tickAboutArchitectureScene,
} from './assets/AboutArchitecture3D.js';

export default function AboutScene3D({ alignRight = true, scrubProgressRef = null }) {
  const handleBuild = useCallback(
    (ctx) => buildAboutArchitectureScene({ ...ctx, alignRight }),
    [alignRight]
  );
  const handleTick = useCallback((ctx) => tickAboutArchitectureScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      scrubProgressRef={scrubProgressRef}
      textSide={alignRight ? 'left' : 'right'}
      pointerParallax={true}
      interactive={true}
      ariaLabel="Interactive 3D architectural compass of the five Assets Weber divisions"
    />
  );
}
