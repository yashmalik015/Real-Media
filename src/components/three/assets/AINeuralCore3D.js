import * as THREE from 'three';
import { createDataConduit, createMicrochipPackage } from './MicrochipAssembly3D.js';
import { createSiliconDieTextures } from './textures.js';

/**
 * AI & Automation 3D Scene (Purple #9164FF, Cyan #00D5FF, Blue #3478F6, Green #45D483):
 * - No central glowing sphere! Instead renders a precision 3-tier TPU/NPU Tensor Matrix Blade
 * - Multi-layer Neural Network Synaptic Nodes & Beams
 * - 5 Orbiting Workflow Stage Micro-Modules illuminated dynamically per activeStage
 */
export function buildAINeuralCoreScene({ scene, isMobile }) {
  scene.add(new THREE.AmbientLight(0xd8e2f8, 0.68));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(4, 6, 5);
  scene.add(keyLight);

  const purpleLight = new THREE.PointLight(0x9164ff, 6.5, 16, 1.4);
  purpleLight.position.set(-3.5, 2.0, 2.5);
  scene.add(purpleLight);

  const cyanLight = new THREE.PointLight(0x00d5ff, 5.0, 15, 1.4);
  cyanLight.position.set(3.2, -1.8, 2.8);
  scene.add(cyanLight);

  const root = new THREE.Group();
  scene.add(root);

  // 1. Stacked TPU / NPU Neural Compute Wafers (Square beveled compute blades)
  const matrixGroup = new THREE.Group();
  root.add(matrixGroup);

  const waferTex = createSiliconDieTextures('#9164FF', 'AW-NPU // TENSOR');
  const waferMat = new THREE.MeshPhysicalMaterial({
    map: waferTex.map,
    emissiveMap: waferTex.emissiveMap,
    emissive: new THREE.Color(0x9164ff),
    emissiveIntensity: 0.72,
    metalness: 0.85,
    roughness: 0.22,
    clearcoat: 0.75,
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xc2cbd9,
    metalness: 0.92,
    roughness: 0.22,
  });

  const wafers = [];
  [-0.55, 0, 0.55].forEach((y, idx) => {
    const blade = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.55 - idx * 0.08, 0.08, 1.55 - idx * 0.08), waferMat);
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(1.62 - idx * 0.08, 0.03, 1.62 - idx * 0.08),
      frameMat
    );
    rim.position.y = -0.02;
    blade.add(plate, rim);
    blade.position.y = y;
    blade.rotation.y = idx * 0.35;
    matrixGroup.add(blade);
    wafers.push(blade);
  });

  // 4 Vertical Interconnect Heat Columns anchoring the tensor wafers
  [-0.64, 0.64].forEach((x) => {
    [-0.64, 0.64].forEach((z) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.42, 12), frameMat);
      col.position.set(x, 0, z);
      matrixGroup.add(col);
    });
  });

  // 2. 5 Workflow Stage Satellite Processors (Cyan / Blue / Purple / Green / Orange)
  const stageColors = [0x00d5ff, 0x9164ff, 0x3478f6, 0x45d483, 0xff963d];
  const stageHexes = ['#00D5FF', '#9164FF', '#3478F6', '#45D483', '#FF963D'];
  const stageLabels = ['IN // MSG', 'AI // PARSE', 'DECIDE', 'AUTO // CRM', 'DISPATCH'];

  const nodes = [];
  const conduits = [];
  const radius = isMobile ? 2.35 : 2.65;

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const nx = Math.cos(angle) * radius;
    const ny = Math.sin(angle) * radius * 0.62;
    const nz = Math.sin(angle * 2) * 0.55;

    const chip = createMicrochipPackage({
      scale: 0.44,
      accentColor: stageColors[i],
      accentHex: stageHexes[i],
      pinsPerSide: 5,
      label: stageLabels[i],
    });
    chip.position.set(nx, ny, nz);
    chip.lookAt(0, 0, 0);
    root.add(chip);
    nodes.push({ mesh: chip, basePos: new THREE.Vector3(nx, ny, nz), index: i });

    const mid = [nx * 0.5, ny * 0.5 + 0.25, nz * 0.5 + 0.35];
    const conduit = createDataConduit([[0, 0, 0], mid, [nx, ny, nz]], {
      color: stageColors[i],
      radius: 0.013,
    });
    root.add(conduit.tube, conduit.pulse);
    conduits.push({ ...conduit, speed: 0.38, offset: i * 0.2 });
  }

  return { root, matrixGroup, wafers, nodes, conduits, isMobile };
}

export function tickAINeuralCoreScene({ elapsed, pointer, camera, built, reducedMotion, activeStage = 0 }) {
  if (!built?.root) return;

  camera.position.set(pointer.x * 0.35, 0.25 + pointer.y * 0.28, built.isMobile ? 8.3 : 6.9);
  camera.lookAt(0, 0, 0);

  if (!reducedMotion) {
    built.matrixGroup.rotation.y = elapsed * 0.24;
    built.matrixGroup.rotation.x = Math.sin(elapsed * 0.35) * 0.12 + 0.22;
    built.wafers.forEach((w, idx) => {
      w.position.y = (idx - 1) * 0.55 + Math.sin(elapsed * 1.1 + idx) * 0.06;
    });
  }

  built.nodes.forEach((n, idx) => {
    const isSelected = idx === activeStage;
    const targetScale = isSelected ? 1.24 : 0.94;
    n.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    if (!reducedMotion) {
      n.mesh.position.y = n.basePos.y + Math.sin(elapsed * 1.1 + idx) * 0.08;
    }
    const tubeMat = built.conduits[idx]?.tube?.material;
    if (tubeMat) {
      tubeMat.opacity = isSelected ? 0.88 : 0.26;
    }
    if (!reducedMotion && built.conduits[idx]) {
      const c = built.conduits[idx];
      const u = (elapsed * (isSelected ? 0.65 : 0.28) + c.offset) % 1;
      c.pulse.position.copy(c.curve.getPointAt(u));
      c.pulse.scale.setScalar(isSelected ? 1.55 : 0.8);
    }
  });
}
