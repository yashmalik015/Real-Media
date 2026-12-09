import * as THREE from 'three';
import { createGlassLaptop, createDataConduit } from './MicrochipAssembly3D.js';
import { createCodeScreenTexture, createMobileScreenTexture } from './textures.js';
import { computeCenterToExplode, tagInteractivePart } from '../threeUtils.js';

/**
 * Builds a sleek 3D Mobile Phone mockup (aluminum frame + curved screen interface).
 */
export function createSmartphoneMockup({ scale = 1, accentHex = '#00D5FF', label = 'AW MOBILE' } = {}) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 1.56, 0.08),
    new THREE.MeshPhysicalMaterial({
      color: 0x2a3140,
      metalness: 0.9,
      roughness: 0.22,
      clearcoat: 0.65,
    })
  );
  group.add(body);

  const screenTex = createMobileScreenTexture(accentHex, label);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 1.46),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screen.position.z = 0.044;
  group.add(screen);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Software & Application Engineering 3D World (Section 02 + /solutions):
 * - Open 3D Glass Laptop centerpiece
 * - Assembling Floating Browser Application Windows
 * - Interactive 3D Mobile Application Mockup
 * - Multi-tier Green/Cyan Database Cylinder Stack
 * - Octagonal Electric-Blue API Gateway Hub + Connected Data Streams
 */
export function buildSoftwareArchitectureScene({ scene, isMobile, alignRight = true }) {
  scene.add(new THREE.AmbientLight(0xdce6fa, 0.78));

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(5, 7, 6);
  scene.add(key);

  const blueLight = new THREE.PointLight(0x3478f6, 6.5, 18, 1.4);
  blueLight.position.set(-3, 2.5, 4);
  scene.add(blueLight);

  const cyanLight = new THREE.PointLight(0x00d5ff, 5.5, 16, 1.4);
  cyanLight.position.set(4, -1.5, 3);
  scene.add(cyanLight);

  const root = new THREE.Group();
  root.position.set(0, -0.05, 0);
  scene.add(root);

  const metalMat = new THREE.MeshPhysicalMaterial({
    color: 0x262c3a,
    metalness: 0.88,
    roughness: 0.22,
    clearcoat: 0.5,
  });

  // 1. Centerpiece Open 3D Laptop Running Software Stack
  const laptop = createGlassLaptop({ scale: isMobile ? 0.78 : 0.96, variant: 'software' });
  laptop.group.position.set(-0.25, -0.32, 0.25);
  laptop.group.rotation.set(0.22, -0.34, 0.04);
  root.add(laptop.group);

  // 2. Floating Browser Application Windows assembling from angles
  const appWin = new THREE.Group();
  appWin.position.set(1.25, 0.88, -0.35);
  appWin.rotation.set(0.08, -0.38, -0.03);
  const frameMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 1.38, 0.05),
    new THREE.MeshPhysicalMaterial({ color: 0x3478f6, transparent: true, opacity: 0.25, roughness: 0.15 })
  );
  const winScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.04, 1.26),
    new THREE.MeshBasicMaterial({ map: createCodeScreenTexture('analytics') })
  );
  winScreen.position.z = 0.03;
  appWin.add(frameMesh, winScreen);
  root.add(appWin);

  // 3. 3D Smartphone Mobile App Interface (Right Foreground)
  const phone = createSmartphoneMockup({ scale: isMobile ? 0.82 : 0.96, accentHex: '#00D5FF', label: 'AW APP' });
  phone.position.set(1.85, -0.45, 0.85);
  phone.rotation.set(-0.08, -0.46, 0.06);
  root.add(phone);

  // 4. Multi-Tier Database Cylinder Stack (Bottom Left)
  const dbGroup = new THREE.Group();
  dbGroup.position.set(-1.75, -0.95, 0.35);
  for (let i = 0; i < 3; i++) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.18, 28), metalMat);
    disc.position.y = i * 0.23;
    dbGroup.add(disc);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.018, 10, 36),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0x45d483 : 0x00d5ff })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = i * 0.23;
    dbGroup.add(ring);
  }
  root.add(dbGroup);

  // 5. Octagonal API Gateway Router Node (Top Left)
  const apiHub = new THREE.Group();
  apiHub.position.set(-1.42, 1.25, -0.25);
  const apiCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.22, 8),
    metalMat
  );
  apiCore.rotation.x = Math.PI / 2;
  const apiRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.025, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x3478f6 })
  );
  apiHub.add(apiCore, apiRing);
  root.add(apiHub);

  // Interactive part tags ('window-focus' pop forward on click)
  tagInteractivePart(laptop.group, {
    partId: 'sol-laptop',
    label: 'SYSTEM WORKBENCH',
    spec: 'Full-Stack React + Node Core',
    accent: '#3478F6',
    separateOffset: [0, 0.25, 0.65],
  });
  tagInteractivePart(appWin, {
    partId: 'sol-web',
    label: 'CLOUD FRONTEND',
    spec: 'WebGL & Enterprise Dashboards',
    accent: '#00D5FF',
    separateOffset: [0.3, 0.35, 0.72],
  });
  tagInteractivePart(phone, {
    partId: 'sol-mobile',
    label: 'ANDROID & iOS APP',
    spec: 'Cross-Platform Native Client',
    accent: '#00D5FF',
    separateOffset: [0.45, 0.22, 0.72],
  });
  tagInteractivePart(dbGroup, {
    partId: 'sol-db',
    label: 'MONGODB + REDIS',
    spec: 'Replicated Data Persistence',
    accent: '#45D483',
    separateOffset: [-0.35, 0.38, 0.65],
  });
  tagInteractivePart(apiHub, {
    partId: 'sol-api',
    label: 'API GATEWAY',
    spec: 'REST + WebSocket + Auth',
    accent: '#3478F6',
    separateOffset: [-0.3, 0.42, 0.6],
  });

  // 6. Optical Conduits Linking API -> Laptop -> Browser / Mobile / DB
  const conduits = [
    createDataConduit([[-1.42, 1.25, -0.25], [-0.8, 0.55, 0.1], [-0.25, -0.32, 0.25]], { color: 0x3478f6 }),
    createDataConduit([[-1.75, -0.7, 0.35], [-1.0, -0.5, 0.35], [-0.25, -0.32, 0.25]], { color: 0x45d483 }),
    createDataConduit([[-0.25, -0.32, 0.25], [0.55, 0.35, -0.05], [1.25, 0.88, -0.35]], { color: 0x00d5ff }),
    createDataConduit([[-0.25, -0.32, 0.25], [0.85, -0.4, 0.6], [1.85, -0.45, 0.85]], { color: 0x00d5ff }),
  ].map((c, idx) => {
    root.add(c.tube, c.pulse);
    return { ...c, speed: 0.36 + idx * 0.05, offset: idx * 0.24 };
  });

  const annotations = [
    {
      id: 'sol-ann-api',
      partId: 'sol-api',
      label: 'API GATEWAY',
      sublabel: 'REST // WEBSOCKETS // JWT',
      target: apiHub,
      align: 'right',
      elbowX: 44,
      elbowY: -44,
      armLength: 48,
      accent: '#3478F6',
    },
    {
      id: 'sol-ann-db',
      partId: 'sol-db',
      label: 'CLUSTER DATABASE',
      sublabel: 'PRIMARY + REPLICA NODES',
      target: dbGroup,
      align: 'right',
      elbowX: 42,
      elbowY: 44,
      armLength: 50,
      accent: '#45D483',
      hideOnMobile: true,
    },
    {
      id: 'sol-ann-mob',
      partId: 'sol-mobile',
      label: 'MOBILE RUNTIME',
      sublabel: 'NATIVE iOS + ANDROID',
      target: phone,
      align: 'right',
      elbowX: 44,
      elbowY: 28,
      armLength: 56,
      accent: '#00D5FF',
      hideOnMobile: true,
    },
  ];

  return { root, laptop, appWin, phone, dbGroup, apiHub, conduits, annotations, isMobile, alignRight };
}

