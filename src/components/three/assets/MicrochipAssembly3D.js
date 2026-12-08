import * as THREE from 'three';
import {
  createPcbBoardTexture,
  createSiliconDieTextures,
  createCodeScreenTexture,
} from './textures.js';

/**
 * Detailed CPU / Semiconductor microchip package with BGA/QFN gold pins & brushed IHS.
 */
export function createMicrochipPackage({
  scale = 1,
  accentColor = 0x00d5ff,
  accentHex = '#00D5FF',
  pinsPerSide = 8,
  label = 'AW-CPU // X9',
} = {}) {
  const group = new THREE.Group();

  const pcbTex = createPcbBoardTexture('rgba(0, 213, 255, 0.35)');
  const dieTex = createSiliconDieTextures(accentHex, label);

  // 1. Multi-layer graphite/green-tint substrate
  const substrateGeo = new THREE.BoxGeometry(1.42, 0.08, 1.42);
  const substrateMat = new THREE.MeshStandardMaterial({
    map: pcbTex,
    color: 0x1a202c,
    metalness: 0.35,
    roughness: 0.55,
  });
  group.add(new THREE.Mesh(substrateGeo, substrateMat));

  // 2. Anodized metallic perimeter collar
  const trimGeo = new THREE.BoxGeometry(1.46, 0.025, 1.46);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x8b95a8,
    metalness: 0.9,
    roughness: 0.25,
  });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.position.y = -0.025;
  group.add(trim);

  // 3. Instanced gold perimeter contact pins
  const totalPins = pinsPerSide * 4;
  const pinGeo = new THREE.BoxGeometry(0.045, 0.042, 0.14);
  const pinMat = new THREE.MeshStandardMaterial({
    color: 0xe0b858,
    metalness: 0.95,
    roughness: 0.18,
  });
  const pins = new THREE.InstancedMesh(pinGeo, pinMat, totalPins);
  const dummy = new THREE.Object3D();
  let idx = 0;
  const span = 1.06;

  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < pinsPerSide; i++) {
      const t = (i / Math.max(1, pinsPerSide - 1) - 0.5) * span;
      if (side === 0) {
        dummy.position.set(t, -0.015, 0.75);
        dummy.rotation.set(0, 0, 0);
      } else if (side === 1) {
        dummy.position.set(t, -0.015, -0.75);
        dummy.rotation.set(0, 0, 0);
      } else if (side === 2) {
        dummy.position.set(0.75, -0.015, t);
        dummy.rotation.set(0, Math.PI / 2, 0);
      } else {
        dummy.position.set(-0.75, -0.015, t);
        dummy.rotation.set(0, Math.PI / 2, 0);
      }
      dummy.updateMatrix();
      pins.setMatrixAt(idx++, dummy.matrix);
    }
  }
  pins.instanceMatrix.needsUpdate = true;
  group.add(pins);

  // 4. Nickel-silver Integrated Heat Spreader (IHS) + die lithography
  const dieGeo = new THREE.BoxGeometry(0.96, 0.11, 0.96);
  const dieMat = new THREE.MeshPhysicalMaterial({
    map: dieTex.map,
    emissiveMap: dieTex.emissiveMap,
    emissive: new THREE.Color(accentColor),
    emissiveIntensity: 0.75,
    metalness: 0.85,
    roughness: 0.22,
    clearcoat: 0.7,
    clearcoatRoughness: 0.14,
  });
  const die = new THREE.Mesh(dieGeo, dieMat);
  die.position.y = 0.088;
  group.add(die);

  // 5. Micro SMD capacitors
  const smdGeo = new THREE.BoxGeometry(0.06, 0.035, 0.035);
  const smdMat = new THREE.MeshStandardMaterial({
    color: 0xc2cad8,
    metalness: 0.85,
    roughness: 0.22,
  });
  const smds = new THREE.InstancedMesh(smdGeo, smdMat, 12);
  let sIdx = 0;
  for (let i = 0; i < 6; i++) {
    const px = -0.4 + i * 0.16;
    dummy.position.set(px, 0.055, 0.57);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    smds.setMatrixAt(sIdx++, dummy.matrix);
    dummy.position.set(px, 0.055, -0.57);
    dummy.updateMatrix();
    smds.setMatrixAt(sIdx++, dummy.matrix);
  }
  smds.instanceMatrix.needsUpdate = true;
  group.add(smds);

  // 6. Status micro-LED
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.04, 0.075),
    new THREE.MeshBasicMaterial({ color: accentColor })
  );
  led.position.set(0.57, 0.06, 0.57);
  group.add(led);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Realistic Motherboard Assembly:
 * - Matte graphite ATX-style PCB with copper/blue circuit routing
 * - Brushed metallic VRM heatsinks & chipset plate
 * - Stainless steel reinforced PCIe x16 slots
 * - Dual M.2 NVMe SSD modules + CPU LGA socket frame
 */
