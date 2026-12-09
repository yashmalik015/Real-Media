import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  applyPartsInteraction,
  collectInteractiveRegistry,
  createStudioEnvMap,
  findInteractivePart,
  isWebGLAvailable,
} from './threeUtils.js';
import { EngineeringAnnotations } from './EngineeringAnnotations.jsx';

function disposeObject3D(root) {
  root.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        Object.values(mat).forEach((val) => {
          if (val && typeof val.dispose === 'function' && val.isTexture) {
            val.dispose();
          }
        });
        mat.dispose();
      });
    }
  });
}

export function ThreeCanvasShell({
  onBuildScene,
  onTick,
  pointerParallax = true,
  interactive = true,
  showHint = true,
  textSide = 'none',
  scrubProgressRef = null,
  cameraPosition = null,
  cameraFov = 38,
  fallback = null,
  className = '',
  style = {},
  ariaLabel = 'Interactive 3D scene',
}) {
  const mountRef = useRef(null);
  const canvasHostRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const scrollProgressRef = useRef(0);
  const visibleRef = useRef(true);
  const annotationsRef = useRef(null);

  const orbitRef = useRef({
    dragging: false,
    pointerId: null,
    downX: 0,
    downY: 0,
    lastX: 0,
    lastY: 0,
    dragDist: 0,
    yaw: 0,
    pitch: 0,
    velYaw: 0,
    velPitch: 0,
    zoom: 1,
    targetZoom: 1,
    resetting: false,
  });
  const rayStateRef = useRef({
    ndcX: 0,
    ndcY: 0,
    pointerInside: false,
    needsRaycast: false,
    hoveredId: null,
    selectedId: null,
  });

  const [webglSupported] = useState(() => isWebGLAvailable());
  const [nearViewport, setNearViewport] = useState(false);
  const [renderFailed, setRenderFailed] = useState(false);
  const [annotationDefs, setAnnotationDefs] = useState([]);
  const [cursorMode, setCursorMode] = useState('default');
  const [stageHovered, setStageHovered] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [selectedMeta, setSelectedMeta] = useState(null);

  const handleZoomStep = useCallback((delta) => {
    const orbit = orbitRef.current;
    orbit.resetting = false;
    orbit.targetZoom = Math.max(0.76, Math.min(1.42, Number((orbit.targetZoom + delta).toFixed(2))));
    setIsDirty(true);
  }, []);

  const handleResetView = useCallback((e) => {
    if (e) e.stopPropagation();
    orbitRef.current.resetting = true;
    orbitRef.current.velYaw = 0;
    orbitRef.current.velPitch = 0;
    orbitRef.current.targetZoom = 1;
    rayStateRef.current.selectedId = null;
    setSelectedMeta(null);
    setIsDirty(false);
  }, []);

  // Dynamically allocate WebGL contexts only within ~550px of viewport to avoid browser limit exhaustion
  useEffect(() => {
    const container = mountRef.current;
    if (!container || !webglSupported) return;

    const nearObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setNearViewport(entry.isIntersecting);
      },
      { rootMargin: '220px 0px', threshold: 0.01 }
    );
    nearObserver.observe(container);

    return () => nearObserver.disconnect();
  }, [webglSupported]);

  useEffect(() => {
    const container = mountRef.current;
    const host = canvasHostRef.current;
    if (!container || !host || !webglSupported || !nearViewport) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 960;

    let renderer;
    let envRT;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      const failTimer = requestAnimationFrame(() => setRenderFailed(true));
      return () => cancelAnimationFrame(failTimer);
    }

    const dprCap = window.innerWidth < 768 ? 1.25 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setClearColor(0x000000, 0);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = interactive ? 'pan-y' : 'auto';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    envRT = createStudioEnvMap(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.92;

    const camera = new THREE.PerspectiveCamera(cameraFov, width / height, 0.1, 140);
    if (cameraPosition) {
      camera.position.set(cameraPosition[0], cameraPosition[1], cameraPosition[2]);
    } else {
      camera.position.set(0, 0.25, isMobile ? 11.4 : 10.6);
    }

    const built = onBuildScene ? onBuildScene({ scene, camera, renderer, isMobile, reducedMotion }) : {};
    const registry = collectInteractiveRegistry(built?.root);
    const builtAnnotations = Array.isArray(built?.annotations) ? built.annotations : [];

    const annRaf = requestAnimationFrame(() => {
      setAnnotationDefs(
        builtAnnotations.map((a) => ({
          id: a.id,
          partId: a.partId,
          label: a.label,
          sublabel: a.sublabel,
          align: a.align,
          elbowX: a.elbowX,
          elbowY: a.elbowY,
          armLength: a.armLength,
          accent: a.accent,
          hideOnMobile: a.hideOnMobile,
        }))
      );
    });

    const raycaster = new THREE.Raycaster();
    const pointerVec = new THREE.Vector2();
    const tmpWorld = new THREE.Vector3();
    const projectedBuffer = builtAnnotations.map((a) => ({
      id: a.id,
      partId: a.partId,
      label: a.label,
      align: a.align,
      elbowX: a.elbowX,
      elbowY: a.elbowY,
      armLength: a.armLength,
      hideOnMobile: a.hideOnMobile,
      x: 0,
      y: 0,
      visible: false,
      active: false,
      alpha: 0.9,
    }));

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 1);
      const h = Math.max(entry.contentRect.height, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        visibleRef.current = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(container);

    const updateScrollProgress = () => {
      const rect = container.getBoundingClientRect();
      const viewH = window.innerHeight || 1;
      const raw = (viewH - rect.top) / (viewH + rect.height);
      scrollProgressRef.current = Math.max(0, Math.min(1, raw));
    };
    updateScrollProgress();

    const handleParallaxMove = (e) => {
      if (!pointerParallax || reducedMotion) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.targetX = nx;
      pointerRef.current.targetY = -ny;
    };

    const updateNdcFromEvent = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      rayStateRef.current.ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      rayStateRef.current.ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      rayStateRef.current.pointerInside = true;
      rayStateRef.current.needsRaycast = true;
    };

    const onPointerDown = (e) => {
      if (!interactive) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const orbit = orbitRef.current;
      orbit.dragging = true;
      orbit.pointerId = e.pointerId;
      orbit.downX = e.clientX;
      orbit.downY = e.clientY;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
      orbit.dragDist = 0;
      orbit.velYaw = 0;
      orbit.velPitch = 0;
      orbit.resetting = false;
      updateNdcFromEvent(e);
      setCursorMode('grabbing');
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture issues on synthetic pointers
      }
    };

    const onPointerMove = (e) => {
      if (!interactive) return;
      updateNdcFromEvent(e);
      const orbit = orbitRef.current;
      if (!orbit.dragging) return;

      const dx = e.clientX - orbit.lastX;
      const dy = e.clientY - orbit.lastY;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
      orbit.dragDist += Math.hypot(dx, dy);

      const sens = isMobile ? 0.0075 : 0.0058;
      const dYaw = dx * sens;
      const dPitch = dy * sens;
      orbit.yaw = Math.max(-Math.PI * 0.95, Math.min(Math.PI * 0.95, orbit.yaw + dYaw));
      orbit.pitch = Math.max(-0.58, Math.min(0.58, orbit.pitch + dPitch));
      orbit.velYaw = dYaw;
      orbit.velPitch = dPitch;

      if (orbit.dragDist > 6) {
        setIsDirty(true);
      }
    };

    const onPointerUp = (e) => {
      if (!interactive) return;
      const orbit = orbitRef.current;
      const wasDragging = orbit.dragging;
      const dist = orbit.dragDist;
      orbit.dragging = false;
      if (orbit.pointerId !== null) {
        try {
          renderer.domElement.releasePointerCapture(orbit.pointerId);
        } catch {
          // Ignore release failure
        }
        orbit.pointerId = null;
      }

      if (wasDragging && dist < 6 && registry.hitMeshes.length > 0) {
        updateNdcFromEvent(e);
        pointerVec.set(rayStateRef.current.ndcX, rayStateRef.current.ndcY);
        raycaster.setFromCamera(pointerVec, camera);
        const hits = raycaster.intersectObjects(registry.hitMeshes, false);
        const hitPart = hits.length > 0 ? findInteractivePart(hits[0].object) : null;
        if (hitPart) {
          const meta = hitPart.userData.awPart;
          const nextId = rayStateRef.current.selectedId === meta.partId ? null : meta.partId;
          rayStateRef.current.selectedId = nextId;
          setSelectedMeta(nextId ? { partId: meta.partId, label: meta.label, spec: meta.spec, accent: meta.accent } : null);
          setIsDirty(Boolean(nextId) || Math.abs(orbit.yaw) > 0.03 || Math.abs(orbit.pitch) > 0.03);
        } else if (rayStateRef.current.selectedId) {
          rayStateRef.current.selectedId = null;
          setSelectedMeta(null);
        }
      }

      setCursorMode(rayStateRef.current.hoveredId ? 'pointer' : 'grab');
    };

    const onPointerLeave = () => {
      rayStateRef.current.pointerInside = false;
      rayStateRef.current.hoveredId = null;
      setStageHovered(false);
      if (!orbitRef.current.dragging) {
        setCursorMode('default');
      }
    };

    const onPointerEnter = () => {
      if (interactive) {
        setStageHovered(true);
        if (!orbitRef.current.dragging) {
          setCursorMode('grab');
        }
      }
    };

    const onDoubleClick = () => {
      if (!interactive) return;
      handleResetView();
    };

    if (pointerParallax) {
      window.addEventListener('pointermove', handleParallaxMove, { passive: true });
    }
    if (interactive) {
      const dom = renderer.domElement;
      dom.addEventListener('pointerenter', onPointerEnter);
      dom.addEventListener('pointerdown', onPointerDown);
      dom.addEventListener('pointermove', onPointerMove);
      dom.addEventListener('pointerup', onPointerUp);
      dom.addEventListener('pointercancel', onPointerUp);
      dom.addEventListener('pointerleave', onPointerLeave);
      dom.addEventListener('dblclick', onDoubleClick);
    }
    window.addEventListener('scroll', updateScrollProgress, { passive: true });

    const startTimeMs = performance.now();
    let lastTimeMs = startTimeMs;
    let rafId = 0;

    const renderFrame = (nowMs, forceRender = false) => {
      if (!forceRender && (document.hidden || !visibleRef.current)) {
        lastTimeMs = nowMs;
        return;
      }

      const dt = Math.min((nowMs - lastTimeMs) / 1000, 0.05);
      lastTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;

      const ptr = pointerRef.current;
      ptr.x += (ptr.targetX - ptr.x) * Math.min(1, dt * 6);
      ptr.y += (ptr.targetY - ptr.y) * Math.min(1, dt * 6);

      const orbit = orbitRef.current;
      orbit.zoom += (orbit.targetZoom - orbit.zoom) * Math.min(1, dt * 8);
      if (orbit.resetting) {
        const kReset = Math.min(1, dt * 7);
        orbit.yaw += (0 - orbit.yaw) * kReset;
        orbit.pitch += (0 - orbit.pitch) * kReset;
        if (
          Math.abs(orbit.yaw) < 0.002 &&
          Math.abs(orbit.pitch) < 0.002 &&
          Math.abs(orbit.zoom - 1) < 0.005
        ) {
          orbit.yaw = 0;
          orbit.pitch = 0;
          orbit.zoom = 1;
          orbit.resetting = false;
        }
      } else if (!orbit.dragging && (Math.abs(orbit.velYaw) > 0.0001 || Math.abs(orbit.velPitch) > 0.0001)) {
        orbit.yaw = Math.max(-Math.PI * 0.95, Math.min(Math.PI * 0.95, orbit.yaw + orbit.velYaw));
        orbit.pitch = Math.max(-0.58, Math.min(0.58, orbit.pitch + orbit.velPitch));
        const damping = Math.pow(0.9, dt * 60);
        orbit.velYaw *= damping;
        orbit.velPitch *= damping;
      }

      const ray = rayStateRef.current;
      if (interactive && !orbit.dragging && ray.pointerInside && ray.needsRaycast && registry.hitMeshes.length > 0) {
        ray.needsRaycast = false;
        pointerVec.set(ray.ndcX, ray.ndcY);
        raycaster.setFromCamera(pointerVec, camera);
        const hits = raycaster.intersectObjects(registry.hitMeshes, false);
        const hitPart = hits.length > 0 ? findInteractivePart(hits[0].object) : null;
        const nextHover = hitPart ? hitPart.userData.awPart.partId : null;
        if (nextHover !== ray.hoveredId) {
          ray.hoveredId = nextHover;
          setCursorMode(nextHover ? 'pointer' : 'grab');
        }
      }

      const activeScroll =
        scrubProgressRef && typeof scrubProgressRef.current === 'number'
          ? scrubProgressRef.current
          : scrollProgressRef.current;

      if (onTick) {
        onTick({
          elapsed,
          dt,
          pointer: ptr,
          scrollProgress: activeScroll,
          scrubProgress: activeScroll,
          interaction: {
            hoveredPartId: ray.hoveredId,
            selectedPartId: ray.selectedId,
            dragYaw: orbit.yaw,
            dragPitch: orbit.pitch,
            isDragging: orbit.dragging,
          },
          camera,
          scene,
          built,
          reducedMotion,
        });
      }

      if (interactive && built?.root) {
        if (Math.abs(orbit.yaw) > 0.0001 || Math.abs(orbit.pitch) > 0.0001) {
          built.root.rotation.y += orbit.yaw;
          built.root.rotation.x += orbit.pitch;
        }
      }

      const targetFov = cameraFov / orbit.zoom;
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }

      if (interactive && registry.parts.length > 0) {
        applyPartsInteraction(registry.parts, {
          hoveredId: ray.hoveredId,
          selectedId: ray.selectedId,
          dt,
        });
      }

      renderer.render(scene, camera);

      if (builtAnnotations.length > 0 && annotationsRef.current) {
        const viewW = container.clientWidth;
        const viewH = container.clientHeight;
        for (let i = 0; i < builtAnnotations.length; i++) {
          const ann = builtAnnotations[i];
          const out = projectedBuffer[i];
          if (!ann.target || !ann.target.visible) {
            out.visible = false;
            continue;
          }
          ann.target.getWorldPosition(tmpWorld);
          tmpWorld.project(camera);
          const behindCam = tmpWorld.z > 1 || tmpWorld.z < -1;
          const sx = (tmpWorld.x * 0.5 + 0.5) * viewW;
          const sy = (-tmpWorld.y * 0.5 + 0.5) * viewH;

          const minShow = ann.showFrom ?? 0;
          const maxShow = ann.showUntil ?? 1;
          const inPhase = activeScroll >= minShow && activeScroll <= maxShow;

          out.x = sx;
          out.y = sy;
          out.visible = !behindCam && inPhase;
          out.active =
            (ray.hoveredId && ray.hoveredId === ann.partId) ||
            (ray.selectedId && ray.selectedId === ann.partId);
          out.alpha = ann.opacityFn ? ann.opacityFn(activeScroll) : out.active ? 1 : 0.88;
        }
        const activeSide = activeScroll >= 0.2 ? textSide : 'none';
        annotationsRef.current.update(projectedBuffer, viewW, viewH, activeSide);
      }
    };

    // Synchronous initial paint so object is immediately rendered on entry
    renderFrame(performance.now(), true);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      renderFrame(performance.now(), false);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(annRaf);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      if (pointerParallax) {
        window.removeEventListener('pointermove', handleParallaxMove);
      }
      if (interactive) {
        const dom = renderer.domElement;
        dom.removeEventListener('pointerenter', onPointerEnter);
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointermove', onPointerMove);
        dom.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('pointercancel', onPointerUp);
        dom.removeEventListener('pointerleave', onPointerLeave);
        dom.removeEventListener('dblclick', onDoubleClick);
      }
      window.removeEventListener('scroll', updateScrollProgress);
      disposeObject3D(scene);
      if (envRT) envRT.dispose();
      renderer.forceContextLoss();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [
    cameraFov,
    cameraPosition,
    handleResetView,
    interactive,
    nearViewport,
    onBuildScene,
    onTick,
    pointerParallax,
    scrubProgressRef,
    textSide,
    webglSupported,
  ]);

  if (!webglSupported || renderFailed) {
    return (
      <div
        className={className}
        aria-label={ariaLabel}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          ...style,
        }}
      >
        {fallback}
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        cursor: interactive ? cursorMode : 'default',
        ...style,
      }}
    >
      {/* Accessibility: keep role="img" scoped strictly to canvas host, leaving HUD buttons accessible */}
      <div
        ref={canvasHostRef}
        role="img"
        aria-label={ariaLabel}
        style={{ position: 'absolute', inset: 0 }}
      />

      <EngineeringAnnotations ref={annotationsRef} items={annotationDefs} textSide={textSide} />

      {interactive && (showHint || isDirty || selectedMeta) && (
        <div
          style={{
            position: 'absolute',
            right: 12,
            bottom: 12,
            zIndex: 6,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            pointerEvents: 'none',
            opacity: stageHovered || isDirty || selectedMeta ? 1 : 0.42,
            transition: 'opacity 200ms ease',
          }}
        >
          {selectedMeta && (
            <div
              style={{
                pointerEvents: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '5px 11px',
                background: 'rgba(10, 10, 13, 0.88)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                borderRadius: '999px',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.66rem',
                letterSpacing: '0.08em',
                color: '#FFFFFF',
                backdropFilter: 'blur(8px)',
              }}
            >
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: selectedMeta.accent || '#FF174F',
                  boxShadow: `0 0 8px ${selectedMeta.accent || '#FF174F'}`,
                }}
              />
              <span>{selectedMeta.label}</span>
              {selectedMeta.spec && (
                <span style={{ color: 'rgba(255,255,255,0.6)' }}>— {selectedMeta.spec}</span>
              )}
            </div>
          )}

          {(stageHovered || isDirty) && (
            <div
              style={{
                pointerEvents: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <button
                type="button"
                aria-label="Zoom out 3D object"
                onClick={(e) => {
                  e.stopPropagation();
                  handleZoomStep(-0.14);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '999px',
                  background: 'rgba(12, 12, 16, 0.84)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  color: '#FFFFFF',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                }}
              >
                −
              </button>
              <button
                type="button"
                aria-label="Zoom in 3D object"
                onClick={(e) => {
                  e.stopPropagation();
                  handleZoomStep(0.14);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '999px',
                  background: 'rgba(12, 12, 16, 0.84)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  color: '#FFFFFF',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                }}
              >
                +
              </button>
            </div>
          )}

          {isDirty ? (
            <button
              type="button"
              onClick={handleResetView}
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                pointerEvents: 'auto',
                padding: '5px 12px',
                borderRadius: '999px',
                background: 'rgba(255, 23, 79, 0.16)',
                border: '1px solid rgba(255, 23, 79, 0.5)',
                color: '#FFFFFF',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.65rem',
                fontWeight: 600,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                backdropFilter: 'blur(8px)',
              }}
            >
              Reset View
            </button>
          ) : (
            showHint && (
              <span
                style={{
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.62rem',
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: 'rgba(255, 255, 255, 0.45)',
                }}
              >
                Drag to rotate · Click part
              </span>
            )
          )}
        </div>
      )}
    </div>
  );
}

export default ThreeCanvasShell;
