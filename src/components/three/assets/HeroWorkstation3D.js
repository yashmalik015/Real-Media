import * as THREE from 'three';
import {
  createMotherboardAssembly,
  createGPUGraphicsCard,
  createMicrochipPackage,
  createRAMModule,
  createGlassLaptop,
  createDataConduit,
} from './MicrochipAssembly3D.js';
import { createCodeScreenTexture } from './textures.js';
import { computeCenterToExplode, tagInteractivePart } from '../threeUtils.js';

/**
 * Hero 3D Workstation — Exploded Hardware & Software Architecture Composition:
 * - Zero generic central sphere! Built completely from recognizable hardware & code units:
 *   1. Central layered Motherboard tilted cleanly for architectural depth
 *   2. Brushed silver 3-fan GPU Graphics Card hovering forward in exploded view
 *   3. CPU Silicon Processor hovering directly above the socket
 *   4. Twin DDR5 RAM modules staggered along upper right
 *   5. Translucent Futuristic Laptop with software runtime interface
 *   6. Floating holographic Code/Architecture window
 *   7. Multi-colored circuit conduits (Electric Blue, Cyan, Purple, Silver, controlled Red)
 */
export function buildHeroWorkstationScene({ scene, isMobile }) {
  const ambient = new THREE.AmbientLight(0xdce6fa, 0.72);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(5, 8, 6);
  scene.add(keyLight);

  const blueFill = new THREE.PointLight(0x3478f6, 7.0, 20, 1.4);
  blueFill.position.set(4.5, 3.0, 4.0);
  scene.add(blueFill);

  const cyanRim = new THREE.PointLight(0x00d5ff, 5.5, 18, 1.4);
  cyanRim.position.set(-3.8, -1.8, 3.2);
  scene.add(cyanRim);

  const redAccent = new THREE.PointLight(0xff174f, 3.0, 14, 1.5);
  redAccent.position.set(-4.8, 2.6, -2.5);
  scene.add(redAccent);

  const rootGroup = new THREE.Group();
  rootGroup.position.set(0, isMobile ? 0.12 : 0.24, 0);
  scene.add(rootGroup);

  const layers = [];

  // 1. Central Motherboard Platform (Back/Core structural plane)
  const motherboard = createMotherboardAssembly({ scale: isMobile ? 0.78 : 0.94 });
  motherboard.position.set(0.15, -0.35, -0.75);
  motherboard.rotation.set(0.46, -0.36, 0.14);
  rootGroup.add(motherboard);
  tagInteractivePart(motherboard, {
    partId: 'hero-mobo',
    label: 'MOTHERBOARD // X670',
    spec: 'VRM + Multi-Layer PCIe Substrate',
    accent: '#FF174F',
    separateOffset: [-0.25, -0.25, -0.55],
  });
  layers.push({
    mesh: motherboard,
    basePos: motherboard.position.clone(),
    baseRot: motherboard.rotation.clone(),
    explodeVec: new THREE.Vector3(-0.35, -0.45, -1.1),
    parallax: 0.35,
    phase: 0.1,
  });

  // 2. Floating Detailed GPU Card (Foreground exploded layer)
  const gpuBuilt = createGPUGraphicsCard({ scale: isMobile ? 0.72 : 0.92, accentColor: 0x00d5ff });
  gpuBuilt.group.position.set(-0.55, -0.68, 1.15);
  gpuBuilt.group.rotation.set(0.24, -0.45, -0.1);
  rootGroup.add(gpuBuilt.group);
  tagInteractivePart(gpuBuilt.group, {
    partId: 'hero-gpu',
    label: 'GPU COMPUTE RIG',
    spec: 'Triple-Axial Thermal Accelerator',
    accent: '#00D5FF',
    separateOffset: [-0.45, 0.42, 0.72],
  });
  layers.push({
    mesh: gpuBuilt.group,
    basePos: gpuBuilt.group.position.clone(),
    baseRot: gpuBuilt.group.rotation.clone(),
    explodeVec: new THREE.Vector3(-0.9, -0.6, 1.65),
    parallax: 1.05,
    phase: 1.2,
  });

  // 3. Exploded CPU Silicon Processor hovering above Motherboard socket
  const cpu = createMicrochipPackage({
    scale: isMobile ? 0.62 : 0.76,
    accentColor: 0x3478f6,
    accentHex: '#3478F6',
    pinsPerSide: 8,
    label: 'AW-CPU // X9',
  });
  cpu.position.set(-0.35, 0.55, 0.58);
  cpu.rotation.set(0.48, -0.25, 0.18);
  rootGroup.add(cpu);
  tagInteractivePart(cpu, {
    partId: 'hero-cpu',
    label: 'CPU // AW-CORE X9',
    spec: 'Multi-Core Silicon Die',
    accent: '#3478F6',
    separateOffset: [0.05, 0.62, 0.48],
  });
  layers.push({
    mesh: cpu,
    basePos: cpu.position.clone(),
    baseRot: cpu.rotation.clone(),
    explodeVec: new THREE.Vector3(0.2, 0.95, 1.45),
    parallax: 0.85,
    phase: 2.1,
  });

  // 4. Twin DDR5 RAM Modules staggered in depth
  const ramA = createRAMModule({ scale: isMobile ? 0.68 : 0.82, accentColor: 0x00d5ff });
  ramA.position.set(1.22, 0.68, 0.25);
  ramA.rotation.set(0.28, -0.42, 0.12);
  rootGroup.add(ramA);
  tagInteractivePart(ramA, {
    partId: 'hero-ram',
    label: 'DDR5 ECC MEMORY',
    spec: 'Dual-Channel High-Speed Bus',
    accent: '#9164FF',
    separateOffset: [0.55, 0.52, 0.35],
  });
  layers.push({
    mesh: ramA,
    basePos: ramA.position.clone(),
    baseRot: ramA.rotation.clone(),
    explodeVec: new THREE.Vector3(1.1, 0.85, 0.8),
    parallax: 0.75,
    phase: 2.8,
  });

  const ramB = createRAMModule({ scale: isMobile ? 0.68 : 0.82, accentColor: 0x9164ff });
  ramB.position.set(1.48, 0.42, -0.1);
  ramB.rotation.set(0.28, -0.42, 0.12);
  rootGroup.add(ramB);
  tagInteractivePart(ramB, {
    partId: 'hero-ram',
    label: 'DDR5 ECC MEMORY',
    spec: 'Dual-Channel High-Speed Bus',
    accent: '#9164FF',
    separateOffset: [0.68, 0.35, 0.25],
  });
  layers.push({
    mesh: ramB,
    basePos: ramB.position.clone(),
    baseRot: ramB.rotation.clone(),
    explodeVec: new THREE.Vector3(1.35, 0.5, 0.4),
    parallax: 0.65,
    phase: 3.3,
  });

  // 5. Translucent Glass Workstation Laptop (Upper Left/Back layer)
  const laptop = createGlassLaptop({ scale: isMobile ? 0.68 : 0.88, variant: 'hero' });
  laptop.group.position.set(1.38, -0.58, -1.15);
  laptop.group.rotation.set(0.2, -0.62, -0.05);
  rootGroup.add(laptop.group);
  tagInteractivePart(laptop.group, {
    partId: 'hero-laptop',
    label: 'DEV WORKSTATION',
    spec: 'Runtime Compiler & Cloud CLI',
    accent: '#45D483',
    separateOffset: [0.62, -0.25, -0.45],
  });
  layers.push({
    mesh: laptop.group,
    basePos: laptop.group.position.clone(),
    baseRot: laptop.group.rotation.clone(),
    explodeVec: new THREE.Vector3(1.25, -0.35, -0.85),
    parallax: 0.5,
    phase: 0.7,
  });

  // 6. Floating Glass Code / UI Panel (Mid-Upper Left)
  const codeTex = createCodeScreenTexture('software');
  const codePanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.08),
    new THREE.MeshBasicMaterial({
      map: codeTex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    })
  );
  codePanel.position.set(-1.35, 1.28, -0.35);
  codePanel.rotation.set(0.14, 0.34, -0.04);
  rootGroup.add(codePanel);
  layers.push({
    mesh: codePanel,
    basePos: codePanel.position.clone(),
    baseRot: codePanel.rotation.clone(),
    explodeVec: new THREE.Vector3(-1.2, 1.05, 0.65),
    parallax: 0.92,
    phase: 4.1,
  });

  // 7. Compact AI Processing Node + Multi-Colored Data Conduits
  const aiChip = createMicrochipPackage({
    scale: isMobile ? 0.42 : 0.5,
    accentColor: 0x9164ff,
    accentHex: '#9164FF',
    pinsPerSide: 5,
    label: 'AI // NPU',
  });
  aiChip.position.set(0.32, 1.55, 0.1);
  aiChip.rotation.set(0.38, 0.22, -0.15);
  rootGroup.add(aiChip);
  tagInteractivePart(aiChip, {
    partId: 'hero-npu',
    label: 'AI TENSOR NPU',
    spec: 'Autonomous Inference Node',
    accent: '#9164FF',
    separateOffset: [0.15, 0.65, 0.35],
  });
  layers.push({
    mesh: aiChip,
    basePos: aiChip.position.clone(),
    baseRot: aiChip.rotation.clone(),
    explodeVec: new THREE.Vector3(0.4, 1.2, 0.9),
    parallax: 0.95,
    phase: 4.8,
  });

  const conduitSpecs = [
    { pts: [[-0.35, 0.55, 0.58], [0, 0.1, -0.1], [0.15, -0.35, -0.75]], color: 0x3478f6 },
    { pts: [[-0.55, -0.68, 1.15], [-0.15, -0.5, 0.25], [0.15, -0.35, -0.75]], color: 0x00d5ff },
    { pts: [[0.32, 1.55, 0.1], [-0.25, 1.15, 0.35], [-0.35, 0.55, 0.58]], color: 0x9164ff },
    { pts: [[1.22, 0.68, 0.25], [0.75, 0.1, -0.25], [0.15, -0.35, -0.75]], color: 0x45d483 },
    { pts: [[1.38, -0.58, -1.15], [0.75, -0.45, -0.9], [0.15, -0.35, -0.75]], color: 0xff174f },
  ];

  const conduits = conduitSpecs.map((spec, idx) => {
    const c = createDataConduit(spec.pts, { color: spec.color, radius: 0.011 });
    rootGroup.add(c.tube);
    rootGroup.add(c.pulse);
    return { ...c, speed: 0.28 + idx * 0.04, offset: idx * 0.2 };
  });

  // 8. Architectural Depth Particle Field (Cool Silver + Blue + Cyan + Violet)
  const particleCount = isMobile ? 50 : 120;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const palette = [
    new THREE.Color(0x94a3b8),
    new THREE.Color(0x3478f6),
    new THREE.Color(0x00d5ff),
    new THREE.Color(0x9164ff),
  ];

  for (let i = 0; i < particleCount; i++) {
    const r = 3.2 + Math.random() * 4.5;
    const theta = Math.random() * Math.PI * 2;
    const phi = (Math.random() - 0.5) * Math.PI * 0.7;
    positions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    positions[i * 3 + 1] = Math.sin(phi) * r * 0.65;
    positions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    const col = palette[i % palette.length];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      size: isMobile ? 0.04 : 0.032,
      vertexColors: true,
      transparent: true,
      opacity: 0.68,
    })
  );
  rootGroup.add(particles);

  const annotations = [
    {
      id: 'h-gpu',
      partId: 'hero-gpu',
      label: 'GPU',
      sublabel: 'TRIPLE-AXIAL ACCELERATOR',
      target: gpuBuilt.group,
      align: 'left',
      elbowX: -40,
      elbowY: 36,
      armLength: 60,
      accent: '#00D5FF',
    },
    {
      id: 'h-cpu',
      partId: 'hero-cpu',
      label: 'CPU',
      sublabel: 'AW-CORE X9 PROCESSOR',
      target: cpu,
      align: 'right',
      elbowX: 38,
      elbowY: -62,
      armLength: 44,
      accent: '#3478F6',
      hideOnMobile: true,
    },
    {
      id: 'h-ram',
      partId: 'hero-ram',
      label: 'RAM',
      sublabel: 'DUAL-CHANNEL DDR5 ECC',
      target: ramA,
      align: 'right',
      elbowX: 38,
      elbowY: -40,
      armLength: 48,
      accent: '#9164FF',
    },
    {
      id: 'h-mobo',
      partId: 'hero-mobo',
      label: 'MOTHERBOARD',
      sublabel: 'PCIe GEN5 ARCHITECTURE',
      target: motherboard,
      align: 'right',
      elbowX: 48,
      elbowY: 28,
      armLength: 62,
      accent: '#FF174F',
      hideOnMobile: true,
    },
    {
      id: 'h-laptop',
      partId: 'hero-laptop',
      label: 'WORKSTATION',
      sublabel: 'CLOUD COMPILER IDE',
      target: laptop.group,
      align: 'right',
      elbowX: 44,
      elbowY: 42,
      armLength: 60,
      accent: '#45D483',
      hideOnMobile: true,
    },
  ];

  return {
    root: rootGroup,
    rootGroup,
    layers,
    gpuFans: gpuBuilt.fans,
    conduits,
    particles,
    annotations,
    isMobile,
  };
}

