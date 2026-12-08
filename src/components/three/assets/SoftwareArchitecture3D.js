import * as THREE from 'three';
import { createGlassLaptop, createDataConduit } from './MicrochipAssembly3D.js';
import { createCodeScreenTexture, createMobileScreenTexture } from './textures.js';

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
  root.position.set(isMobile ? 0 : alignRight ? 1.55 : 0, isMobile ? 0.1 : -0.05, 0);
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

  return { root, laptop, appWin, phone, dbGroup, apiHub, conduits, isMobile, alignRight };
}

export function tickSoftwareArchitectureScene({ elapsed, pointer, scrollProgress = 0, camera, built, reducedMotion }) {
  if (!built?.root) return;

  const spread = Math.max(0, Math.min(1, (scrollProgress - 0.3) * 1.3));
  camera.position.set(pointer.x * 0.48, 0.25 + pointer.y * 0.34, (built.isMobile ? 9.2 : 8.0) - spread * 0.85);
  camera.lookAt(built.isMobile ? 0 : built.alignRight ? 0.75 : 0, 0, 0);

  if (reducedMotion) return;

  built.laptop.group.position.y = -0.32 + Math.sin(elapsed * 0.75) * 0.06;
  built.appWin.position.y = 0.88 + Math.cos(elapsed * 0.8) * 0.08 + spread * 0.28;
  built.appWin.rotation.y = -0.38 + Math.sin(elapsed * 0.45) * 0.07;

  built.phone.position.y = -0.45 + Math.sin(elapsed * 0.95 + 1.1) * 0.09;
  built.dbGroup.rotation.y = elapsed * 0.28;
  built.apiHub.rotation.z = elapsed * 0.32;

  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });
}
