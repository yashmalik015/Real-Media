import * as THREE from 'three';

/**
 * Architectural Division Compass Monoliths (/about):
 * - 5 Precision Translucent Glass + Brushed Silver Pillars arranged radially
 *   representing Solutions, AI & Automation, Products, Creative Tech, and Academy
 */
export function buildAboutArchitectureScene({ scene, isMobile, alignRight = true }) {
  scene.add(new THREE.AmbientLight(0xdce6fa, 0.78));

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(5, 8, 5);
  scene.add(key);

  const root = new THREE.Group();
  root.position.set(isMobile ? 0 : alignRight ? 1.45 : 0, -0.1, 0);
  scene.add(root);

  const compassGroup = new THREE.Group();
  compassGroup.rotation.x = 0.28;
  root.add(compassGroup);

  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.035, 12, 64),
    new THREE.MeshStandardMaterial({ color: 0xb8c2d4, metalness: 0.92, roughness: 0.2 })
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = -0.85;
  compassGroup.add(baseRing);

  const divisionColors = [0x3478f6, 0x9164ff, 0x45d483, 0xff963d, 0x00d5ff];
  const pillars = [];

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const h = 1.4 + (i % 3) * 0.42;
    const pillar = new THREE.Group();
    pillar.position.set(Math.cos(a) * 1.65, -0.85 + h / 2, Math.sin(a) * 1.65);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, h, 0.48),
      new THREE.MeshPhysicalMaterial({
        color: divisionColors[i],
        metalness: 0.15,
        roughness: 0.12,
        transparent: true,
        opacity: 0.45,
        clearcoat: 0.85,
      })
    );
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, h * 0.92, 0.18),
      new THREE.MeshBasicMaterial({ color: divisionColors[i] })
    );
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.06, 0.54),
      new THREE.MeshStandardMaterial({ color: 0xd0d8e6, metalness: 0.92, roughness: 0.2 })
    );
    cap.position.y = h / 2 + 0.03;

    pillar.add(glass, core, cap);
    compassGroup.add(pillar);
    pillars.push({ mesh: pillar, baseY: pillar.position.y, phase: i * 1.1 });
  }

  return { root, compassGroup, pillars, isMobile, alignRight };
}

export function tickAboutArchitectureScene({ elapsed, pointer, camera, built, reducedMotion }) {
  if (!built?.root) return;

  camera.position.set(pointer.x * 0.42, 0.35 + pointer.y * 0.28, built.isMobile ? 9.0 : 7.6);
  camera.lookAt(built.isMobile ? 0 : built.alignRight ? 0.6 : 0, 0, 0);

  if (reducedMotion) return;

  built.compassGroup.rotation.y = elapsed * 0.22;
  built.pillars.forEach((p) => {
    p.mesh.position.y = p.baseY + Math.sin(elapsed * 0.95 + p.phase) * 0.08;
  });
}
