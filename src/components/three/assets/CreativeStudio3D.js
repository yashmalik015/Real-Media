import * as THREE from 'three';
import { createCodeScreenTexture } from './textures.js';

/**
 * Creative Technology 3D Scene (Orange #FF963D, Purple #9164FF, Cyan #00D5FF, Blue #3478F6, controlled Red #FF174F):
 * - Cinema Camera Body + Coated Optical Anamorphic Lens + Matte Box + Top Handle
 * - Floating Multi-track NLE Video Editing Timeline + Sweeping Playhead
 * - Ergonomic 3D Game Controller with thumbsticks, D-pad & colored action buttons
 */
export function buildCreativeStudioScene({ scene, isMobile }) {
  scene.add(new THREE.AmbientLight(0xdce4f5, 0.7));

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(5, 7, 5);
  scene.add(key);

  const orangeRim = new THREE.PointLight(0xff963d, 6.0, 15, 1.4);
  orangeRim.position.set(-4, 2, 3);
  scene.add(orangeRim);

  const purpleRim = new THREE.PointLight(0x9164ff, 5.5, 15, 1.4);
  purpleRim.position.set(4, -1.5, 2.5);
  scene.add(purpleRim);

  const root = new THREE.Group();
  scene.add(root);

  const cameraMetalMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d212b,
    metalness: 0.84,
    roughness: 0.28,
    clearcoat: 0.35,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd0d8e6,
    metalness: 0.92,
    roughness: 0.2,
  });

  // 1. Cinema Camera Assembly (Left-Center)
  const cinemaCam = new THREE.Group();
  cinemaCam.position.set(-1.35, 0.38, 0.2);
  cinemaCam.rotation.set(0.14, 0.42, -0.05);

  const camBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.88, 1.28), cameraMetalMat);
  cinemaCam.add(camBody);

  // Top carry handle & monitor rail
  const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1.05), silverMat);
  handleBar.position.set(0, 0.62, -0.05);
  const handlePostF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), cameraMetalMat);
  handlePostF.position.set(0, 0.52, 0.35);
  const handlePostB = handlePostF.clone();
  handlePostB.position.z = -0.42;
  cinemaCam.add(handleBar, handlePostF, handlePostB);

  // Tally REC status LED
  const recLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.06, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xff174f })
  );
  recLight.position.set(0.32, 0.36, 0.65);
  cinemaCam.add(recLight);

  // Lens mount + focus gear rings + coated purple/cyan glass element
  const lensBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.38, 0.88, 28),
    cameraMetalMat
  );
  lensBarrel.rotation.x = Math.PI / 2;
  lensBarrel.position.set(0, 0, 1.02);
  cinemaCam.add(lensBarrel);

  const goldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.37, 0.02, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0xff963d, metalness: 0.9, roughness: 0.2 })
  );
  goldRing.position.set(0, 0, 0.82);
  cinemaCam.add(goldRing);

  const frontGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 16, 0, Math.PI * 2, 0, 0.6),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.1,
      roughness: 0.05,
      transmission: 0.72,
      ior: 1.52,
      clearcoat: 1,
    })
  );
  frontGlass.rotation.x = Math.PI / 2;
  frontGlass.position.set(0, 0, 1.24);
  cinemaCam.add(frontGlass);

  // Matte box sunshade
  const matteBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.72, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x11141a, metalness: 0.5, roughness: 0.5 })
  );
  matteBox.position.set(0, 0, 1.52);
  cinemaCam.add(matteBox);

  root.add(cinemaCam);

  // 2. Floating Video Editing / VFX Timeline Panel (Upper Right)
  const timelineGroup = new THREE.Group();
  timelineGroup.position.set(1.15, 0.65, -0.35);
  timelineGroup.rotation.set(0.08, -0.32, 0.03);

  const timelineTex = createCodeScreenTexture('timeline');
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.48),
    new THREE.MeshBasicMaterial({ map: timelineTex, side: THREE.DoubleSide })
  );
  timelineGroup.add(screen);

  // 3D Playhead scrubbing across screen
  const playhead = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 1.54, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xff963d })
  );
  playhead.position.z = 0.05;
  timelineGroup.add(playhead);
  root.add(timelineGroup);

  // 3. Ergonomic 3D Game Controller (Lower Right Foreground)
  const controller = new THREE.Group();
  controller.position.set(1.05, -0.95, 0.75);
  controller.rotation.set(0.45, -0.25, -0.08);

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0x222633,
    metalness: 0.65,
    roughness: 0.32,
    clearcoat: 0.4,
  });

  const centerBody = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.78), shellMat);
  controller.add(centerBody);

  // Angled left/right ergonomic grips
  [-0.68, 0.68].forEach((x, idx) => {
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.44, 6, 14), shellMat);
    grip.position.set(x, -0.06, 0.28);
    grip.rotation.set(Math.PI / 2.2, 0, idx === 0 ? 0.35 : -0.35);
    controller.add(grip);
  });

  // Analog thumbsticks
  [-0.3, 0.22].forEach((x, idx) => {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.14, 16), silverMat);
    stick.position.set(x, 0.18, idx === 0 ? -0.1 : 0.16);
    controller.add(stick);
  });

  // ABXY Colored Gaming Action Buttons (Blue, Purple, Orange, Red)
  const btnColors = [0x3478f6, 0x9164ff, 0xff963d, 0xff174f];
  const btnOffsets = [
    [0, -0.14],
    [0.14, 0],
    [-0.14, 0],
    [0, 0.14],
  ];
  btnOffsets.forEach(([bx, bz], i) => {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.06, 12),
      new THREE.MeshBasicMaterial({ color: btnColors[i] })
    );
    btn.position.set(0.44 + bx, 0.14, -0.12 + bz);
    controller.add(btn);
  });

  // Center Touchpad Light Strip (Cyan + Purple)
  const padStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.03, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x11151f, metalness: 0.4, roughness: 0.5 })
  );
  padStrip.position.set(0, 0.13, -0.18);
  const padGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.02, 0.03),
    new THREE.MeshBasicMaterial({ color: 0x9164ff })
  );
  padGlow.position.set(0, 0.145, -0.3);
  controller.add(padStrip, padGlow);

  root.add(controller);

  return { root, cinemaCam, timelineGroup, playhead, controller, isMobile };
}

export function tickCreativeStudioScene({ elapsed, pointer, camera, built, reducedMotion }) {
  if (!built?.root) return;

  camera.position.set(pointer.x * 0.4, 0.15 + pointer.y * 0.3, built.isMobile ? 8.6 : 6.7);
  camera.lookAt(0, 0, 0);

  if (reducedMotion) return;

  built.cinemaCam.position.y = 0.38 + Math.sin(elapsed * 0.75) * 0.08;
  built.cinemaCam.rotation.y = 0.42 + Math.sin(elapsed * 0.4) * 0.08;

  built.timelineGroup.position.y = 0.65 + Math.cos(elapsed * 0.7) * 0.07;
  built.playhead.position.x = Math.sin(elapsed * 0.9) * 0.95;

  built.controller.position.y = -0.95 + Math.sin(elapsed * 1.1) * 0.09;
  built.controller.rotation.z = -0.08 + Math.sin(elapsed * 0.6) * 0.06;
}
