import * as THREE from 'three';
import { createCodeScreenTexture, createMobileScreenTexture } from './textures.js';
import { createDataConduit } from './MicrochipAssembly3D.js';
import { computeCenterToExplode, tagInteractivePart } from '../threeUtils.js';

/**
 * Dedicated Interactive 3D Display Rig (/work):
 * - Curved Anodized Aluminum Multi-Screen Exhibition Arch
 * - 3 Physical Floating Glass Display Panels + 1 Mobile Client Monitor
 * - Precision Studio Gimbal Mount & Optical Telemetry Conduits
 */
export function buildWorkShowcaseScene({ scene, isMobile, alignRight = true }) {
  scene.add(new THREE.AmbientLight(0xdce6fa, 0.72));

  const key = new THREE.DirectionalLight(0xffffff, 2.25);
  key.position.set(5, 8, 6);
  scene.add(key);

  const rimOrange = new THREE.PointLight(0xff963d, 4.2, 16, 1.4);
  rimOrange.position.set(-3.5, 2.2, 3.2);
  scene.add(rimOrange);

  const rimCyan = new THREE.PointLight(0x00d5ff, 4.0, 16, 1.4);
  rimCyan.position.set(4.0, -1.8, 3.5);
  scene.add(rimCyan);

  const root = new THREE.Group();
  root.position.set(0, 0, 0);
  scene.add(root);

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xbac3d1,
    metalness: 0.9,
    roughness: 0.24,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x161a24,
    metalness: 0.84,
    roughness: 0.3,
  });

  // Semicircular aluminum studio truss ring
  const trussRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.036, 12, 56, Math.PI * 1.15),
    metalMat
  );
  trussRing.rotation.set(0.32, 0, -Math.PI * 0.075);
  trussRing.position.set(0, -0.35, -0.45);
  root.add(trussRing);

  const makeScreenPanel = (variant, w, h, accentHex, pos, rot) => {
    const grp = new THREE.Group();
    grp.position.set(...pos);
    grp.rotation.set(...rot);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.07), chassisMat);
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.02),
      new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.55 })
    );
    trim.position.z = -0.02;

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: createCodeScreenTexture(variant) })
    );
    screen.position.z = 0.04;

    const mountArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 12), metalMat);
    mountArm.rotation.x = Math.PI / 2;
    mountArm.position.z = -0.25;

    grp.add(frame, trim, screen, mountArm);
    root.add(grp);
    return grp;
  };

  const centerRig = makeScreenPanel(
    'crm',
    2.45,
    1.48,
    0x00d5ff,
    [0, 0.22, 0.45],
    [0.06, -0.22, 0]
  );
  const leftRig = makeScreenPanel(
    'software',
    1.78,
    1.12,
    0xff963d,
    [-1.65, 0.72, -0.32],
    [0.08, 0.34, 0.04]
  );
  const rightRig = makeScreenPanel(
    'analytics',
    1.85,
    1.16,
    0x9164ff,
    [1.68, -0.28, -0.25],
    [-0.06, -0.52, -0.03]
  );

  // Foreground Portrait Device Screen
  const phoneRig = new THREE.Group();
  phoneRig.position.set(-1.15, -0.82, 0.92);
  phoneRig.rotation.set(-0.08, 0.35, -0.05);
  const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.48, 0.07), metalMat);
  const pScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 1.38),
    new THREE.MeshBasicMaterial({ map: createMobileScreenTexture('#FF174F', 'AW CASE STUDY') })
  );
  pScreen.position.z = 0.04;
  phoneRig.add(pBody, pScreen);
  root.add(phoneRig);

  tagInteractivePart(centerRig, {
    partId: 'work-center',
    label: 'FLAGSHIP PRODUCTION',
    spec: 'Interactive Client Deployment',
    accent: '#00D5FF',
    separateOffset: [0, 0.25, 0.85],
  });
  tagInteractivePart(leftRig, {
    partId: 'work-left',
    label: 'CREATIVE STUDIO REEL',
    spec: 'Cinema, VFX & Motion Engine',
    accent: '#FF963D',
    separateOffset: [-0.35, 0.35, 0.75],
  });
  tagInteractivePart(rightRig, {
    partId: 'work-right',
    label: 'CLOUD TELEMETRY UI',
    spec: 'Production System Metrics',
    accent: '#9164FF',
    separateOffset: [0.35, 0.25, 0.75],
  });
  tagInteractivePart(phoneRig, {
    partId: 'work-mobile',
    label: 'MOBILE CASE STUDY',
    spec: 'iOS + Android Client Build',
    accent: '#FF174F',
    separateOffset: [-0.25, 0.28, 0.85],
  });

  const conduits = [
    createDataConduit([[-1.65, 0.72, -0.32], [-0.85, 0.45, 0.1], [0, 0.22, 0.45]], { color: 0xff963d }),
    createDataConduit([[1.68, -0.28, -0.25], [0.85, 0.0, 0.12], [0, 0.22, 0.45]], { color: 0x9164ff }),
    createDataConduit([[-1.15, -0.82, 0.92], [-0.55, -0.3, 0.68], [0, 0.22, 0.45]], { color: 0x00d5ff }),
  ].map((c, idx) => {
    root.add(c.tube, c.pulse);
    return { ...c, speed: 0.36 + idx * 0.04, offset: idx * 0.28 };
  });

  const annotations = [
    {
      id: 'work-ann-center',
      partId: 'work-center',
      label: 'EXHIBITION STAGE',
      sublabel: 'DEPLOYED SYSTEMS + REELS',
      target: centerRig,
      align: 'right',
      elbowX: 44,
      elbowY: -40,
      armLength: 56,
      accent: '#00D5FF',
    },
    {
      id: 'work-ann-left',
      partId: 'work-left',
      label: 'MEDIA & VFX REEL',
      sublabel: 'REAL-TIME ENGINE PIPELINE',
      target: leftRig,
      align: 'left',
      elbowX: -42,
      elbowY: -34,
      armLength: 56,
      accent: '#FF963D',
      hideOnMobile: true,
    },
    {
      id: 'work-ann-mob',
      partId: 'work-mobile',
      label: 'CLIENT MOBILE RIG',
      sublabel: 'INTERACTIVE APP BUILD',
      target: phoneRig,
      align: 'left',
      elbowX: -40,
      elbowY: 36,
      armLength: 56,
      accent: '#FF174F',
    },
  ];

  return { root, centerRig, leftRig, rightRig, phoneRig, conduits, annotations, isMobile, alignRight };
}

