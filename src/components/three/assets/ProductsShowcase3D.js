import * as THREE from 'three';
import { createCodeScreenTexture } from './textures.js';
import { createSmartphoneMockup } from './SoftwareArchitecture3D.js';
import { createDataConduit } from './MicrochipAssembly3D.js';
import { computeCenterToExplode, tagInteractivePart } from '../threeUtils.js';

/**
 * Proprietary Software Products 3D Showcase (Section 04 + /products):
 * - 3 Angled Translucent SaaS Application Interface Windows (CRM, Analytics, AI Studio)
 * - Orbiting 3D Smartphone Product Companion
 * - Docking Software Module Blocks assembling radially
 */
export function buildProductsShowcaseScene({ scene, isMobile, alignRight = true }) {
  scene.add(new THREE.AmbientLight(0xdce6fa, 0.78));

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 7, 5);
  scene.add(key);

  const greenLight = new THREE.PointLight(0x45d483, 5.5, 16, 1.4);
  greenLight.position.set(-3, 2, 3);
  scene.add(greenLight);

  const purpleLight = new THREE.PointLight(0x9164ff, 5.5, 16, 1.4);
  purpleLight.position.set(3.5, -1.5, 3);
  scene.add(purpleLight);

  const root = new THREE.Group();
  root.position.set(0, -0.05, 0);
  scene.add(root);

  const makeWindow = (variant, w, h, borderHex) => {
    const g = new THREE.Group();
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.05),
      new THREE.MeshPhysicalMaterial({ color: borderHex, transparent: true, opacity: 0.22, roughness: 0.15 })
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.1, h - 0.1),
      new THREE.MeshBasicMaterial({ map: createCodeScreenTexture(variant) })
    );
    screen.position.z = 0.03;
    g.add(back, screen);
    return g;
  };

  // Primary CRM Window
  const winCRM = makeWindow('crm', 2.45, 1.54, 0x3478f6);
  winCRM.position.set(-0.25, 0.25, 0.35);
  winCRM.rotation.set(0.06, -0.24, 0);
  root.add(winCRM);

  // Secondary Business OS Analytics Window
  const winOS = makeWindow('analytics', 2.05, 1.3, 0x45d483);
  winOS.position.set(1.38, -0.52, -0.55);
  winOS.rotation.set(0.12, -0.45, -0.04);
  root.add(winOS);

  // Tertiary Weber AI Studio Window
  const winAI = makeWindow('software', 1.85, 1.18, 0x9164ff);
  winAI.position.set(-1.32, 1.05, -0.75);
  winAI.rotation.set(0.14, 0.28, 0.03);
  root.add(winAI);

  // Companion Product Phone
  const mobileApp = createSmartphoneMockup({ scale: isMobile ? 0.72 : 0.86, accentHex: '#45D483', label: 'AW SUITE' });
  mobileApp.position.set(-1.62, -0.68, 0.75);
  mobileApp.rotation.set(-0.08, 0.38, -0.06);
  root.add(mobileApp);

  // Docking Software Module Cubes
  const cubes = [];
  const cubeCols = [0x3478f6, 0x45d483, 0x9164ff, 0xff963d];
  const cubePos = [
    [1.65, 1.15, 0.2],
    [2.05, 0.35, -0.15],
    [-2.05, 0.18, 0.35],
    [0.2, -1.25, 0.65],
  ];
  cubePos.forEach((p, idx) => {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.32),
      new THREE.MeshPhysicalMaterial({
        color: 0x222938,
        emissive: cubeCols[idx],
        emissiveIntensity: 0.45,
        metalness: 0.85,
        roughness: 0.25,
      })
    );
    c.position.set(...p);
    root.add(c);
    cubes.push({ mesh: c, basePos: new THREE.Vector3(...p), phase: idx * 1.4 });
  });

  const conduits = [
    createDataConduit([[-1.32, 1.05, -0.75], [-0.7, 0.65, -0.2], [-0.25, 0.25, 0.35]], { color: 0x9164ff }),
    createDataConduit([[1.38, -0.52, -0.55], [0.55, -0.1, -0.1], [-0.25, 0.25, 0.35]], { color: 0x45d483 }),
    createDataConduit([[-1.62, -0.68, 0.75], [-0.95, -0.25, 0.55], [-0.25, 0.25, 0.35]], { color: 0x3478f6 }),
  ].map((c, idx) => {
    root.add(c.tube, c.pulse);
    return { ...c, speed: 0.35 + idx * 0.05, offset: idx * 0.25 };
  });

  tagInteractivePart(winCRM, {
    partId: 'prod-crm',
    label: 'AW CRM CLOUD',
    spec: 'Pipeline & Tenant Isolation',
    accent: '#3478F6',
    separateOffset: [0, 0.28, 0.75],
  });
  tagInteractivePart(winOS, {
    partId: 'prod-os',
    label: 'STUDIO WORKBENCH OS',
    spec: 'Project & Invoicing Engine',
    accent: '#45D483',
    separateOffset: [0.35, 0.22, 0.75],
  });
  tagInteractivePart(winAI, {
    partId: 'prod-ai',
    label: 'AI COPILOT RUNTIME',
    spec: 'Workflow Agent Console',
    accent: '#9164FF',
    separateOffset: [-0.35, 0.35, 0.75],
  });
  tagInteractivePart(mobileApp, {
    partId: 'prod-mobile',
    label: 'MOBILE COMPANION',
    spec: 'Real-Time Sync Client',
    accent: '#45D483',
    separateOffset: [-0.35, 0.18, 0.8],
  });

  const annotations = [
    {
      id: 'prod-ann-crm',
      partId: 'prod-crm',
      label: 'AW CRM SUITE',
      sublabel: 'PIPELINE // LEAD INTELLIGENCE',
      target: winCRM,
      align: 'right',
      elbowX: 44,
      elbowY: -58,
      armLength: 48,
      accent: '#3478F6',
    },
    {
      id: 'prod-ann-os',
      partId: 'prod-os',
      label: 'STUDIO OS',
      sublabel: 'ANALYTICS // RUNTIME CONTROL',
      target: winOS,
      align: 'right',
      elbowX: 42,
      elbowY: 36,
      armLength: 52,
      accent: '#45D483',
    },
    {
      id: 'prod-ann-ai',
      partId: 'prod-ai',
      label: 'COPILOT ENGINE',
      sublabel: 'AUTONOMOUS WORKFLOWS',
      target: winAI,
      align: 'left',
      elbowX: -40,
      elbowY: -30,
      armLength: 56,
      accent: '#9164FF',
      hideOnMobile: true,
    },
  ];

  return { root, winCRM, winOS, winAI, mobileApp, cubes, conduits, annotations, isMobile, alignRight };
}

