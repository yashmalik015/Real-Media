import * as THREE from 'three';
import { createCodeScreenTexture } from './textures.js';
import { createSmartphoneMockup } from './SoftwareArchitecture3D.js';
import { createDataConduit } from './MicrochipAssembly3D.js';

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
  root.position.set(isMobile ? 0 : alignRight ? 1.45 : 0, isMobile ? 0.1 : -0.05, 0);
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

  return { root, winCRM, winOS, winAI, mobileApp, cubes, conduits, isMobile, alignRight };
}

export function tickProductsShowcaseScene({ elapsed, pointer, scrollProgress = 0, camera, built, reducedMotion }) {
  if (!built?.root) return;

  const spread = Math.max(0, Math.min(1, (scrollProgress - 0.3) * 1.2));
  camera.position.set(pointer.x * 0.45, 0.22 + pointer.y * 0.3, (built.isMobile ? 9.2 : 8.1) - spread * 0.8);
  camera.lookAt(built.isMobile ? 0 : built.alignRight ? 0.65 : 0, 0, 0);

  if (reducedMotion) return;

  built.winCRM.position.y = 0.25 + Math.sin(elapsed * 0.75) * 0.06;
  built.winOS.position.y = -0.52 + Math.cos(elapsed * 0.82) * 0.07;
  built.winAI.position.y = 1.05 + Math.sin(elapsed * 0.68 + 1.2) * 0.08;
  built.mobileApp.position.y = -0.68 + Math.cos(elapsed * 0.9) * 0.08;

  built.cubes.forEach((c) => {
    const t = elapsed + c.phase;
    c.mesh.position.y = c.basePos.y + Math.sin(t * 1.1) * 0.1;
    c.mesh.rotation.x = t * 0.5;
    c.mesh.rotation.y = t * 0.65;
  });

  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });
}
