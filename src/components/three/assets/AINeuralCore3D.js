import * as THREE from 'three';
import { createDataConduit, createMicrochipPackage } from './MicrochipAssembly3D.js';

/**
 * Builds the AI Engineering Section 3D Neural Core:
 * - Multi-shell geometric AI processor core
 * - 5 orbiting workflow stage satellite nodes
 * - Animated crimson data waveguide streams
 */
export function buildAINeuralCoreScene({ scene, isMobile }) {
  const ambient = new THREE.AmbientLight(0xd0d8e8, 0.6);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
  keyLight.position.set(4, 6, 5);
  scene.add(keyLight);

  const redRim = new THREE.PointLight(0xff174f, 6.0, 15, 1.5);
  redRim.position.set(-3.5, 1.5, 2.5);
  scene.add(redRim);

  const root = new THREE.Group();
  scene.add(root);

  // Central AI Octahedral Neural Core
  const coreGeo = new THREE.OctahedronGeometry(0.95, 1);
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x13151d,
    emissive: 0xff174f,
    emissiveIntensity: 0.45,
    metalness: 0.88,
    roughness: 0.2,
    clearcoat: 0.9,
    flatShading: true,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  root.add(core);

  const latticeGeo = new THREE.IcosahedronGeometry(1.22, 1);
  const latticeMat = new THREE.MeshBasicMaterial({
    color: 0xff174f,
    wireframe: true,
    transparent: true,
    opacity: 0.28,
  });
  const lattice = new THREE.Mesh(latticeGeo, latticeMat);
  root.add(lattice);

  // Equatorial precision ring
  const ringGeo = new THREE.TorusGeometry(1.85, 0.025, 12, 84);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x303442,
    metalness: 0.9,
    roughness: 0.25,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2.6;
  root.add(ring);

  // 5 Satellite Nodes matching the 5 AI workflow stages
  const nodes = [];
  const conduits = [];
  const radius = isMobile ? 2.45 : 2.75;

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const nx = Math.cos(angle) * radius;
    const ny = Math.sin(angle) * radius * 0.62;
    const nz = Math.sin(angle * 2) * 0.55;

    const chip = createMicrochipPackage({ scale: 0.42, pinsPerSide: 4 });
    chip.position.set(nx, ny, nz);
    chip.lookAt(0, 0, 0);
    root.add(chip);
    nodes.push({ mesh: chip, basePos: new THREE.Vector3(nx, ny, nz), index: i });

    const mid = [nx * 0.5, ny * 0.5 + 0.25, nz * 0.5 + 0.35];
    const conduit = createDataConduit([[0, 0, 0], mid, [nx, ny, nz]], {
      color: 0xff174f,
      radius: 0.012,
    });
    root.add(conduit.tube);
    root.add(conduit.pulse);
    conduits.push({ ...conduit, speed: 0.38, offset: i * 0.2 });
  }

  return { root, core, lattice, ring, nodes, conduits, isMobile };
}

export function tickAINeuralCoreScene({ elapsed, pointer, camera, built, reducedMotion, activeStage = 0 }) {
  if (!built?.root) return;

  camera.position.set(pointer.x * 0.35, 0.2 + pointer.y * 0.28, built.isMobile ? 8.2 : 6.8);
  camera.lookAt(0, 0, 0);

  if (!reducedMotion) {
    built.core.rotation.y = elapsed * 0.32;
    built.lattice.rotation.y = -elapsed * 0.2;
    built.lattice.rotation.x = Math.sin(elapsed * 0.25) * 0.15;
    built.ring.rotation.z = elapsed * 0.22;
  }

  built.nodes.forEach((n, idx) => {
    const isSelected = idx === activeStage;
    const targetScale = isSelected ? 1.24 : 0.95;
    n.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    if (!reducedMotion) {
      n.mesh.position.y = n.basePos.y + Math.sin(elapsed * 1.1 + idx) * 0.08;
    }
    const tubeMat = built.conduits[idx]?.tube?.material;
    if (tubeMat) {
      tubeMat.opacity = isSelected ? 0.85 : 0.22;
    }
    if (!reducedMotion && built.conduits[idx]) {
      const c = built.conduits[idx];
      const u = (elapsed * (isSelected ? 0.65 : 0.28) + c.offset) % 1;
      c.pulse.position.copy(c.curve.getPointAt(u));
      c.pulse.scale.setScalar(isSelected ? 1.5 : 0.8);
    }
  });
}