export function tickProductsShowcaseScene({ elapsed, pointer, scrollProgress = 0, camera, built, reducedMotion }) {
  if (!built?.root) return;

  const choreo = computeCenterToExplode(scrollProgress, {
    isMobile: built.isMobile,
    shiftDir: built.alignRight ? 1 : 0,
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
  built.root.rotation.set(0, -0.18 + choreo.shiftT * 0.34, 0);

  camera.position.set(pointer.x * 0.42, 0.22 + pointer.y * 0.26, choreo.camZ);
  camera.lookAt(0, 0, 0);

  if (reducedMotion) return;

  built.winCRM.userData.awPart.basePos.set(-0.25, 0.25 + Math.sin(elapsed * 0.75) * 0.06, 0.35 + ex * 0.72);
  built.winOS.userData.awPart.basePos.set(1.38 + ex * 0.65, -0.52 + Math.cos(elapsed * 0.82) * 0.07 - ex * 0.25, -0.55 - ex * 0.32);
  built.winAI.userData.awPart.basePos.set(-1.32 - ex * 0.58, 1.05 + Math.sin(elapsed * 0.68 + 1.2) * 0.08 + ex * 0.42, -0.75);
  built.mobileApp.userData.awPart.basePos.set(-1.62 - ex * 0.55, -0.68 + Math.cos(elapsed * 0.9) * 0.08 - ex * 0.2, 0.75 + ex * 0.55);

  built.cubes.forEach((c) => {
    const t = elapsed + c.phase;
    c.mesh.position.set(
      c.basePos.x * (1 + ex * 0.32),
      c.basePos.y * (1 + ex * 0.25) + Math.sin(t * 1.1) * 0.1,
      c.basePos.z * (1 + ex * 0.35)
    );
    c.mesh.rotation.x = t * 0.5;
    c.mesh.rotation.y = t * 0.65;
  });

  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });
}
