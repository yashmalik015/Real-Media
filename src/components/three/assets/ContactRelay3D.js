import * as THREE from 'three';
import { createDataConduit } from './MicrochipAssembly3D.js';
import { computeCenterToExplode, tagInteractivePart } from '../threeUtils.js';

/**
 * Interactive Project Initiation Signal Relay (/contact):
 * - Precision Metallic Receiver Dish / Polygonal Telemetry Core
 * - 4 Incoming Colored Briefing Streams converging into execution
 */
export function buildContactRelayScene({ scene, isMobile, alignRight = true }) {
  scene.add(new THREE.AmbientLight(0xdce6fa, 0.78));

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 7, 5);
  scene.add(key);

  const cyanLight = new THREE.PointLight(0x00d5ff, 6.2, 16, 1.4);
  cyanLight.position.set(-3, 2, 3);
  scene.add(cyanLight);

  const root = new THREE.Group();
  root.position.set(0, 0, 0);
  scene.add(root);

  const relayGroup = new THREE.Group();
  root.add(relayGroup);

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x262c3a,
    metalness: 0.9,
    roughness: 0.22,
    clearcoat: 0.5,
  });

  // Tilted octagonal signal receiver ring + prism core
  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.045, 12, 8),
    frameMat
  );
  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.03, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0x00d5ff })
  );
  const corePrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.48, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0x3478f6,
      emissive: 0x00d5ff,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.2,
    })
  );
  relayGroup.add(ringOuter, ringInner, corePrism);

  tagInteractivePart(corePrism, {
    partId: 'contact-core',
    label: 'SIGNAL PRISM',
    spec: 'Brief Dispatch Intake Node',
    accent: '#00D5FF',
    separateOffset: [0, 0.28, 0.68],
  });
  tagInteractivePart(ringOuter, {
    partId: 'contact-outer',
    label: 'TELEMETRY RECEIVER',
    spec: 'Multi-Channel Project Sync',
    accent: '#3478F6',
    separateOffset: [0, 0.18, 0.55],
  });

  const streamColors = [0x00d5ff, 0x3478f6, 0x45d483, 0xff963d];
  const conduits = [
    [[-2.2, 1.2, -0.4], [-1.0, 0.6, 0], [0, 0, 0]],
    [[2.1, 1.1, 0.3], [1.0, 0.5, 0.2], [0, 0, 0]],
    [[-2.0, -1.1, 0.5], [-0.9, -0.5, 0.2], [0, 0, 0]],
    [[2.2, -1.0, -0.3], [1.0, -0.4, -0.1], [0, 0, 0]],
  ].map((pts, idx) => {
    const c = createDataConduit(pts, { color: streamColors[idx], radius: 0.014 });
    root.add(c.tube, c.pulse);
    return { ...c, speed: 0.42 + idx * 0.04, offset: idx * 0.25 };
  });

  const annotations = [
    {
      id: 'ct-ann-core',
      partId: 'contact-core',
      label: 'BRIEF RECEIVER',
      sublabel: '24H ARCHITECTURAL DISPATCH',
      target: corePrism,
      align: 'left',
      elbowX: -44,
      elbowY: -36,
      armLength: 56,
      accent: '#00D5FF',
    },
    {
      id: 'ct-ann-ring',
      partId: 'contact-outer',
      label: 'SIGNAL UPLINK',
      sublabel: 'DIRECT ENGINEERING HANDOFF',
      target: ringOuter,
      align: 'right',
      elbowX: 44,
      elbowY: 32,
      armLength: 56,
      accent: '#3478F6',
    },
  ];

  return { root, relayGroup, ringOuter, ringInner, corePrism, conduits, annotations, isMobile, alignRight };
}

export function tickContactRelayScene({ elapsed, pointer, scrollProgress = 0, camera, built, reducedMotion }) {
  if (!built?.root) return;

  const choreo = computeCenterToExplode(scrollProgress, {
    isMobile: built.isMobile,
    shiftDir: built.alignRight ? 1 : 0,
    shiftAmount: 1.68,
    restScale: 1.12,
    explodedScale: 0.92,
    mobileScale: 0.86,
    baseZ: 8.2,
    explodedZ: 10.0,
    mobileZ: 10.6,
  });

  const ex = choreo.explode;
  built.root.position.set(choreo.rootX, 0, 0);
  built.root.scale.setScalar(choreo.scale);
  built.root.rotation.set(0, -0.1 + ex * 0.35, 0);

  camera.position.set(pointer.x * 0.38, 0.2 + pointer.y * 0.26, choreo.camZ);
  camera.lookAt(0, 0, 0);

  if (reducedMotion) return;

  built.ringOuter.userData.awPart.basePos.set(0, 0, -ex * 0.52);
  built.ringOuter.rotation.z = elapsed * 0.22 + ex * 0.5;
  built.ringOuter.rotation.x = Math.sin(elapsed * 0.4) * 0.25;
  built.ringInner.rotation.z = -elapsed * 0.35;
  built.ringInner.position.z = ex * 0.22;
  built.corePrism.userData.awPart.basePos.set(0, 0, ex * 0.72);
  built.corePrism.rotation.y = elapsed * 0.55;

  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });
}