export function createMotherboardAssembly({ scale = 1 } = {}) {
  const group = new THREE.Group();
  const pcbTex = createPcbBoardTexture('rgba(52, 120, 246, 0.42)');

  const pcbMat = new THREE.MeshStandardMaterial({
    map: pcbTex,
    color: 0x151923,
    metalness: 0.42,
    roughness: 0.58,
  });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 2.55), pcbMat);
  group.add(pcb);

  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xb8c2d4,
    metalness: 0.92,
    roughness: 0.22,
  });
  const graphiteMat = new THREE.MeshStandardMaterial({
    color: 0x262c3a,
    metalness: 0.85,
    roughness: 0.3,
  });

  // Top & left VRM finned aluminum heatsinks
  const vrmTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 0.34), silverMat);
  vrmTop.position.set(-0.25, 0.16, -0.92);
  group.add(vrmTop);

  const vrmLeft = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 1.3), graphiteMat);
  vrmLeft.position.set(-1.18, 0.18, -0.25);
  group.add(vrmLeft);

  // Rear I/O anodized shroud with subtle cyan bar
  const ioShroud = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 1.05), graphiteMat);
  ioShroud.position.set(-1.32, 0.2, -0.68);
  group.add(ioShroud);

  const ioBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.04, 0.72),
    new THREE.MeshBasicMaterial({ color: 0x00d5ff })
  );
  ioBar.position.set(-1.08, 0.34, -0.68);
  group.add(ioBar);

  // Central CPU Socket metallic retention bracket
  const socketFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.92), silverMat);
  socketFrame.position.set(-0.22, 0.06, -0.22);
  group.add(socketFrame);

  const socketInner = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.075, 0.74),
    new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.4, roughness: 0.65 })
  );
  socketInner.position.set(-0.22, 0.062, -0.22);
  group.add(socketInner);

  // 4 Vertical DIMM slots to right of CPU socket
  const dimmGeo = new THREE.BoxGeometry(0.055, 0.1, 1.15);
  for (let i = 0; i < 4; i++) {
    const slot = new THREE.Mesh(dimmGeo, i % 2 === 0 ? graphiteMat : silverMat);
    slot.position.set(0.55 + i * 0.12, 0.08, -0.22);
    group.add(slot);
  }

  // Steel-reinforced PCIe x16 expansion slots
  for (let i = 0; i < 2; i++) {
    const pcie = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.09, 0.12), silverMat);
    pcie.position.set(-0.35, 0.08, 0.58 + i * 0.34);
    group.add(pcie);
  }

  // M.2 NVMe SSD aluminum shield + Chipset heatsink bottom right
  const m2Shield = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.28), graphiteMat);
  m2Shield.position.set(0.65, 0.075, 0.78);
  group.add(m2Shield);

  const chipsetPlate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.11, 0.72), silverMat);
  chipsetPlate.position.set(0.95, 0.09, 0.85);
  group.add(chipsetPlate);

  // Instanced solid capacitors near VRM
  const capGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.11, 10);
  const caps = new THREE.InstancedMesh(capGeo, silverMat, 12);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 12; i++) {
    dummy.position.set(-0.78 + (i % 6) * 0.18, 0.09, i < 6 ? -0.68 : 0.25);
    dummy.updateMatrix();
    caps.setMatrixAt(i, dummy.matrix);
  }
  caps.instanceMatrix.needsUpdate = true;
  group.add(caps);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Detailed 3D GPU Graphics Card:
 * - Machined brushed metallic silver & graphite shroud
 * - 3 independently animated axial cooling fans
 * - Exposed copper heatpipes
 * - Gold PCIe edge connector + subtle electric blue/cyan light edge
 */
