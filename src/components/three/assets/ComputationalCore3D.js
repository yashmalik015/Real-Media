import * as THREE from 'three';
import {
  createMicrochipPackage,
  createProcessorBoard,
  createDataConduit,
} from './MicrochipAssembly3D.js';
import { createSiliconDieTextures } from './textures.js';

/**
 * Builds the Flagship Hero 3D Computational Environment:
 * - Central multi-layered computational core with etched silicon plates & gimbal rings
 * - 4 orbiting 3D microchips & 2 processor heatsink boards
 * - Curved crimson light trails / data conduits with traveling signal pulses
 * - Lightweight digital particle field
 */
export function buildComputationalCoreScene({ scene, isMobile }) {
  // Studio 3-point lighting
  const ambient = new THREE.AmbientLight(0xd8e0ef, 0.55);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(5, 7, 6);
  scene.add(keyLight);

  const redRim = new THREE.PointLight(0xff174f, 6.5, 18, 1.5);
  redRim.position.set(-4.2, -1.6, 3.2);
  scene.add(redRim);

  const coolRim = new THREE.PointLight(0x8aa4d6, 3.2, 16, 1.5);
  coolRim.position.set(4.5, 3.2, -3.5);
  scene.add(coolRim);

  // Root assembly shifted slightly right on desktop so left hero typography breathes
  const rootGroup = new THREE.Group();
  rootGroup.position.set(isMobile ? 0 : 1.55, isMobile ? 0.35 : -0.1, 0);
  scene.add(rootGroup);

  // ── 1. Central Computational Core ──
  const coreGroup = new THREE.Group();
  rootGroup.add(coreGroup);

  const coreTex = createSiliconDieTextures('#FF174F');

  // Inner faceted crystalline neural processor
  const innerGeo = new THREE.IcosahedronGeometry(0.76, 1);
  const innerMat = new THREE.MeshPhysicalMaterial({
    color: 0x161821,
    emissive: 0xff174f,
    emissiveIntensity: 0.42,
    metalness: 0.9,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    flatShading: true,
  });
  const innerCrystal = new THREE.Mesh(innerGeo, innerMat);
  coreGroup.add(innerCrystal);

  // Precision outer wireframe containment lattice
  const cageGeo = new THREE.IcosahedronGeometry(0.95, 1);
  const cageMat = new THREE.MeshBasicMaterial({
    color: 0xff174f,
    wireframe: true,
    transparent: true,
    opacity: 0.32,
  });
  const cage = new THREE.Mesh(cageGeo, cageMat);
  coreGroup.add(cage);

  // Top & bottom machined silicon cap plates
  const plateGeo = new THREE.CylinderGeometry(1.08, 1.08, 0.07, 8);
  const plateMat = new THREE.MeshPhysicalMaterial({
    map: coreTex.map,
    emissiveMap: coreTex.emissiveMap,
    emissive: 0xff174f,
    emissiveIntensity: 0.7,
    metalness: 0.85,
    roughness: 0.25,
    clearcoat: 0.6,
  });

  const topPlate = new THREE.Mesh(plateGeo, plateMat);
  topPlate.position.y = 1.05;
  coreGroup.add(topPlate);

  const bottomPlate = new THREE.Mesh(plateGeo, plateMat);
  bottomPlate.position.y = -1.05;
  coreGroup.add(bottomPlate);

  // Counter-rotating gimbal rings with radial contact pins
  const ring1Group = new THREE.Group();
  const ring1Geo = new THREE.TorusGeometry(1.62, 0.045, 16, 72);
  const metalRingMat = new THREE.MeshStandardMaterial({
    color: 0x262933,
    metalness: 0.92,
    roughness: 0.22,
  });
  const ring1 = new THREE.Mesh(ring1Geo, metalRingMat);
  ring1Group.add(ring1);

  // Radial gold contact nodes on ring1
  const contactGeo = new THREE.BoxGeometry(0.06, 0.14, 0.08);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd8b254,
    metalness: 0.95,
    roughness: 0.18,
  });
  const contacts = new THREE.InstancedMesh(contactGeo, goldMat, 16);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0);
    dummy.rotation.set(0, 0, a + Math.PI / 2);
    dummy.updateMatrix();
    contacts.setMatrixAt(i, dummy.matrix);
  }
  contacts.instanceMatrix.needsUpdate = true;
  ring1Group.add(contacts);
  ring1Group.rotation.set(Math.PI / 3, 0.2, 0);
  coreGroup.add(ring1Group);

  const ring2Group = new THREE.Group();
  const ring2Geo = new THREE.TorusGeometry(2.05, 0.032, 16, 84);
  const ring2 = new THREE.Mesh(ring2Geo, metalRingMat);
  ring2Group.add(ring2);

  const accentArcGeo = new THREE.TorusGeometry(2.05, 0.038, 12, 32, Math.PI * 0.45);
  const accentArcMat = new THREE.MeshBasicMaterial({ color: 0xff174f });
  const accentArc1 = new THREE.Mesh(accentArcGeo, accentArcMat);
  const accentArc2 = new THREE.Mesh(accentArcGeo, accentArcMat);
  accentArc2.rotation.z = Math.PI;
  ring2Group.add(accentArc1, accentArc2);
  ring2Group.rotation.set(-Math.PI / 4, 0.4, 0.3);
  coreGroup.add(ring2Group);

  // ── 2. Orbiting 3D Microchips & Processor Boards ──
  const satellites = [];

  const chipConfigs = [
    { pos: [-2.65, 1.35, -0.7], rot: [0.45, 0.6, -0.25], scale: 0.68, type: 'chip' },
    { pos: [2.55, 1.4, -0.5], rot: [0.5, -0.5, 0.3], scale: 0.62, type: 'board' },
    { pos: [-2.35, -1.45, 0.65], rot: [-0.35, 0.4, 0.2], scale: 0.58, type: 'board' },
    { pos: [2.4, -1.35, 0.55], rot: [-0.4, -0.65, -0.25], scale: 0.66, type: 'chip' },
    { pos: [0.2, 2.35, -1.3], rot: [0.7, 0.15, 0.2], scale: 0.5, type: 'chip' },
  ];

  const conduits = [];

  chipConfigs.forEach((cfg, idx) => {
    const mesh =
      cfg.type === 'board'
        ? createProcessorBoard({ scale: cfg.scale })
        : createMicrochipPackage({ scale: cfg.scale, pinsPerSide: 6 });

    mesh.position.set(...cfg.pos);
    mesh.rotation.set(...cfg.rot);
    rootGroup.add(mesh);

    satellites.push({
      mesh,
      basePos: new THREE.Vector3(...cfg.pos),
      baseRot: new THREE.Euler(...cfg.rot),
      phase: idx * 1.35,
    });

    // Data conduit connecting each satellite chip to the central computational core
    const mid = [cfg.pos[0] * 0.48, cfg.pos[1] * 0.62 + (idx % 2 === 0 ? 0.35 : -0.35), cfg.pos[2] * 0.4];
    const conduit = createDataConduit([cfg.pos, mid, [0, 0, 0]], {
      color: 0xff174f,
      radius: 0.011,
    });
    rootGroup.add(conduit.tube);
    rootGroup.add(conduit.pulse);
    conduits.push({
      ...conduit,
      speed: 0.26 + idx * 0.04,
      offset: idx * 0.22,
    });
  });

  // ── 3. Lightweight Digital Particle Field ──
  const particleCount = isMobile ? 60 : 150;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const cRed = new THREE.Color(0xff174f);
  const cWhite = new THREE.Color(0x92929b);

  for (let i = 0; i < particleCount; i++) {
    const r = 3.2 + Math.random() * 4.8;
    const theta = Math.random() * Math.PI * 2;
    const phi = (Math.random() - 0.5) * Math.PI * 0.75;
    positions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    positions[i * 3 + 1] = Math.sin(phi) * r * 0.72;
    positions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;

    const col = i % 3 === 0 ? cRed : cWhite;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const pMat = new THREE.PointsMaterial({
    size: isMobile ? 0.045 : 0.038,
    vertexColors: true,
    transparent: true,
    opacity: 0.75,
  });
  const particles = new THREE.Points(pGeo, pMat);
  rootGroup.add(particles);

  return {
    rootGroup,
    coreGroup,
    innerCrystal,
    cage,
    ring1Group,
    ring2Group,
    satellites,
    conduits,
    particles,
    isMobile,
  };
}

