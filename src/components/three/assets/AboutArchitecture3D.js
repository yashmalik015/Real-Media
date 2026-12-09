import * as THREE from 'three';
import { computeCenterToExplode, tagInteractivePart } from '../threeUtils.js';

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
  root.position.set(0, -0.05, 0);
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
  const divisionNames = ['SOLUTIONS', 'AI & AUTOMATION', 'PRODUCTS', 'CREATIVE TECH', 'ACADEMY'];
  const divisionHex = ['#3478F6', '#9164FF', '#45D483', '#FF963D', '#00D5FF'];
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
    tagInteractivePart(pillar, {
      partId: `about-pillar-${i}`,
      label: `PILLAR // ${divisionNames[i]}`,
      spec: 'Assets Weber Core Division',
      accent: divisionHex[i],
      separateOffset: [Math.cos(a) * 0.45, 0.42, Math.sin(a) * 0.45],
    });
    pillars.push({ mesh: pillar, baseX: Math.cos(a) * 1.65, baseY: -0.85 + h / 2, baseZ: Math.sin(a) * 1.65, phase: i * 1.1 });
  }

  const annotations = [
    {
      id: 'about-ann-0',
      partId: 'about-pillar-0',
      label: 'TECH SOLUTIONS',
      sublabel: 'FULL-STACK & CLOUD',
      target: pillars[0].mesh,
      align: 'right',
      elbowX: 44,
      elbowY: -36,
      armLength: 56,
      accent: '#3478F6',
    },
    {
      id: 'about-ann-1',
      partId: 'about-pillar-1',
      label: 'AI SYSTEMS',
      sublabel: 'AUTONOMOUS WORKFLOWS',
      target: pillars[1].mesh,
      align: 'left',
      elbowX: -44,
      elbowY: -34,
      armLength: 56,
      accent: '#9164FF',
    },
    {
      id: 'about-ann-4',
      partId: 'about-pillar-4',
      label: 'ACADEMY LAB',
      sublabel: 'TECHNOLOGY EDUCATION',
      target: pillars[4].mesh,
      align: 'right',
      elbowX: 42,
      elbowY: 36,
      armLength: 56,
      accent: '#00D5FF',
      hideOnMobile: true,
    },
  ];

  return { root, compassGroup, pillars, annotations, isMobile, alignRight };
}

export function tickAboutArchitectureScene({ elapsed, pointer, scrollProgress = 0, camera, built, reducedMotion }) {
  if (!built?.root) return;

  const choreo = computeCenterToExplode(scrollProgress, {
    isMobile: built.isMobile,
    shiftDir: built.alignRight ? 1 : 0,
    shiftAmount: 1.68,
    restScale: 1.12,
    explodedScale: 0.92,
    mobileScale: 0.86,
    baseZ: 8.4,
    explodedZ: 10.2,
    mobileZ: 10.8,
  });

  const ex = choreo.explode;
  built.root.position.set(choreo.rootX, -0.05, 0);
  built.root.scale.setScalar(choreo.scale);
  built.root.rotation.set(0, 0, 0);

  camera.position.set(pointer.x * 0.4, 0.32 + pointer.y * 0.26, choreo.camZ);
  camera.lookAt(0, 0, 0);

  if (reducedMotion) return;

  built.compassGroup.rotation.y = elapsed * 0.22 + ex * 0.85;
  built.pillars.forEach((p, idx) => {
    const radialScale = 1 + ex * 0.38;
    p.mesh.userData.awPart.basePos.set(
      p.baseX * radialScale,
      p.baseY + ex * (0.28 + idx * 0.08) + Math.sin(elapsed * 0.95 + p.phase) * 0.08,
      p.baseZ * radialScale
    );
  });
}
