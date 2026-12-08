import * as THREE from 'three';
import { createDataConduit, createMicrochipPackage } from './MicrochipAssembly3D.js';
import { createSiliconDieTextures } from './textures.js';
import { createNeuralWaveFloor } from './shaders.js';

/**
 * AI & Automation Neural Environment (Section 03):
 * - Custom GLSL Wave Floor Shader (#9164FF + #00D5FF)
 * - Stacked TPU/NPU Neural Processing Wafers
 * - Orbiting Synaptic Lattice & 5 Domain-Colored Automation Trigger Nodes
 */
export function buildAINeuralCoreScene({ scene, isMobile, alignLeft = true }) {
  scene.add(new THREE.AmbientLight(0xd8e2f8, 0.72));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(4, 6, 5);
  scene.add(keyLight);

  const purpleLight = new THREE.PointLight(0x9164ff, 7.0, 18, 1.4);
  purpleLight.position.set(-3.5, 2.0, 2.5);
  scene.add(purpleLight);

  const cyanLight = new THREE.PointLight(0x00d5ff, 5.5, 16, 1.4);
  cyanLight.position.set(3.2, -1.5, 3.0);
  scene.add(cyanLight);

  const waveFloor = createNeuralWaveFloor('#9164FF', '#00D5FF');
  scene.add(waveFloor.mesh);

  const root = new THREE.Group();
  root.position.set(isMobile ? 0 : alignLeft ? -1.45 : 0, isMobile ? 0.1 : -0.05, 0);
  scene.add(root);

  // 1. Central TPU / NPU Neural Compute Blade Matrix
  const matrixGroup = new THREE.Group();
  root.add(matrixGroup);

  const waferTex = createSiliconDieTextures('#9164FF', 'AW-NPU // TENSOR');
  const waferMat = new THREE.MeshPhysicalMaterial({
    map: waferTex.map,
    emissiveMap: waferTex.emissiveMap,
    emissive: new THREE.Color(0x9164ff),
    emissiveIntensity: 0.78,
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
  [-0.56, 0, 0.56].forEach((y, idx) => {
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

  [-0.64, 0.64].forEach((x) => {
    [-0.64, 0.64].forEach((z) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.44, 12), frameMat);
      col.position.set(x, 0, z);
      matrixGroup.add(col);
    });
  });

  // 2. 5 Workflow Stage Automation Nodes (Cyan / Purple / Blue / Green / Orange)
  const stageColors = [0x00d5ff, 0x9164ff, 0x3478f6, 0x45d483, 0xff963d];
  const stageHexes = ['#00D5FF', '#9164FF', '#3478F6', '#45D483', '#FF963D'];
  const stageLabels = ['INPUT // MSG', 'AI // AGENT', 'DECIDE // LLM', 'AUTO // CRM', 'EXEC // READY'];

  const nodes = [];
  const conduits = [];
  const radius = isMobile ? 2.3 : 2.65;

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
    conduits.push({ ...conduit, speed: 0.4, offset: i * 0.2 });
  }

  return { root, matrixGroup, wafers, nodes, conduits, waveFloor, isMobile, alignLeft };
}

export function tickAINeuralCoreScene({
  elapsed,
  pointer,
  camera,
  built,
  reducedMotion,
  activeStage = 0,
}) {
  if (!built?.root) return;

  camera.position.set(pointer.x * 0.4, 0.28 + pointer.y * 0.28, built.isMobile ? 9.0 : 8.0);
  camera.lookAt(built.isMobile ? 0 : built.alignLeft ? -0.55 : 0, 0, 0);

  if (!reducedMotion) {
    built.waveFloor.uniforms.uTime.value = elapsed;
    built.matrixGroup.rotation.y = elapsed * 0.24;
    built.matrixGroup.rotation.x = Math.sin(elapsed * 0.35) * 0.12 + 0.22;
    built.wafers.forEach((w, idx) => {
      w.position.y = (idx - 1) * 0.56 + Math.sin(elapsed * 1.1 + idx) * 0.06;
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
      tubeMat.opacity = isSelected ? 0.9 : 0.28;
    }
    if (!reducedMotion && built.conduits[idx]) {
      const c = built.conduits[idx];
      const u = (elapsed * (isSelected ? 0.68 : 0.3) + c.offset) % 1;
      c.pulse.position.copy(c.curve.getPointAt(u));
      c.pulse.scale.setScalar(isSelected ? 1.55 : 0.85);
    }
  });
}