export function tickWorkShowcaseScene({ elapsed, pointer, scrollProgress = 0, camera, built, reducedMotion }) {
  if (!built?.root) return;

  const choreo = computeCenterToExplode(scrollProgress, {
    isMobile: built.isMobile,
    shiftDir: built.alignRight ? 1 : 0,
    shiftAmount: 1.72,
    restScale: 1.12,
    explodedScale: 0.92,
    mobileScale: 0.86,
    baseZ: 8.5,
    explodedZ: 10.3,
    mobileZ: 10.8,
  });

  const ex = choreo.explode;
  built.root.position.set(choreo.rootX, 0, 0);
  built.root.scale.setScalar(choreo.scale);
  built.root.rotation.set(0, -0.14 + choreo.shiftT * 0.34, 0);

  camera.position.set(pointer.x * 0.4, 0.2 + pointer.y * 0.26, choreo.camZ);
  camera.lookAt(0, 0, 0);

  if (reducedMotion) return;

  built.centerRig.userData.awPart.basePos.set(0, 0.22 + ex * 0.35 + Math.sin(elapsed * 0.72) * 0.06, 0.45 + ex * 0.72);
  built.leftRig.userData.awPart.basePos.set(-1.65 - ex * 0.65, 0.72 + ex * 0.32 + Math.cos(elapsed * 0.8) * 0.07, -0.32);
  built.rightRig.userData.awPart.basePos.set(1.68 + ex * 0.65, -0.28 - ex * 0.2 + Math.sin(elapsed * 0.85) * 0.07, -0.25);
  built.phoneRig.userData.awPart.basePos.set(-1.15 - ex * 0.48, -0.82 - ex * 0.22 + Math.cos(elapsed * 0.92) * 0.07, 0.92 + ex * 0.62);

  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });
}