export function tickHeroWorkstationScene({
  elapsed,
  pointer,
  scrollProgress = 0,
  camera,
  built,
  reducedMotion,
}) {
  if (!built?.rootGroup) return;

  const choreo = computeCenterToExplode(scrollProgress, {
    isMobile: built.isMobile,
    shiftDir: 1,
    shiftAmount: 1.72,
    restScale: 1.08,
    explodedScale: 0.9,
    mobileScale: 0.86,
    baseZ: 8.8,
    explodedZ: 10.6,
    mobileZ: 10.8,
  });

  const explode = choreo.explodeOut;
  built.rootGroup.position.set(choreo.rootX, built.isMobile ? 0.12 : 0.24 - choreo.shiftT * 0.22, 0);
  built.rootGroup.scale.setScalar(choreo.scale);
  built.rootGroup.rotation.set(0, -0.14 + choreo.shiftT * 0.24, 0);

  if (!reducedMotion && !built.isMobile) {
    camera.position.x += (pointer.x * 0.45 - camera.position.x) * 0.05;
    camera.position.y += (0.38 + pointer.y * 0.32 - camera.position.y) * 0.05;
    camera.position.z += (choreo.camZ - camera.position.z) * 0.07;
  } else {
    camera.position.set(0, 0.3, choreo.camZ);
  }
  camera.lookAt(0, 0.05, 0);

  if (reducedMotion) return;

  // Spin 3 GPU cooling fans continuously
  built.gpuFans.forEach((fan, idx) => {
    fan.rotation.y = elapsed * (7.5 + idx * 0.6);
  });

  // Independent depth float + pointer parallax + scroll Z-explosion via awPart.basePos when tagged
  built.layers.forEach((layer) => {
    const t = elapsed + layer.phase;
    const pxOffset = built.isMobile ? 0 : pointer.x * 0.22 * layer.parallax;
    const pyOffset = built.isMobile ? 0 : pointer.y * 0.16 * layer.parallax;

    const nx = layer.basePos.x + pxOffset + layer.explodeVec.x * explode;
    const ny =
      layer.basePos.y + Math.sin(t * 0.85) * 0.09 + pyOffset + layer.explodeVec.y * explode;
    const nz = layer.basePos.z + layer.explodeVec.z * explode;

    if (layer.mesh.userData?.awPart) {
      layer.mesh.userData.awPart.basePos.set(nx, ny, nz);
    } else {
      layer.mesh.position.set(nx, ny, nz);
    }

    layer.mesh.rotation.x = layer.baseRot.x + Math.sin(t * 0.5) * 0.04;
    layer.mesh.rotation.y = layer.baseRot.y + Math.cos(t * 0.42) * 0.06 + explode * 0.24;
  });

  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });

  built.particles.rotation.y = elapsed * 0.025;
}
