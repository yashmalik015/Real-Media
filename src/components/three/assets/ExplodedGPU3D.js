import * as THREE from 'three';
import { createPcbBoardTexture, createSiliconDieTextures } from './textures.js';
import { computeCenterToExplode, tagInteractivePart } from '../threeUtils.js';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Builds an RTX Founders-inspired multi-layer GPU engineering assembly
 * designed for real-time 9-step GSAP scroll disassembly, interactive drag orbit,
 * raycast component isolation, and live 3D leader-line engineering annotations.
 */
export function buildExplodedGPUScene({ scene, isMobile = false }) {
  const root = new THREE.Group();
  root.position.set(0, 0, 0);
  scene.add(root);

  // Crisp studio 3-point + underside fill so cooling fins, copper pipes, and PCB gleam clearly
  scene.add(new THREE.AmbientLight(0xdce6fa, 0.72));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.75);
  keyLight.position.set(5, 9, 6);
  scene.add(keyLight);

  const underLight = new THREE.PointLight(0x38bdf8, 4.4, 20);
  underLight.position.set(-2.5, -3.5, 4.2);
  scene.add(underLight);

  const rimCyan = new THREE.PointLight(0x00d5ff, 4.0, 22);
  rimCyan.position.set(-4.5, 3.0, 3.8);
  scene.add(rimCyan);

  const fillBlue = new THREE.PointLight(0x3478f6, 3.8, 22);
  fillBlue.position.set(4.5, -2.2, 4.5);
  scene.add(fillBlue);

  const warmEdge = new THREE.PointLight(0xff174f, 2.0, 16);
  warmEdge.position.set(4.8, 3.2, -3.5);
  scene.add(warmEdge);

  const assembly = new THREE.Group();
  const s = isMobile ? 0.78 : 0.96;
  assembly.scale.setScalar(s);
  root.add(assembly);

  // Shared PBR Materials
  const brushedAluminumMat = new THREE.MeshStandardMaterial({
    color: 0xc8d0de,
    metalness: 0.9,
    roughness: 0.22,
  });
  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x222836,
    metalness: 0.84,
    roughness: 0.28,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x3b4456,
    metalness: 0.88,
    roughness: 0.24,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd07c4a,
    metalness: 0.94,
    roughness: 0.2,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf8,
    metalness: 0.96,
    roughness: 0.14,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b450,
    metalness: 0.94,
    roughness: 0.22,
  });

  const pcbTex = createPcbBoardTexture('rgba(0, 213, 255, 0.42)');
  const pcbMat = new THREE.MeshStandardMaterial({
    color: 0x0b1018,
    map: pcbTex,
    roughnessMap: pcbTex,
    metalness: 0.28,
    roughness: 0.52,
  });

  const dieTex = createSiliconDieTextures('#00D5FF', 'AW // TENSOR X9');
  const dieMat = new THREE.MeshPhysicalMaterial({
    color: 0x101828,
    map: dieTex.map,
    emissiveMap: dieTex.emissiveMap,
    emissive: new THREE.Color(0x00d5ff),
    emissiveIntensity: 0.9,
    metalness: 0.65,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  // =========================================================
  // LAYER 1: OUTER DIE-CAST TITANIUM / ALUMINUM SHROUD CASING
  // =========================================================
  const shroudGroup = new THREE.Group();
  shroudGroup.position.set(0, 0.42, 0);
  assembly.add(shroudGroup);

  // Outer perimeter brushed silver chassis rails + signature center cross-bridge
  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.2, 0.16), brushedAluminumMat);
  frontRail.position.set(0, 0, 0.96);
  shroudGroup.add(frontRail);

  const rearRail = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.2, 0.16), brushedAluminumMat);
  rearRail.position.set(0, 0, -0.96);
  shroudGroup.add(rearRail);

  const leftEndCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 2.08), brushedAluminumMat);
  leftEndCap.position.set(-2.18, -0.02, 0);
  shroudGroup.add(leftEndCap);

  const rightEndCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 2.08), brushedAluminumMat);
  rightEndCap.position.set(2.18, -0.02, 0);
  shroudGroup.add(rightEndCap);

  // Diagonal X-brace saddle plates (matte black centerpiece + brushed silver chamfers)
  const centerBridge = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 1.98), darkAnodizedMat);
  centerBridge.rotation.y = 0.26;
  shroudGroup.add(centerBridge);

  const silverChamferBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.12), brushedAluminumMat);
  silverChamferBar.position.set(0, 0.09, 0.64);
  silverChamferBar.rotation.y = -0.22;
  shroudGroup.add(silverChamferBar);

  // Machined circular fan cowls (hollow rings framing left & right fans)
  [-1.24, 1.24].forEach((fx) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.075, 16, 48),
      brushedAluminumMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(fx, 0.03, 0);
    shroudGroup.add(ring);
  });

  // Subtle cyan status edge stripe along GPU shroud side
  const shroudLedMat = new THREE.MeshBasicMaterial({ color: 0x00d5ff });
  const shroudLed = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.022, 0.022), shroudLedMat);
  shroudLed.position.set(0, 0.06, 1.045);
  shroudGroup.add(shroudLed);

  tagInteractivePart(shroudGroup, {
    partId: 'shroud-outer',
    label: 'UNIBODY SHROUD',
    spec: 'CNC Brushed Aluminum Frame',
    accent: '#D4DAE6',
    separateOffset: [0, 0.72, 0.15],
  });

  // =========================================================
  // LAYER 2: DUAL COUNTER-ROTATING AXIAL COOLING FANS
  // =========================================================
  const fansGroup = new THREE.Group();
  fansGroup.position.set(0, 0.44, 0);
  assembly.add(fansGroup);

  const createAxialFan = (xPos, blades = 11) => {
    const fGroup = new THREE.Group();
    fGroup.position.set(xPos, 0, 0);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.12, 28), darkAnodizedMat);
    fGroup.add(hub);

    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.132, 24), chromeMat);
    fGroup.add(hubCap);

    // Outer shrouded rim ring connecting blade tips
    const impellerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.028, 12, 42),
      darkAnodizedMat
    );
    impellerRing.rotation.x = Math.PI / 2;
    fGroup.add(impellerRing);

    const cyanAccentRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.695, 0.008, 8, 42),
      new THREE.MeshBasicMaterial({ color: 0x3478f6, transparent: true, opacity: 0.75 })
    );
    cyanAccentRing.rotation.x = Math.PI / 2;
    fGroup.add(cyanAccentRing);

    // Instanced swept fan blades
    const bladeGeo = new THREE.BoxGeometry(0.42, 0.018, 0.11);
    const bladeInst = new THREE.InstancedMesh(bladeGeo, darkAnodizedMat, blades);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
      dummy.rotation.set(0.32, -a + 0.18, 0);
      dummy.updateMatrix();
      bladeInst.setMatrixAt(i, dummy.matrix);
    }
    bladeInst.instanceMatrix.needsUpdate = true;
    fGroup.add(bladeInst);

    return fGroup;
  };

  const leftFan = createAxialFan(-1.24, 11);
  const rightFan = createAxialFan(1.24, 11);
  fansGroup.add(leftFan, rightFan);

  tagInteractivePart(fansGroup, {
    partId: 'cooling-fans',
    label: 'AXIAL COOLING FANS',
    spec: 'Dual 11-Blade Counter-Spin',
    accent: '#3478F6',
    separateOffset: [0, 0.95, 0.2],
  });

  // =========================================================
  // LAYER 3: DENSE VAPOR-CHAMBER HEATSINK + COPPER HEATPIPES
  // =========================================================
  const heatsinkGroup = new THREE.Group();
  heatsinkGroup.position.set(0, 0.14, 0);
  assembly.add(heatsinkGroup);

  // Baseplate / Vapor Chamber
  const vaporPlate = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.045, 1.52), chromeMat);
  vaporPlate.position.y = -0.11;
  heatsinkGroup.add(vaporPlate);

  // Dense InstancedMesh aluminum fin stack (48 precision fins)
  const finCount = 48;
  const finGeo = new THREE.BoxGeometry(0.032, 0.22, 1.76);
  const finInst = new THREE.InstancedMesh(finGeo, finMat, finCount);
  const finDummy = new THREE.Object3D();
  for (let i = 0; i < finCount; i++) {
    const x = -2.02 + (i / (finCount - 1)) * 4.04;
    finDummy.position.set(x, 0.01, 0);
    finDummy.rotation.set(0, 0, 0);
    finDummy.updateMatrix();
    finInst.setMatrixAt(i, finDummy.matrix);
  }
  finInst.instanceMatrix.needsUpdate = true;
  heatsinkGroup.add(finInst);

  // 4 realistic copper heatpipes running clearly across & along fin stack edge
  [-0.74, -0.26, 0.26, 0.74].forEach((zOff) => {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.044, 4.24, 16),
      copperMat
    );
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, -0.05, zOff);
    heatsinkGroup.add(pipe);
  });

  tagInteractivePart(heatsinkGroup, {
    partId: 'heatsink',
    label: 'HEAT SINK ARRAY',
    spec: '48-Fin Vapor Chamber + Copper Pipes',
    accent: '#FF963D',
    separateOffset: [0, 0.42, -0.15],
  });

  // =========================================================
  // LAYER 4: DETAILED PCB + CORE SILICON + VRAM + POWER + I/O
  // =========================================================
  const pcbLayerGroup = new THREE.Group();
  pcbLayerGroup.position.set(0, -0.18, 0);
  assembly.add(pcbLayerGroup);

  // Main notched high-density PCB substrate
  const pcbBoard = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.055, 1.78), pcbMat);
  pcbLayerGroup.add(pcbBoard);

  // PCIe x16 Gold Fingers along bottom-front edge
  const pcieSlotTab = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.052, 0.14), goldMat);
  pcieSlotTab.position.set(-0.62, -0.01, 0.94);
  pcbLayerGroup.add(pcieSlotTab);

  // Black anodized rear I/O PCIe bracket on left end
  const ioBracketGroup = new THREE.Group();
  ioBracketGroup.position.set(-2.14, 0.06, 0);
  const bracketPlate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 1.98), darkAnodizedMat);
  ioBracketGroup.add(bracketPlate);
  const bracketLip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 1.98), darkAnodizedMat);
  bracketLip.position.set(0.1, 0.22, 0);
  ioBracketGroup.add(bracketLip);
  pcbLayerGroup.add(ioBracketGroup);

  // GPU Silicon Core Die Group (individually separable upward on Layer 6!)
  const gpuCoreGroup = new THREE.Group();
  gpuCoreGroup.position.set(-0.22, 0.06, 0);
  pcbLayerGroup.add(gpuCoreGroup);

  const packageSubstrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.032, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x102822, roughness: 0.45, metalness: 0.3 })
  );
  gpuCoreGroup.add(packageSubstrate);

  const ihsShim = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.02, 0.86), chromeMat);
  ihsShim.position.y = 0.02;
  gpuCoreGroup.add(ihsShim);

  const siliconDie = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.028, 0.56), dieMat);
  siliconDie.position.y = 0.034;
  gpuCoreGroup.add(siliconDie);

  tagInteractivePart(gpuCoreGroup, {
    partId: 'gpu-core',
    label: 'GPU SILICON DIE',
    spec: 'Tensor + Raytracing Core Cluster',
    accent: '#00D5FF',
    separateOffset: [0, 0.65, 0.18],
  });

  // 8 GDDR6X VRAM Memory Modules arranged in horseshoe around GPU Die
  const vramGroup = new THREE.Group();
  vramGroup.position.set(-0.22, 0.05, 0);
  pcbLayerGroup.add(vramGroup);

  const vramMat = new THREE.MeshStandardMaterial({
    color: 0x161a24,
    metalness: 0.48,
    roughness: 0.28,
  });
  const vramTrimMat = new THREE.MeshBasicMaterial({ color: 0x9164ff, transparent: true, opacity: 0.65 });
  const vramOffsets = [
    [-0.64, -0.32], [-0.64, 0.0], [-0.64, 0.32],
    [-0.32, -0.62], [0.0, -0.62], [0.32, -0.62],
    [0.64, -0.22], [0.64, 0.22],
  ];
  const vramMeshes = [];
  vramOffsets.forEach(([vx, vz]) => {
    const chip = new THREE.Group();
    chip.position.set(vx, 0, vz);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.034, 0.26), vramMat);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.02), vramTrimMat);
    stripe.position.y = 0.02;
    chip.add(body, stripe);
    vramGroup.add(chip);
    vramMeshes.push(chip);
  });

  tagInteractivePart(vramGroup, {
    partId: 'vram',
    label: 'VRAM MEMORY',
    spec: 'GDDR6X High-Bandwidth Array',
    accent: '#9164FF',
    separateOffset: [0, 0.48, 0.1],
  });

  // VRM Chokes + Solid Capacitors + 16-Pin Power Connector Header
  const powerGroup = new THREE.Group();
  powerGroup.position.set(1.22, 0.06, 0);
  pcbLayerGroup.add(powerGroup);

  const chokeMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, metalness: 0.78, roughness: 0.3 });
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 2; c++) {
      const choke = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.16), chokeMat);
      choke.position.set(-0.26 + c * 0.28, 0.02, -0.52 + r * 0.21);
      powerGroup.add(choke);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.095, 14), chromeMat);
    cap.position.set(-0.52, 0.028, -0.52 + r * 0.21);
    powerGroup.add(cap);
  }

  // 16-Pin Power Connector Socket on top-right PCB notch
  const pwrPlug = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.22), darkAnodizedMat);
  pwrPlug.position.set(0.55, 0.06, -0.68);
  powerGroup.add(pwrPlug);
  const pwrPinGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.025, 0.12),
    new THREE.MeshBasicMaterial({ color: 0x45d483 })
  );
  pwrPinGlow.position.set(0.55, 0.135, -0.68);
  powerGroup.add(pwrPinGlow);

  tagInteractivePart(powerGroup, {
    partId: 'power-vrm',
    label: 'POWER CONNECTORS',
    spec: '16-Pin ATX + 12-Phase VRM',
    accent: '#45D483',
    separateOffset: [0.22, 0.45, -0.15],
  });

  // Backplate (Bottom Layer)
  const backplateGroup = new THREE.Group();
  backplateGroup.position.set(0, -0.27, 0);
  assembly.add(backplateGroup);

  const backplateMesh = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.045, 1.82), darkAnodizedMat);
  backplateGroup.add(backplateMesh);
  const backplateStripe = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.048, 0.05), brushedAluminumMat);
  backplateGroup.add(backplateStripe);

  tagInteractivePart(pcbLayerGroup, {
    partId: 'pcb-main',
    label: '12-LAYER PCB',
    spec: 'High-Speed Differential Routing',
    accent: '#FF174F',
    separateOffset: [0, -0.3, 0.12],
  });

  // =========================================================
  // THIN GLOWING CONNECTING CIRCUIT LINES BETWEEN EXPLODED LAYERS
  // =========================================================
  const beamsGroup = new THREE.Group();
  assembly.add(beamsGroup);

  const beamSpecs = [
    { x: -0.22, z: 0, h: 1.8, color: 0x00d5ff },
    { x: -1.24, z: 0, h: 2.1, color: 0x3478f6 },
    { x: 1.24, z: 0, h: 2.1, color: 0x9164ff },
    { x: 1.76, z: -0.68, h: 1.35, color: 0x45d483 },
  ];
  const beamMaterials = [];
  const beamMeshes = [];
  beamSpecs.forEach((b) => {
    const mat = new THREE.MeshBasicMaterial({
      color: b.color,
      transparent: true,
      opacity: 0,
    });
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, b.h, 8), mat);
    line.position.set(b.x, 0.35, b.z);
    beamsGroup.add(line);
    beamMaterials.push(mat);
    beamMeshes.push(line);
  });

  // Store rest anchors & annotations anchored directly to live 3D Object3D components!
  const anchorCore = new THREE.Object3D();
  anchorCore.position.set(0, 0.08, 0);
  gpuCoreGroup.add(anchorCore);

  const anchorFans = new THREE.Object3D();
  anchorFans.position.set(0, 0.1, 0);
  leftFan.add(anchorFans);

  const anchorVram = new THREE.Object3D();
  anchorVram.position.set(0.32, 0.06, -0.62);
  vramGroup.add(anchorVram);

  const anchorPower = new THREE.Object3D();
  anchorPower.position.set(0.55, 0.14, -0.68);
  powerGroup.add(anchorPower);

  const anchorPcb = new THREE.Object3D();
  anchorPcb.position.set(-1.35, -0.02, 0.85);
  pcbLayerGroup.add(anchorPcb);

  const anchorHeatsink = new THREE.Object3D();
  anchorHeatsink.position.set(1.5, 0.12, 0.55);
  heatsinkGroup.add(anchorHeatsink);

  const annotations = [
    {
      id: 'gpu-chip',
      partId: 'gpu-core',
      label: 'GPU SILICON DIE',
      sublabel: 'TENSOR + CUDA ARCHITECTURE',
      target: anchorCore,
      align: 'left',
      elbowX: -42,
      elbowY: 44,
      armLength: 52,
      accent: '#00D5FF',
      showFrom: 0.18,
      showUntil: 0.96,
    },
    {
      id: 'gpu-fans',
      partId: 'cooling-fans',
      label: 'COOLING FANS',
      sublabel: 'DUAL COUNTER-ROTATING AXIAL',
      target: anchorFans,
      align: 'left',
      elbowX: -46,
      elbowY: -48,
      armLength: 68,
      accent: '#3478F6',
      showFrom: 0.14,
      showUntil: 0.96,
    },
    {
      id: 'gpu-vram',
      partId: 'vram',
      label: 'VRAM MODULES',
      sublabel: 'HIGH-BANDWIDTH GDDR6X BUS',
      target: anchorVram,
      align: 'right',
      elbowX: 44,
      elbowY: -36,
      armLength: 66,
      accent: '#9164FF',
      showFrom: 0.28,
      showUntil: 0.92,
      hideOnMobile: true,
    },
    {
      id: 'gpu-power',
      partId: 'power-vrm',
      label: 'POWER CONNECTORS',
      sublabel: '16-PIN ATX + 12-PHASE VRM',
      target: anchorPower,
      align: 'right',
      elbowX: 46,
      elbowY: -50,
      armLength: 62,
      accent: '#45D483',
      showFrom: 0.25,
      showUntil: 0.94,
      hideOnMobile: true,
    },
    {
      id: 'gpu-pcb',
      partId: 'pcb-main',
      label: '12-LAYER PCB',
      sublabel: 'PCIE X16 SIGNAL SUBSTRATE',
      target: anchorPcb,
      align: 'left',
      elbowX: -42,
      elbowY: 36,
      armLength: 64,
      accent: '#FF174F',
      showFrom: 0.12,
      showUntil: 0.96,
      hideOnMobile: true,
    },
    {
      id: 'gpu-heatsink',
      partId: 'heatsink',
      label: 'HEAT SINK',
      sublabel: '48-FIN VAPOR CHAMBER + COPPER',
      target: anchorHeatsink,
      align: 'right',
      elbowX: 48,
      elbowY: 46,
      armLength: 62,
      accent: '#FF963D',
      showFrom: 0.22,
      showUntil: 0.95,
      hideOnMobile: true,
    },
  ];

  // Store interactive basePos so ThreeCanvasShell click-selection never conflicts with scroll offsets
  return {
    root,
    assembly,
    shroudGroup,
    fansGroup,
    leftFan,
    rightFan,
    heatsinkGroup,
    pcbLayerGroup,
    gpuCoreGroup,
    vramGroup,
    vramMeshes,
    powerGroup,
    backplateGroup,
    beamMaterials,
    beamMeshes,
    annotations,
    isMobile,
  };
}

