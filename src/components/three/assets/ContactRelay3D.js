import * as THREE from 'three';
import { createDataConduit } from './MicrochipAssembly3D.js';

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
  root.position.set(isMobile ? 0 : alignRight ? 1.45 : 0, 0, 0);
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

  return { root, relayGroup, ringOuter, ringInner, corePrism, conduits, isMobile, alignRight };
}

export function tickContactRelayScene({ elapsed, pointer, camera, built, reducedMotion }) {
  if (!built?.root) return;

  camera.position.set(pointer.x * 0.4, 0.2 + pointer.y * 0.28, built.isMobile ? 8.8 : 7.4);
  camera.lookAt(built.isMobile ? 0 : built.alignRight ? 0.55 : 0, 0, 0);

  if (reducedMotion) return;

  built.ringOuter.rotation.z = elapsed * 0.22;
  built.ringOuter.rotation.x = Math.sin(elapsed * 0.4) * 0.25;
  built.ringInner.rotation.z = -elapsed * 0.35;
  built.corePrism.rotation.y = elapsed * 0.55;

  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });
}
