import * as THREE from 'three';
import { createCodeScreenTexture } from './textures.js';

/**
 * Creative Technology Studio Rig (Section 05 + /work):
 * - Cinema Camera Body + Coated Optical Anamorphic Lens + Matte Box
 * - Studio LED Softbox Light Panel with 4 barn doors
 * - 3 Z-Stacked VFX Compositing Layers (Footage -> Alpha/Depth -> Grade)
 * - Floating Multi-track Video Editing Timeline + Sweeping Playhead
 * - Ergonomic 3D Game Controller
 */
export function buildCreativeStudioScene({ scene, isMobile, alignLeft = true }) {
  scene.add(new THREE.AmbientLight(0xdce4f5, 0.72));

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(5, 7, 5);
  scene.add(key);

  const orangeRim = new THREE.PointLight(0xff963d, 6.8, 18, 1.4);
  orangeRim.position.set(-4, 2.2, 3);
  scene.add(orangeRim);

  const purpleRim = new THREE.PointLight(0x9164ff, 6.0, 17, 1.4);
  purpleRim.position.set(4, -1.5, 2.5);
  scene.add(purpleRim);

  const root = new THREE.Group();
  root.position.set(isMobile ? 0 : alignLeft ? -1.45 : 0, isMobile ? 0.1 : -0.05, 0);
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

  // 1. Cinema Camera Assembly
  const cinemaCam = new THREE.Group();
  cinemaCam.position.set(-1.35, 0.25, 0.4);
  cinemaCam.rotation.set(0.14, 0.42, -0.05);

  cinemaCam.add(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.88, 1.28), cameraMetalMat));

  const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1.05), silverMat);
  handleBar.position.set(0, 0.62, -0.05);
  const handlePostF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), cameraMetalMat);
  handlePostF.position.set(0, 0.52, 0.35);
  const handlePostB = handlePostF.clone();
  handlePostB.position.z = -0.42;
  cinemaCam.add(handleBar, handlePostF, handlePostB);

  const recLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.06, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xff174f })
  );
  recLight.position.set(0.32, 0.36, 0.65);
  cinemaCam.add(recLight);

  const lensBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.38, 0.88, 28),
    cameraMetalMat
  );
  lensBarrel.rotation.x = Math.PI / 2;
  lensBarrel.position.set(0, 0, 1.02);
  cinemaCam.add(lensBarrel);

  const orangeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.37, 0.022, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0xff963d, metalness: 0.9, roughness: 0.2 })
  );
  orangeRing.position.set(0, 0, 0.82);
  cinemaCam.add(orangeRing);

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

  const matteBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.72, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x11141a, metalness: 0.5, roughness: 0.5 })
  );
  matteBox.position.set(0, 0, 1.52);
  cinemaCam.add(matteBox);
  root.add(cinemaCam);

  // 2. Studio LED Key Light Panel with Barn Doors (Upper Left/Back)
  const studioLight = new THREE.Group();
  studioLight.position.set(-1.75, 1.52, -0.75);
  studioLight.rotation.set(0.35, 0.55, 0.1);
  const lightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 0.12), cameraMetalMat);
  const diffuser = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.52),
    new THREE.MeshBasicMaterial({ color: 0xffcf99 })
  );
  diffuser.position.z = 0.065;
  studioLight.add(lightFrame, diffuser);
  root.add(studioLight);

  // 3. Multi-Layer Z-Stacked VFX Compositing Planes (Upper Right)
  const vfxLayers = [];
  const vfxColors = [0xff963d, 0x9164ff, 0x00d5ff];
  const vfxTex = createCodeScreenTexture('vfx-pass');

  for (let i = 0; i < 3; i++) {
    const layer = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.08),
      new THREE.MeshBasicMaterial({
        map: i === 2 ? vfxTex : undefined,
        color: i === 2 ? 0xffffff : vfxColors[i],
        transparent: true,
        opacity: i === 2 ? 0.88 : 0.18,
        side: THREE.DoubleSide,
      })
    );
    const base = new THREE.Vector3(1.12 + i * 0.14, 0.85 - i * 0.06, -0.65 + i * 0.28);
    layer.position.copy(base);
    layer.rotation.set(0.08, -0.34, 0.02);
    root.add(layer);
    vfxLayers.push({ mesh: layer, basePos: base, idx: i });
  }

  // 4. Video Editing NLE Timeline Screen + Playhead (Center Right)
  const timelineGroup = new THREE.Group();
  timelineGroup.position.set(1.25, -0.18, -0.25);
  timelineGroup.rotation.set(0.06, -0.3, 0.02);

  const timelineTex = createCodeScreenTexture('timeline');
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.25, 1.38),
    new THREE.MeshBasicMaterial({ map: timelineTex, side: THREE.DoubleSide })
  );
  timelineGroup.add(screen);

  const playhead = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 1.44, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xff963d })
  );
  playhead.position.z = 0.05;
  timelineGroup.add(playhead);
  root.add(timelineGroup);

  // 5. Ergonomic 3D Game Controller (Lower Foreground)
  const controller = new THREE.Group();
  controller.position.set(0.65, -1.18, 0.85);
  controller.rotation.set(0.42, -0.24, -0.06);

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0x222633,
    metalness: 0.65,
    roughness: 0.32,
    clearcoat: 0.4,
  });
  controller.add(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.78), shellMat));

  [-0.68, 0.68].forEach((x, idx) => {
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.44, 6, 14), shellMat);
    grip.position.set(x, -0.06, 0.28);
    grip.rotation.set(Math.PI / 2.2, 0, idx === 0 ? 0.35 : -0.35);
    controller.add(grip);
  });

  [-0.3, 0.22].forEach((x, idx) => {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.14, 16), silverMat);
    stick.position.set(x, 0.18, idx === 0 ? -0.1 : 0.16);
    controller.add(stick);
  });

  const btnColors = [0x3478f6, 0x9164ff, 0xff963d, 0xff174f];
  const btnOffsets = [[0, -0.14], [0.14, 0], [-0.14, 0], [0, 0.14]];
  btnOffsets.forEach(([bx, bz], i) => {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.06, 12),
      new THREE.MeshBasicMaterial({ color: btnColors[i] })
    );
    btn.position.set(0.44 + bx, 0.14, -0.12 + bz);
    controller.add(btn);
  });
  root.add(controller);

  return { root, cinemaCam, studioLight, vfxLayers, timelineGroup, playhead, controller, isMobile, alignLeft };
}