export function tickComputationalCoreScene({ elapsed, pointer, camera, built, reducedMotion }) {
  if (!built?.rootGroup) return;

  // Smooth camera parallax
  if (!reducedMotion && !built.isMobile) {
    camera.position.x += (pointer.x * 0.55 - camera.position.x) * 0.045;
    camera.position.y += (0.4 + pointer.y * 0.4 - camera.position.y) * 0.045;
    camera.lookAt(built.isMobile ? 0 : 0.85, 0, 0);
  } else {
    camera.lookAt(built.isMobile ? 0 : 0.85, 0, 0);
  }

  if (reducedMotion) return;

  // Core rotation
  built.innerCrystal.rotation.y = elapsed * 0.28;
  built.innerCrystal.rotation.x = Math.sin(elapsed * 0.35) * 0.18;
  built.cage.rotation.y = -elapsed * 0.18;
  built.cage.rotation.z = elapsed * 0.12;

  built.ring1Group.rotation.z = elapsed * 0.34;
  built.ring2Group.rotation.z = -elapsed * 0.24;
  built.ring2Group.rotation.y = 0.4 + Math.sin(elapsed * 0.3) * 0.15;

  // Subtle floating microchips & processor boards
  built.satellites.forEach((sat) => {
    const t = elapsed + sat.phase;
    sat.mesh.position.y = sat.basePos.y + Math.sin(t * 0.9) * 0.14;
    sat.mesh.rotation.x = sat.baseRot.x + Math.sin(t * 0.6) * 0.08;
    sat.mesh.rotation.y = sat.baseRot.y + Math.cos(t * 0.5) * 0.12;
  });

  // Signal pulses along conduits
  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    const pos = c.curve.getPointAt(u);
    c.pulse.position.copy(pos);
  });

  built.particles.rotation.y = elapsed * 0.04 + pointer.x * 0.08;
}
