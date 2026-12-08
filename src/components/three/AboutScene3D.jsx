import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import {
  buildAboutArchitectureScene,
  tickAboutArchitectureScene,
} from './assets/AboutArchitecture3D.js';

export default function AboutScene3D({ alignRight = true }) {
  const handleBuild = useCallback(
    (ctx) => buildAboutArchitectureScene({ ...ctx, alignRight }),
    [alignRight]
  );
  const handleTick = useCallback((ctx) => tickAboutArchitectureScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      pointerParallax={true}
      ariaLabel="Interactive 3D architectural compass of the five Assets Weber divisions"
    />
  );
}
