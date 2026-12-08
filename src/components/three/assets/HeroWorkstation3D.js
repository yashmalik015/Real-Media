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
  rootGroup.position.set(isMobile ? 0 : 1.75, isMobile ? 0.15 : -0.1, 0);
  scene.add(rootGroup);

  const layers = [];

  // 1. Central Motherboard Platform (Back/Core structural plane)
  const motherboard = createMotherboardAssembly({ scale: isMobile ? 0.78 : 0.94 });
  motherboard.position.set(0.15, -0.35, -0.75);
  motherboard.rotation.set(0.46, -0.36, 0.14);
  rootGroup.add(motherboard);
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

  return {
    rootGroup,
    layers,
    gpuFans: gpuBuilt.fans,
    conduits,
    particles,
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

  // Scroll pushes camera closer while separating exploded hardware layers subtly
  const scrollShift = Math.max(0, Math.min(1, (scrollProgress - 0.35) * 1.4));

  if (!reducedMotion && !built.isMobile) {
    camera.position.x += (pointer.x * 0.65 - camera.position.x) * 0.05;
    camera.position.y += (0.45 + pointer.y * 0.45 - camera.position.y) * 0.05;
    camera.position.z += (8.2 - scrollShift * 1.45 - camera.position.z) * 0.06;
  }
  camera.lookAt(built.isMobile ? 0 : 0.8, 0.08, 0);

  if (reducedMotion) return;

  // Spin 3 GPU cooling fans continuously
  built.gpuFans.forEach((fan, idx) => {
    fan.rotation.y = elapsed * (7.5 + idx * 0.6);
  });

  // Independent depth float + pointer parallax + scroll Z-explosion per hardware unit
  built.layers.forEach((layer) => {
    const t = elapsed + layer.phase;
    const pxOffset = built.isMobile ? 0 : pointer.x * 0.22 * layer.parallax;
    const pyOffset = built.isMobile ? 0 : pointer.y * 0.16 * layer.parallax;

    layer.mesh.position.x =
      layer.basePos.x + pxOffset + layer.explodeVec.x * scrollShift;
    layer.mesh.position.y =
      layer.basePos.y + Math.sin(t * 0.85) * 0.09 + pyOffset + layer.explodeVec.y * scrollShift;
    layer.mesh.position.z =
      layer.basePos.z + layer.explodeVec.z * scrollShift;

    layer.mesh.rotation.x = layer.baseRot.x + Math.sin(t * 0.5) * 0.04;
    layer.mesh.rotation.y = layer.baseRot.y + Math.cos(t * 0.42) * 0.06 + scrollShift * 0.22;
  });

  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });

  built.particles.rotation.y = elapsed * 0.025;
}
