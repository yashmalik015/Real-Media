import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { isWebGLAvailable, createStudioEnvMap } from './threeUtils.js';

/**
 * Reusable high-performance WebGL Three.js host:
 * - Auto-pauses when scrolled out of viewport (IntersectionObserver) or tab hidden
 * - Respects prefers-reduced-motion (renders static high-res frame)
 * - Caps DPR for 60fps on desktop and mobile
 * - Provides clean fallback if WebGL is unavailable
 */
export function ThreeCanvasShell({
  onBuildScene,
  onTick,
  pointerParallax = true,
  fallback = null,
  className = '',
  style = {},
  ariaLabel = 'Interactive 3D technology visualization',
}) {
  const containerRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const tickRef = useRef(onTick);

  useEffect(() => {
    tickRef.current = onTick;
  }, [onTick]);

  const [webglSupported] = useState(() => isWebGLAvailable());

  useEffect(() => {
    if (!webglSupported) return;
    const container = containerRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const dprCap = isMobile ? 1.25 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 480);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isMobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const envRT = createStudioEnvMap(renderer);
    const scene = new THREE.Scene();
    scene.environment = envRT.texture;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.4, isMobile ? 9.5 : 7.8);

    const built = onBuildScene ? onBuildScene({ scene, camera, renderer, isMobile, reducedMotion }) : {};

    let isVisible = true;
    let isTabHidden = document.hidden;
    let rafId = null;
    const clock = new THREE.Clock();

    const handlePointerMove = (e) => {
      if (!pointerParallax || reducedMotion) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerRef.current.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * -2;
    };

    if (pointerParallax && !isMobile) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    const handleVisibility = () => {
      isTabHidden = document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const renderFrame = () => {
      const elapsed = clock.getElapsedTime();
      const ptr = pointerRef.current;
      ptr.x += (ptr.targetX - ptr.x) * 0.06;
      ptr.y += (ptr.targetY - ptr.y) * 0.06;

      if (tickRef.current) {
        tickRef.current({
          elapsed,
          pointer: ptr,
          scene,
          camera,
          built,
          isMobile,
          reducedMotion,
        });
      }
      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      // Render a crisp static frame for reduced-motion users
      renderFrame();
    } else {
      const loop = () => {
        rafId = requestAnimationFrame(loop);
        if (!isVisible || isTabHidden) return;
        renderFrame();
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointermove', handlePointerMove);

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => {
              m.map?.dispose?.();
              m.emissiveMap?.dispose?.();
              m.roughnessMap?.dispose?.();
              m.bumpMap?.dispose?.();
              m.dispose();
            });
          } else {
            obj.material.map?.dispose?.();
            obj.material.emissiveMap?.dispose?.();
            obj.material.roughnessMap?.dispose?.();
            obj.material.bumpMap?.dispose?.();
            obj.material.dispose();
          }
        }
      });

      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglSupported, onBuildScene, pointerParallax]);

  if (!webglSupported && fallback) {
    return <>{fallback}</>;
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        ...style,
      }}
    />
  );
}
