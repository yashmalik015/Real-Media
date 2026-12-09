import * as THREE from 'three';
import { createDataConduit, createMicrochipPackage } from './MicrochipAssembly3D.js';
import { createSiliconDieTextures } from './textures.js';
import { createNeuralWaveFloor } from './shaders.js';
import { computeCenterToExplode, tagInteractivePart } from '../threeUtils.js';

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
  root.position.set(0, -0.05, 0);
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
    tagInteractivePart(chip, {
      partId: `ai-node-${i}`,
      label: stageLabels[i] || `NODE 0${i + 1}`,
      spec: 'Autonomous Pipeline Trigger',
      accent: stageHexes[i],
      separateOffset: [nx * 0.25, ny * 0.25 + 0.25, 0.72],
    });
    nodes.push({ mesh: chip, basePos: new THREE.Vector3(nx, ny, nz), index: i });

    const mid = [nx * 0.5, ny * 0.5 + 0.25, nz * 0.5 + 0.35];
    const conduit = createDataConduit([[0, 0, 0], mid, [nx, ny, nz]], {
      color: stageColors[i],
      radius: 0.013,
    });
    root.add(conduit.tube, conduit.pulse);
    conduits.push({ ...conduit, speed: 0.4, offset: i * 0.2 });
  }

  tagInteractivePart(matrixGroup, {
    partId: 'ai-npu-matrix',
    label: 'TENSOR NPU CORE',
    spec: '3-Wafer Neural Inference Matrix',
    accent: '#9164FF',
    separateOffset: [0, 0.35, 0.65],
  });

  const annotations = [
    {
      id: 'ai-ann-core',
      partId: 'ai-npu-matrix',
      label: 'NEURAL TENSOR CORE',
      sublabel: 'STACKED TPU WAFER MATRIX',
      target: matrixGroup,
      align: 'left',
      elbowX: -48,
      elbowY: -44,
      armLength: 62,
      accent: '#9164FF',
    },
    {
      id: 'ai-ann-decision',
      partId: 'ai-node-2',
      label: 'DECISION ROUTER',
      sublabel: 'LIVE POLICY + CRM TRIGGER',
      target: nodes[2].mesh,
      align: 'right',
      elbowX: 44,
      elbowY: -32,
      armLength: 56,
      accent: '#00D5FF',
    },
    {
      id: 'ai-ann-action',
      partId: 'ai-node-3',
      label: 'WORKFLOW EXECUTION',
      sublabel: 'AUTOMATED TELEMETRY DISPATCH',
      target: nodes[3].mesh,
      align: 'left',
      elbowX: -44,
      elbowY: 36,
      armLength: 58,
      accent: '#45D483',
      hideOnMobile: true,
    },
  ];

  return { root, matrixGroup, wafers, nodes, conduits, waveFloor, annotations, isMobile, alignLeft };
}

export function tickAINeuralCoreScene({
  elapsed,
  pointer,
  scrollProgress = 0,
  camera,
  built,
  reducedMotion,
  activeStage = 0,
}) {
  if (!built?.root) return;

  const choreo = computeCenterToExplode(scrollProgress, {
    isMobile: built.isMobile,
    shiftDir: built.alignLeft ? -1 : 0,
    shiftAmount: 1.72,
    restScale: 1.12,
    explodedScale: 0.92,
    mobileScale: 0.86,
    baseZ: 8.4,
    explodedZ: 10.2,
    mobileZ: 10.8,
  });

  const ex = choreo.explode;
  built.root.position.set(choreo.rootX, -0.05, 0);
  built.root.scale.setScalar(choreo.scale);
  built.root.rotation.set(0, -0.2 + choreo.shiftT * 0.38, 0);

  camera.position.set(pointer.x * 0.38, 0.26 + pointer.y * 0.26, choreo.camZ);
  camera.lookAt(0, 0, 0);

  if (!reducedMotion) {
    built.waveFloor.uniforms.uTime.value = elapsed;
    built.matrixGroup.rotation.y = elapsed * 0.24 + ex * 0.8;
    built.matrixGroup.rotation.x = Math.sin(elapsed * 0.35) * 0.12 + 0.22 - ex * 0.08;
    built.wafers.forEach((w, idx) => {
      // Dramatic vertical NPU wafer explosion on scroll!
      w.position.y = (idx - 1) * (0.48 + ex * 0.65) + Math.sin(elapsed * 1.1 + idx) * 0.06;
    });
  }

  built.nodes.forEach((n, idx) => {
    const isSelected = idx === activeStage;
    const scaleMult = isSelected ? 1.24 : 0.94;
    n.mesh.userData.awPart.baseScale.setScalar(scaleMult * 0.44);
    if (!reducedMotion) {
      const radialBoost = 1 + ex * 0.38;
      n.mesh.userData.awPart.basePos.set(
        n.basePos.x * radialBoost,
        n.basePos.y * radialBoost + Math.sin(elapsed * 1.1 + idx) * 0.08,
        n.basePos.z * radialBoost + ex * 0.45
      );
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