/**
 * Animates the 9-Step Exploded Graphics Card Scroll Sequence:
 * 1) Enter from right (0.00-0.14)
 * 2) Rotate toward viewer (0.14-0.24)
 * 3) Outer shroud lifts off (0.24-0.38)
 * 4) Cooling fans separate outward (0.38-0.50)
 * 5) Heatsink fin array lifts & exposes copper pipes (0.50-0.64)
 * 6) GPU silicon core, VRAM array & power VRM burst vertically with circuit beams (0.64-0.78)
 * 7) Clean hardware reassembly (0.78-0.90)
 * 8-9) Rotates & transitions toward Tech Solutions section (0.90-1.00)
 */
export function tickExplodedGPUScene({
  elapsed,
  pointer,
  scrollProgress = 0,
  camera,
  built,
  reducedMotion,
}) {
  if (!built?.root) return;

  const p = clamp01(scrollProgress);

  // Compute disassembly curves (forward explosion from 0.24 -> 0.72, then clean reassembly 0.78 -> 0.90)
  const reassemble = 1 - smoothstep(0.76, 0.9, p);

  const rotateT = smoothstep(0.12, 0.26, p);
  const shroudT = smoothstep(0.24, 0.38, p) * reassemble;
  const fansT = smoothstep(0.36, 0.5, p) * reassemble;
  const heatsinkT = smoothstep(0.48, 0.62, p) * reassemble;
  const siliconT = smoothstep(0.62, 0.76, p) * reassemble;
  const exitT = smoothstep(0.88, 1.0, p);

  // Center-hero -> scroll-explode -> shift-right for description -> reassemble
  const choreo = computeCenterToExplode(p, {
    isMobile: built.isMobile,
    shiftDir: 1,
    shiftAmount: 1.65,
    restScale: 1.12,
    explodedScale: 0.94,
    mobileScale: 0.88,
    baseZ: 8.5,
    explodedZ: 10.2,
    mobileZ: 10.6,
  });

  camera.position.set(
    pointer.x * 0.35,
    0.42 + pointer.y * 0.24 + (shroudT + siliconT) * 0.14,
    choreo.camZ - rotateT * 0.25 + exitT * 0.4
  );
  camera.lookAt(0, 0.06, 0);

  built.root.scale.setScalar(choreo.scale);
  built.root.position.set(choreo.rootX, -0.06 + rotateT * 0.12 - exitT * 0.18, 0);

  const rotX = 0.28 + rotateT * 0.2 - shroudT * 0.08 + exitT * 0.12;
  const rotY = -0.35 + rotateT * 0.7 - exitT * 0.45 + (reducedMotion ? 0 : Math.sin(elapsed * 0.55) * 0.04);
  const rotZ = -0.08 + rotateT * 0.14 - exitT * 0.12;
  built.root.rotation.set(rotX, rotY, rotZ);

  // Step 3: Outer Aluminum Shroud rises
  const shroudBaseY = 0.42 + shroudT * 1.25 + fansT * 0.28;
  built.shroudGroup.userData.awPart.basePos.set(0, shroudBaseY, 0);
  built.shroudGroup.rotation.x = -shroudT * 0.08;

  // Step 4: Dual Cooling Fans lift above shroud and drift outward along X
  const fansBaseY = 0.44 + shroudT * 1.18 + fansT * 0.92;
  built.fansGroup.userData.awPart.basePos.set(0, fansBaseY, 0);
  built.leftFan.position.x = -1.24 - fansT * 0.38;
  built.rightFan.position.x = 1.24 + fansT * 0.38;

  if (!reducedMotion) {
    const fanSpeed = 2.6 + fansT * 3.8;
    built.leftFan.rotation.y = elapsed * fanSpeed;
    built.rightFan.rotation.y = -elapsed * fanSpeed;
  }

  // Step 5: Heatsink & Copper Heatpipes float in mid-layer
  const heatsinkBaseY = 0.14 + heatsinkT * 0.58 + siliconT * 0.16;
  built.heatsinkGroup.userData.awPart.basePos.set(0, heatsinkBaseY, 0);

  // Step 6: Bottom PCB drops while GPU Silicon Core, VRAM chips & VRM Power burst upward
  const pcbBaseY = -0.18 - heatsinkT * 0.28 - siliconT * 0.38;
  built.pcbLayerGroup.userData.awPart.basePos.set(0, pcbBaseY, 0);

  built.gpuCoreGroup.userData.awPart.basePos.set(-0.22, 0.06 + siliconT * 0.72, 0);
  built.vramGroup.userData.awPart.basePos.set(-0.22, 0.05 + siliconT * 0.48, 0);
  built.powerGroup.userData.awPart.basePos.set(1.22, 0.06 + siliconT * 0.42, 0);
  built.backplateGroup.position.y = -0.27 - heatsinkT * 0.35 - siliconT * 0.65;

  // Pulse thin glowing connecting circuit beams during exploded stages
  const beamAlpha = clamp01((shroudT * 0.35 + siliconT * 0.9) * reassemble) * 0.75;
  built.beamMaterials.forEach((mat, idx) => {
    const pulse = reducedMotion ? 1 : 0.72 + Math.sin(elapsed * 3.4 + idx) * 0.28;
    mat.opacity = beamAlpha * pulse;
  });
}
