import * as THREE from 'three';

export function isWebGLAvailable() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Generates a balanced studio environment map (silver overhead key, electric blue fill,
 * subtle cyan/violet rim) so metals, brushed aluminum, silicon, and lenses show crisp
 * specular highlights without washing everything in a single hue.
 */
export function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x07090e);

  const overheadSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 8),
    new THREE.MeshBasicMaterial({ color: 0xf0f4ff, side: THREE.DoubleSide })
  );
  overheadSoftbox.position.set(4, 8, 5);
  overheadSoftbox.lookAt(0, 0, 0);
  envScene.add(overheadSoftbox);

  const cyanRim = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 5),
    new THREE.MeshBasicMaterial({ color: 0x38b6ff, side: THREE.DoubleSide })
  );
  cyanRim.position.set(-7, 2.5, -5);
  cyanRim.lookAt(0, 0, 0);
  envScene.add(cyanRim);

  const violetRim = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 5),
    new THREE.MeshBasicMaterial({ color: 0x8f66ff, side: THREE.DoubleSide })
  );
  violetRim.position.set(6, -3, -6);
  violetRim.lookAt(0, 0, 0);
  envScene.add(violetRim);

  const groundFill = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 10),
    new THREE.MeshBasicMaterial({ color: 0x1d2332, side: THREE.DoubleSide })
  );
  groundFill.position.set(0, -7, 3);
  groundFill.lookAt(0, 0, 0);
  envScene.add(groundFill);

  const envRT = pmrem.fromScene(envScene, 0.04);
  overheadSoftbox.geometry.dispose();
  overheadSoftbox.material.dispose();
  cyanRim.geometry.dispose();
  cyanRim.material.dispose();
  violetRim.geometry.dispose();
  violetRim.material.dispose();
  groundFill.geometry.dispose();
  groundFill.material.dispose();
  pmrem.dispose();

  return envRT;
}

/**
 * Tags a 3D mesh or group so ThreeCanvasShell's Raycaster can highlight,
 * select, and animate its physical separation.
 */
export function tagInteractivePart(object3D, meta) {
  if (!object3D) return object3D;
  const offset = meta.separateOffset || [0, 0.35, 0.45];
  object3D.userData.awPart = {
    partId: meta.partId,
    label: meta.label || meta.partId,
    spec: meta.spec || '',
    accent: meta.accent || '#00D5FF',
    separateOffset: new THREE.Vector3(offset[0], offset[1], offset[2]),
    basePos: object3D.position.clone(),
    baseScale: object3D.scale.clone(),
    inspectProgress: 0,
    hoverProgress: 0,
  };
  return object3D;
}

/**
 * Walks up the Three.js parent chain to locate the tagged interactive component.
 */
export function findInteractivePart(obj) {
  let curr = obj;
  while (curr) {
    if (curr.userData && curr.userData.awPart) {
      return curr;
    }
    curr = curr.parent;
  }
  return null;
}

/**
 * Collects all tagged interactive groups and their descendant raycastable meshes.
 */
export function collectInteractiveRegistry(root) {
  const parts = [];
  const hitMeshes = [];
  if (!root) return { parts, hitMeshes };

  root.traverse((node) => {
    if (node.userData?.awPart) {
      parts.push(node);
      node.traverse((child) => {
        if (child.isMesh && child.visible) {
          hitMeshes.push(child);
        }
      });
    }
  });
  return { parts, hitMeshes };
}

/**
 * Updates per-component hover scale, click-to-inspect physical separation, and
 * subtle emissive emphasis uniformly across interactive scenes.
 */
export function applyPartsInteraction(parts, { hoveredId, selectedId, dt = 0.016, separateScale = 1 }) {
  if (!parts || parts.length === 0) return;
  const k = Math.min(1, dt * 8.5);
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const meta = part.userData.awPart;
    if (!meta) continue;

    const isSelected = selectedId === meta.partId;
    const isHovered = hoveredId === meta.partId;

    const targetInspect = isSelected ? 1 : isHovered ? 0.22 : 0;
    const targetHover = isHovered || isSelected ? 1 : 0;

    meta.inspectProgress += (targetInspect - meta.inspectProgress) * k;
    meta.hoverProgress += (targetHover - meta.hoverProgress) * k;

    const s = meta.inspectProgress * separateScale;
    part.position.set(
      meta.basePos.x + meta.separateOffset.x * s,
      meta.basePos.y + meta.separateOffset.y * s,
      meta.basePos.z + meta.separateOffset.z * s
    );

    const scaleBoost = 1 + meta.hoverProgress * 0.032;
    part.scale.set(
      meta.baseScale.x * scaleBoost,
      meta.baseScale.y * scaleBoost,
      meta.baseScale.z * scaleBoost
    );
  }
}

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function smoothRange(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Shared center-hero -> scroll-explode -> shift-for-copy -> reassemble choreography
 * used across all homepage & internal page 3D showcase scenes.
 */
export function computeCenterToExplode(
  scrollProgress = 0,
  {
    isMobile = false,
    shiftDir = 1, // +1 shifts right (copy on left), -1 shifts left (copy on right), 0 stays centered
    shiftAmount = 1.72,
    restScale = 1.12,
    explodedScale = 0.92,
    mobileScale = 0.86,
    baseZ = 8.4,
    explodedZ = 10.2,
    mobileZ = 10.6,
  } = {}
) {
  const p = clamp01(scrollProgress);

  const explodeOut = smoothRange(0.14, 0.54, p);
  const reassemble = 1 - smoothRange(0.76, 0.94, p);
  const explode = explodeOut * reassemble;
  const shiftT = smoothRange(0.18, 0.46, p);

  const rootX = isMobile ? 0 : shiftDir * shiftAmount * shiftT;
  const scale = isMobile
    ? mobileScale - explode * 0.08
    : restScale + (explodedScale - restScale) * shiftT;
  const camZ = isMobile ? mobileZ + explode * 0.8 : baseZ + (explodedZ - baseZ) * shiftT;

  return { p, explode, explodeOut, reassemble, shiftT, rootX, scale, camZ };
}
