import * as THREE from 'three';
import { createDataConduit } from './MicrochipAssembly3D.js';
import { createCodeScreenTexture } from './textures.js';

/**
 * Software Architecture & Cloud Application 3D Scene (Blue / Cyan / Silver / Green DB):
 * - Floating main Glass Application Window built from code fragments
 * - Cloud Server Rack module on left
 * - Multi-tier Database cylinder stack below
 * - Connected REST/WebSocket API nodes
 */
export function buildSoftwareArchitectureScene({ scene, isMobile }) {
  scene.add(new THREE.AmbientLight(0xdce6fa, 0.72));

  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(4, 7, 5);
  scene.add(key);

  const blueLight = new THREE.PointLight(0x3478f6, 6.0, 16, 1.4);
  blueLight.position.set(-3, 2, 3);
  scene.add(blueLight);

  const cyanLight = new THREE.PointLight(0x00d5ff, 5.0, 15, 1.4);
  cyanLight.position.set(3.5, -1.5, 3);
  scene.add(cyanLight);

  const root = new THREE.Group();
  scene.add(root);

  const metalMat = new THREE.MeshPhysicalMaterial({
    color: 0x262c3a,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.5,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd0d8e8,
    metalness: 0.92,
    roughness: 0.2,
  });

  // 1. Floating Application Window (center-right hero panel)
  const appGroup = new THREE.Group();
  appGroup.position.set(0.35, 0.3, 0.35);
  appGroup.rotation.set(0.08, -0.26, 0);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 1.82, 0.08),
    new THREE.MeshPhysicalMaterial({
      color: 0x3478f6,
      metalness: 0.2,
      roughness: 0.15,
      transparent: true,
      opacity: 0.24,
    })
  );
  appGroup.add(frame);

  const screenTex = createCodeScreenTexture('software');
  const screenPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.72, 1.68),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenPlane.position.z = 0.045;
  appGroup.add(screenPlane);
  root.add(appGroup);

  // 2. Cloud Server Blade Rack (Left)
  const rackGroup = new THREE.Group();
  rackGroup.position.set(-1.95, 0.15, -0.25);
  rackGroup.rotation.set(0.1, 0.4, 0);

  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.85, 0.95), metalMat);
  rackGroup.add(rackFrame);

  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.88), silverMat);
    blade.position.set(0, -0.56 + i * 0.38, 0.05);
    rackGroup.add(blade);

    const statusBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.04, 0.04),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00d5ff : 0x3478f6 })
    );
    statusBar.position.set(-0.14, -0.56 + i * 0.38, 0.5);
    rackGroup.add(statusBar);
  }
  root.add(rackGroup);

  // 3. Multi-tier Database Cylinder Stack (Bottom)
  const dbGroup = new THREE.Group();
  dbGroup.position.set(-0.25, -1.28, 0.15);

  for (let i = 0; i < 3; i++) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.19, 28), metalMat);
    disc.position.y = i * 0.25;
    dbGroup.add(disc);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.018, 10, 36),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0x45d483 : 0x00d5ff })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = i * 0.25;
    dbGroup.add(ring);
  }
  root.add(dbGroup);

  // 4. Flying Code Component Modules orbiting right/top
  const modules = [];
  const modPositions = [
    [1.85, 1.15, -0.3],
    [2.05, -0.65, 0.4],
    [-1.15, 1.35, 0.35],
  ];
  const modColors = [0x3478f6, 0x00d5ff, 0x45d483];

  modPositions.forEach((pos, idx) => {
    const mod = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.08), silverMat);
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.05, 0.09),
      new THREE.MeshBasicMaterial({ color: modColors[idx] })
    );
    edge.position.y = 0.18;
    mod.add(slab, edge);
    mod.position.set(...pos);
    mod.rotation.set(0.15, -0.25, 0.05);
    root.add(mod);
    modules.push({ mesh: mod, basePos: new THREE.Vector3(...pos), phase: idx * 1.4 });
  });

  const conduits = [
    createDataConduit([[-1.95, 0.15, -0.25], [-0.9, 0.35, 0.1], [0.35, 0.3, 0.35]], { color: 0x3478f6 }),
    createDataConduit([[-0.25, -1.0, 0.15], [0.1, -0.4, 0.28], [0.35, 0.3, 0.35]], { color: 0x45d483 }),
    createDataConduit([[1.85, 1.15, -0.3], [1.1, 0.8, 0.1], [0.35, 0.3, 0.35]], { color: 0x00d5ff }),
  ].map((c, idx) => {
    root.add(c.tube, c.pulse);
    return { ...c, speed: 0.36 + idx * 0.05, offset: idx * 0.3 };
  });

  return { root, appGroup, rackGroup, dbGroup, modules, conduits, isMobile };
}

export function tickSoftwareArchitectureScene({ elapsed, pointer, camera, built, reducedMotion }) {
  if (!built?.root) return;

  camera.position.set(pointer.x * 0.4, 0.15 + pointer.y * 0.3, built.isMobile ? 8.6 : 6.9);
  camera.lookAt(0, 0, 0);

  if (reducedMotion) return;

  built.appGroup.position.y = 0.3 + Math.sin(elapsed * 0.8) * 0.07;
  built.rackGroup.position.y = 0.15 + Math.cos(elapsed * 0.7) * 0.06;
  built.dbGroup.rotation.y = elapsed * 0.25;

  built.modules.forEach((m) => {
    const t = elapsed + m.phase;
    m.mesh.position.y = m.basePos.y + Math.sin(t * 0.95) * 0.1;
    m.mesh.rotation.y = -0.25 + Math.sin(t * 0.5) * 0.08;
  });

  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });
}
