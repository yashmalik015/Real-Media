import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { isWebGLAvailable, createStudioEnvMap } from './threeUtils.js';

/**
 * Reusable high-performance WebGL Three.js host:
 * - Auto-pauses when scrolled out of viewport (IntersectionObserver) or tab hidden
 * - Respects prefers-reduced-motion (renders static high-res frame)
 * - Caps DPR for smooth 60fps desktop/mobile performance
 * - Exposes optional scrollProgress (0..1 across host container) to onTick
 */
export function ThreeCanvasShell({
  onBuildScene,
  onTick,
  pointerParallax = true,
  cameraPosition = null,
  cameraFov = 40,
  fallback = null,
  className = '',
  style = {},
  ariaLabel = 'Interactive 3D technology visualization',
}) {
  const containerRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const scrollProgressRef = useRef(0);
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
    renderer.toneMappingExposure = 1.2;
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
    const camera = new THREE.PerspectiveCamera(cameraFov, width / height, 0.1, 100);
    if (Array.isArray(cameraPosition) && cameraPosition.length === 3) {
      camera.position.set(...cameraPosition);
    } else {
      camera.position.set(0, 0.45, isMobile ? 9.8 : 7.8);
    }

    const built = onBuildScene ? onBuildScene({ scene, camera, renderer, isMobile, reducedMotion }) : {};

    let isVisible = true;
    let isTabHidden = document.hidden;
    let rafId = null;
    const clock = new THREE.Clock();

    const updateScrollProgress = () => {
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const total = Math.max(1, rect.height + vh);
      const raw = (vh - rect.top) / total;
      scrollProgressRef.current = Math.min(1, Math.max(0, raw));
    };

    updateScrollProgress();
    window.addEventListener('scroll', updateScrollProgress, { passive: true });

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
      { threshold: 0.02 }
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
          scrollProgress: scrollProgressRef.current,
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
      renderFrame();
    } else {
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (!isVisible || isTabHidden) return;
        renderFrame();
      };
      animate();
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateScrollProgress);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap'].forEach((k) => {
              if (m[k]) m[k].dispose();
            });
            m.dispose();
          });
        }
      });

      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglSupported, onBuildScene, pointerParallax, cameraFov, cameraPosition]);

  if (!webglSupported) {
    return fallback ? (
      <div className={className} style={{ width: '100%', height: '100%', ...style }}>
        {fallback}
      </div>
    ) : null;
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
