import * as THREE from 'three';
import { createPcbBoardTexture, createSiliconDieTextures } from './textures.js';

/**
 * Builds a realistic QFN/BGA semiconductor microchip package using:
 * - Matte PCB substrate
 * - Instanced metallic gold perimeter pins (single draw call)
 * - Raised anodized silicon heat spreader with etched lithography traces
 * - Surface-mount micro-capacitors and status LED
 */
export function createMicrochipPackage({
  scale = 1,
  accentColor = 0xff174f,
  pinsPerSide = 8,
} = {}) {
  const group = new THREE.Group();

  const pcbTex = createPcbBoardTexture();
  const dieTex = createSiliconDieTextures('#FF174F');

  // 1. Dark multi-layer PCB substrate
  const substrateGeo = new THREE.BoxGeometry(1.4, 0.08, 1.4);
  const substrateMat = new THREE.MeshStandardMaterial({
    map: pcbTex,
    color: 0x161820,
    metalness: 0.35,
    roughness: 0.65,
  });
  const substrate = new THREE.Mesh(substrateGeo, substrateMat);
  group.add(substrate);

  // 2. Metallic edge frame trim
  const trimGeo = new THREE.BoxGeometry(1.44, 0.02, 1.44);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x2b2f3a,
    metalness: 0.85,
    roughness: 0.28,
  });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.position.y = -0.025;
  group.add(trim);

  // 3. Instanced gold perimeter pins (4 sides)
  const totalPins = pinsPerSide * 4;
  const pinGeo = new THREE.BoxGeometry(0.045, 0.045, 0.14);
  const pinMat = new THREE.MeshStandardMaterial({
    color: 0xd8b254,
    metalness: 0.94,
    roughness: 0.2,
  });
  const pins = new THREE.InstancedMesh(pinGeo, pinMat, totalPins);
  const dummy = new THREE.Object3D();
  let idx = 0;
  const span = 1.04;

  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < pinsPerSide; i++) {
      const t = (i / Math.max(1, pinsPerSide - 1) - 0.5) * span;
      if (side === 0) {
        dummy.position.set(t, -0.015, 0.74);
        dummy.rotation.set(0, 0, 0);
      } else if (side === 1) {
        dummy.position.set(t, -0.015, -0.74);
        dummy.rotation.set(0, 0, 0);
      } else if (side === 2) {
        dummy.position.set(0.74, -0.015, t);
        dummy.rotation.set(0, Math.PI / 2, 0);
      } else {
        dummy.position.set(-0.74, -0.015, t);
        dummy.rotation.set(0, Math.PI / 2, 0);
      }
      dummy.updateMatrix();
      pins.setMatrixAt(idx++, dummy.matrix);
    }
  }
  pins.instanceMatrix.needsUpdate = true;
  group.add(pins);

  // 4. Silicon Integrated Heat Spreader (IHS) with emissive circuit traces
  const dieGeo = new THREE.BoxGeometry(0.92, 0.1, 0.92);
  const dieMat = new THREE.MeshPhysicalMaterial({
    map: dieTex.map,
    emissiveMap: dieTex.emissiveMap,
    emissive: new THREE.Color(accentColor),
    emissiveIntensity: 0.85,
    metalness: 0.78,
    roughness: 0.24,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  });
  const die = new THREE.Mesh(dieGeo, dieMat);
  die.position.y = 0.085;
  group.add(die);

  // 5. Micro SMD capacitors around silicon die
  const smdGeo = new THREE.BoxGeometry(0.06, 0.035, 0.035);
  const smdMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3b2,
    metalness: 0.8,
    roughness: 0.25,
  });
  const smds = new THREE.InstancedMesh(smdGeo, smdMat, 12);
  let sIdx = 0;
  for (let i = 0; i < 6; i++) {
    const px = -0.4 + i * 0.16;
    dummy.position.set(px, 0.055, 0.56);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    smds.setMatrixAt(sIdx++, dummy.matrix);

    dummy.position.set(px, 0.055, -0.56);
    dummy.updateMatrix();
    smds.setMatrixAt(sIdx++, dummy.matrix);
  }
  smds.instanceMatrix.needsUpdate = true;
  group.add(smds);

  // 6. Corner telemetry micro-LED
  const ledGeo = new THREE.BoxGeometry(0.07, 0.04, 0.07);
  const ledMat = new THREE.MeshBasicMaterial({ color: accentColor });
  const led = new THREE.Mesh(ledGeo, ledMat);
  led.position.set(0.56, 0.06, 0.56);
  group.add(led);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds a multi-component Processor / GPU Module Board with heatsink fins and PCIe gold pins.
 */
export function createProcessorBoard({ scale = 1, accentColor = 0xff174f } = {}) {
  const group = new THREE.Group();
  const pcbTex = createPcbBoardTexture();

  // Main PCB
  const boardGeo = new THREE.BoxGeometry(2.1, 0.07, 1.3);
  const boardMat = new THREE.MeshStandardMaterial({
    map: pcbTex,
    color: 0x12141b,
    metalness: 0.35,
    roughness: 0.6,
  });
  const board = new THREE.Mesh(boardGeo, boardMat);
  group.add(board);

  // Anodized heatsink shroud + fins
  const finCount = 10;
  const finGeo = new THREE.BoxGeometry(0.035, 0.18, 0.86);
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x2a2d36,
    metalness: 0.9,
    roughness: 0.25,
  });
  const fins = new THREE.InstancedMesh(finGeo, finMat, finCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < finCount; i++) {
    dummy.position.set(-0.55 + i * 0.11, 0.125, 0);
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  fins.instanceMatrix.needsUpdate = true;
  group.add(fins);

  // Red bus light bar along edge
  const barGeo = new THREE.BoxGeometry(1.5, 0.03, 0.04);
  const barMat = new THREE.MeshBasicMaterial({ color: accentColor });
  const bar = new THREE.Mesh(barGeo, barMat);
  bar.position.set(0, 0.055, 0.56);
  group.add(bar);

  // Gold edge connector pins
  const edgeGeo = new THREE.BoxGeometry(0.95, 0.04, 0.1);
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xd8b254,
    metalness: 0.95,
    roughness: 0.18,
  });
  const edge = new THREE.Mesh(edgeGeo, edgeMat);
  edge.position.set(-0.35, -0.02, -0.68);
  group.add(edge);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Creates a smooth curved 3D data conduit tube + traveling pulse orb.
 */
export function createDataConduit(points, { color = 0xff174f, radius = 0.014 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const tubeGeo = new THREE.TubeGeometry(curve, 44, radius, 6, false);
  const tubeMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.28,
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);

  const pulseGeo = new THREE.SphereGeometry(radius * 2.6, 10, 10);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pulse = new THREE.Mesh(pulseGeo, pulseMat);

  return { curve, tube, pulse };
}