export function createGPUGraphicsCard({ scale = 1, accentColor = 0x3478f6 } = {}) {
  const group = new THREE.Group();
  const fans = [];

  const shroudMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a303e,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.55,
  });
  const silverTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4dae6,
    metalness: 0.94,
    roughness: 0.18,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc97b49,
    metalness: 0.92,
    roughness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe0b858,
    metalness: 0.95,
    roughness: 0.18,
  });

  // Main GPU chassis + brushed aluminum top frame
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.34, 1.02), shroudMat);
  group.add(body);

  const silverBezel = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.05, 1.05), silverTrimMat);
  silverBezel.position.y = 0.16;
  group.add(silverBezel);

  // Backplate PCB & gold PCIe connector fingers
  const backplate = new THREE.Mesh(
    new THREE.BoxGeometry(2.68, 0.04, 0.96),
    new THREE.MeshStandardMaterial({ color: 0x141821, metalness: 0.6, roughness: 0.4 })
  );
  backplate.position.y = -0.18;
  group.add(backplate);

  const pcieFingers = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.03, 0.12), goldMat);
  pcieFingers.position.set(-0.45, -0.19, -0.52);
  group.add(pcieFingers);

  // Exposed copper heatpipes running along top/bottom side
  for (let i = 0; i < 3; i++) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.5, 10), copperMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, -0.04 + i * 0.065, 0.52);
    group.add(pipe);
  }

  // Side electric-blue / cyan nameplate light bar
  const lightBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.032, 0.03),
    new THREE.MeshBasicMaterial({ color: accentColor })
  );
  lightBar.position.set(0.25, 0.14, 0.52);
  group.add(lightBar);

  // 3 Axial cooling fans on top face
  const bladeGeo = new THREE.BoxGeometry(0.32, 0.012, 0.065);
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x161922,
    metalness: 0.5,
    roughness: 0.35,
  });

  [-0.86, 0, 0.86].forEach((fx) => {
    const shroudRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.39, 0.024, 10, 32),
      silverTrimMat
    );
    shroudRing.rotation.x = Math.PI / 2;
    shroudRing.position.set(fx, 0.19, 0);
    group.add(shroudRing);

    const fanRotor = new THREE.Group();
    fanRotor.position.set(fx, 0.185, 0);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16), silverTrimMat);
    fanRotor.add(hub);

    const blades = new THREE.InstancedMesh(bladeGeo, bladeMat, 9);
    const dummy = new THREE.Object3D();
    for (let b = 0; b < 9; b++) {
      const a = (b / 9) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21);
      dummy.rotation.set(0.28, -a, 0);
      dummy.updateMatrix();
      blades.setMatrixAt(b, dummy.matrix);
    }
    blades.instanceMatrix.needsUpdate = true;
    fanRotor.add(blades);

    group.add(fanRotor);
    fans.push(fanRotor);
  });

  group.scale.setScalar(scale);
  return { group, fans };
}

/**
 * DDR5 RAM Module Stick with brushed dark graphite spreader & top RGB diffuser.
 */
export function createRAMModule({ scale = 1, accentColor = 0x00d5ff } = {}) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.42, 0.09),
    new THREE.MeshPhysicalMaterial({
      color: 0x202634,
      metalness: 0.88,
      roughness: 0.26,
      clearcoat: 0.4,
    })
  );
  group.add(body);

  const silverSpine = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.08, 0.105),
    new THREE.MeshStandardMaterial({ color: 0xcfd6e4, metalness: 0.94, roughness: 0.2 })
  );
  silverSpine.position.y = 0.06;
  group.add(silverSpine);

  const diffuser = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 0.06, 0.082),
    new THREE.MeshBasicMaterial({ color: accentColor })
  );
  diffuser.position.y = 0.22;
  group.add(diffuser);

  const goldContacts = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.06, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xe0b858, metalness: 0.95, roughness: 0.2 })
  );
  goldContacts.position.y = -0.23;
  group.add(goldContacts);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Translucent futuristic Laptop workstation with crisp procedural UI/code screen.
 */
export function createGlassLaptop({ scale = 1, variant = 'hero' } = {}) {
  const group = new THREE.Group();

  const chassisMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a303f,
    metalness: 0.9,
    roughness: 0.24,
    clearcoat: 0.6,
  });

  // Laptop lower deck + touchpad
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.075, 1.45), chassisMat);
  group.add(base);

  const keybed = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.02, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x11151f, metalness: 0.3, roughness: 0.75 })
  );
  keybed.position.set(0, 0.042, -0.18);
  group.add(keybed);

  const trackpad = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.015, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x384154, metalness: 0.7, roughness: 0.25 })
  );
  trackpad.position.set(0, 0.042, 0.42);
  group.add(trackpad);

  // Hinged display lid with translucent glass frame + glowing UI screen
  const screenPivot = new THREE.Group();
  screenPivot.position.set(0, 0.04, -0.7);
  screenPivot.rotation.x = -0.24;

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 1.38, 0.04),
    new THREE.MeshPhysicalMaterial({
      color: 0x8ea4d2,
      metalness: 0.15,
      roughness: 0.12,
      transmission: 0.45,
      transparent: true,
      opacity: 0.78,
    })
  );
  bezel.position.set(0, 0.7, 0);
  screenPivot.add(bezel);

  const screenTex = createCodeScreenTexture(variant);
  const display = new THREE.Mesh(
    new THREE.PlaneGeometry(2.02, 1.25),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  display.position.set(0, 0.7, 0.025);
  screenPivot.add(display);

  group.add(screenPivot);
  group.scale.setScalar(scale);
  return { group, screenPivot };
}

/**
 * Legacy helper alias kept for compatibility.
 */
export function createProcessorBoard({ scale = 1, accentColor = 0x3478f6 } = {}) {
  const { group } = createGPUGraphicsCard({ scale, accentColor });
  return group;
}

/**
 * Creates a smooth curved circuit waveguide conduit + animated packet pulse.
 */
export function createDataConduit(points, { color = 0x00d5ff, radius = 0.012 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const tubeGeo = new THREE.TubeGeometry(curve, 44, radius, 6, false);
  const tubeMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.34,
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);

  const pulseGeo = new THREE.SphereGeometry(radius * 2.5, 10, 10);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pulse = new THREE.Mesh(pulseGeo, pulseMat);

  return { curve, tube, pulse };
}