export function tickCreativeStudioScene({ elapsed, pointer, scrollProgress = 0, camera, built, reducedMotion }) {
  if (!built?.root) return;

  const shift = Math.max(0, Math.min(1, (scrollProgress - 0.28) * 1.2));
  camera.position.set(pointer.x * 0.42, 0.2 + pointer.y * 0.28, (built.isMobile ? 9.2 : 8.0) - shift * 0.7);
  camera.lookAt(built.isMobile ? 0 : built.alignLeft ? -0.55 : 0, 0, 0);

  if (reducedMotion) return;

  built.cinemaCam.position.y = 0.25 + Math.sin(elapsed * 0.75) * 0.08;
  built.cinemaCam.rotation.y = 0.42 + Math.sin(elapsed * 0.42) * 0.1 + shift * 0.16;

  built.vfxLayers.forEach((v) => {
    v.mesh.position.z = v.basePos.z + shift * v.idx * 0.22;
    v.mesh.position.y = v.basePos.y + Math.sin(elapsed * 0.8 + v.idx) * 0.05;
  });

  built.timelineGroup.position.y = -0.18 + Math.cos(elapsed * 0.7) * 0.06;
  built.playhead.position.x = Math.sin(elapsed * 0.9) * 0.92;
  built.controller.position.y = -1.18 + Math.sin(elapsed * 1.1) * 0.08;
}
