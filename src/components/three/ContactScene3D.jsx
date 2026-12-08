import { useCallback } from 'react';
import { ThreeCanvasShell } from './ThreeCanvasShell.jsx';
import {
  buildContactRelayScene,
  tickContactRelayScene,
} from './assets/ContactRelay3D.js';

export default function ContactScene3D({ alignRight = true }) {
  const handleBuild = useCallback(
    (ctx) => buildContactRelayScene({ ...ctx, alignRight }),
    [alignRight]
  );
  const handleTick = useCallback((ctx) => tickContactRelayScene(ctx), []);

  return (
    <ThreeCanvasShell
      onBuildScene={handleBuild}
      onTick={handleTick}
      pointerParallax={true}
      ariaLabel="Interactive 3D signal relay beacon converging project briefs"
    />
  );
}