export function tickSoftwareArchitectureScene({ elapsed, pointer, scrollProgress = 0, camera, built, reducedMotion }) {
  if (!built?.root) return;

  const choreo = computeCenterToExplode(scrollProgress, {
    isMobile: built.isMobile,
    shiftDir: built.alignRight ? 1 : 0,
    shiftAmount: 1.72,
    restScale: 1.12,
    explodedScale: 0.92,
    mobileScale: 0.86,
    baseZ: 8.4,
    explodedZ: 10.3,
    mobileZ: 10.8,
  });

  const ex = choreo.explode;
  built.root.position.set(choreo.rootX, -0.05, 0);
  built.root.scale.setScalar(choreo.scale);
  built.root.rotation.set(0, -0.22 + choreo.shiftT * 0.34, 0);

  camera.position.set(pointer.x * 0.42, 0.24 + pointer.y * 0.28, choreo.camZ);
  camera.lookAt(0, 0, 0);

  if (reducedMotion) return;

  const floatA = Math.sin(elapsed * 0.75) * 0.06;
  const floatB = Math.cos(elapsed * 0.8) * 0.08;

  // Center laptop opens/floats forward; browser, phone, API, DB burst outward like an exploded diagram
  built.laptop.group.userData.awPart.basePos.set(-0.25, -0.32 + floatA, 0.25 + ex * 0.55);
  built.appWin.userData.awPart.basePos.set(1.25 + ex * 0.65, 0.88 + floatB + ex * 0.55, -0.35 - ex * 0.35);
  built.appWin.rotation.y = -0.38 + Math.sin(elapsed * 0.45) * 0.07 - ex * 0.14;

  built.phone.userData.awPart.basePos.set(1.85 + ex * 0.6, -0.45 + Math.sin(elapsed * 0.95 + 1.1) * 0.09 - ex * 0.25, 0.85 + ex * 0.55);
  built.dbGroup.userData.awPart.basePos.set(-1.75 - ex * 0.62, -0.95 - ex * 0.35, 0.35 + ex * 0.2);
  built.dbGroup.rotation.y = elapsed * 0.28 + ex * 0.8;
  built.apiHub.userData.awPart.basePos.set(-1.42 - ex * 0.58, 1.25 + ex * 0.52, -0.25 + ex * 0.3);
  built.apiHub.rotation.z = elapsed * 0.32 + ex * 0.9;

  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });
}
