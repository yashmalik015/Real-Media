import * as THREE from 'three';
import { createCodeScreenTexture, createBookCoverTexture } from './textures.js';
import { createDataConduit } from './MicrochipAssembly3D.js';

const SECTOR_CONFIG = {
  education: { color: 0x00d5ff, hex: '#00D5FF' },
  retail: { color: 0xff963d, hex: '#FF963D' },
  startups: { color: 0x3478f6, hex: '#3478F6' },
  healthcare: { color: 0x45d483, hex: '#45D483' },
  hospitality: { color: 0x9164ff, hex: '#9164FF' },
  'real-estate': { color: 0xff174f, hex: '#FF174F' },
  creators: { color: 0xb56bff, hex: '#B56BFF' },
  'creators-media': { color: 0xb56bff, hex: '#B56BFF' },
};

/**
 * Industry-Specific 3D Environment Switcher (/industries + Homepage Industries):
 * Renders distinct bespoke objects clustered in spatial orbit & smoothly scales/illuminates
 * the selected sector's signature hardware/interface environment:
 * - Education: Digital Classroom Lecture Display + Knowledge Books
 * - Healthcare: Biometric Medical Telemetry Screen + Helical Data Columns
 * - Retail: Smart Commerce Point-of-Sale Kiosk + Product Cubes
 * - Hospitality: Concierge Reservation Display + Keycard Pillars
 * - Startups: Connected Cloud Server Microservices + Growth Vector Display
 */
export function buildIndustriesWorldsScene({ scene, isMobile, alignRight = true }) {
  scene.add(new THREE.AmbientLight(0xdce6fa, 0.78));

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(5, 7, 5);
  scene.add(key);

  const sectorLight = new THREE.PointLight(0x00d5ff, 6.5, 18, 1.4);
  sectorLight.position.set(0, 2, 3);
  scene.add(sectorLight);

  const root = new THREE.Group();
  root.position.set(isMobile ? 0 : alignRight ? 1.35 : 0, 0, 0);
  scene.add(root);

  const metalMat = new THREE.MeshPhysicalMaterial({
    color: 0x202634,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.45,
  });

  const worlds = {};

  // 1. Education World (Classroom Screen + Books)
  const eduGroup = new THREE.Group();
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 1.55),
    new THREE.MeshBasicMaterial({ map: createCodeScreenTexture('academy') })
  );
  eduGroup.add(board);
  const eduBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.22, 1.25),
    new THREE.MeshStandardMaterial({ map: createBookCoverTexture('EDTECH LMS', '#00D5FF') })
  );
  eduBook.position.set(-1.1, -1.05, 0.5);
  eduBook.rotation.y = 0.4;
  eduGroup.add(eduBook);
  root.add(eduGroup);
  worlds.education = eduGroup;

  // 2. Healthcare World (Telemetry Console + Dual Green Biometric Pillars)
  const healthGroup = new THREE.Group();
  const medScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.48),
    new THREE.MeshBasicMaterial({ map: createCodeScreenTexture('analytics') })
  );
  healthGroup.add(medScreen);
  [-1.4, 1.4].forEach((x) => {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 1.65, 16),
      new THREE.MeshStandardMaterial({ color: 0x45d483, metalness: 0.5, roughness: 0.25, emissive: 0x1a5e39 })
    );
    col.position.set(x, -0.1, 0.25);
    healthGroup.add(col);
  });
  root.add(healthGroup);
  worlds.healthcare = healthGroup;

  // 3. Retail World (Smart Commerce Terminal + Floating Product Inventory Cubes)
  const retailGroup = new THREE.Group();
  const kioskStand = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.16), metalMat);
  const kioskScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.6),
    new THREE.MeshBasicMaterial({ map: createCodeScreenTexture('crm') })
  );
  kioskScreen.position.z = 0.09;
  retailGroup.add(kioskStand, kioskScreen);
  [[-1.1, 0.4, 0.3], [1.15, -0.35, 0.4], [1.1, 0.65, -0.2]].forEach(([x, y, z]) => {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.46, 0.46),
      new THREE.MeshStandardMaterial({ color: 0xff963d, metalness: 0.7, roughness: 0.25 })
    );
    box.position.set(x, y, z);
    retailGroup.add(box);
  });
  root.add(retailGroup);
  worlds.retail = retailGroup;

  // 4. Hospitality World (Digital Concierge Display + Room Card Slabs)
  const hospGroup = new THREE.Group();
  const concierge = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.35, 0.08),
    metalMat
  );
  const conciergeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 1.22),
    new THREE.MeshBasicMaterial({ map: createCodeScreenTexture('crm') })
  );
  conciergeFace.position.z = 0.05;
  hospGroup.add(concierge, conciergeFace);
  for (let i = 0; i < 3; i++) {
    const keycard = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.48, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x9164ff, metalness: 0.85, roughness: 0.2 })
    );
    keycard.position.set(-0.9 + i * 0.9, -1.05, 0.35);
    keycard.rotation.x = -0.35;
    hospGroup.add(keycard);
  }
  root.add(hospGroup);
  worlds.hospitality = hospGroup;

  // 5. Startups / Real Estate / Creators Fallback Group (Connected Venture Cluster)
  const startGroup = new THREE.Group();
  const mainHub = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 1.35, 0.08),
    new THREE.MeshPhysicalMaterial({ color: 0x3478f6, transparent: true, opacity: 0.28 })
  );
  const hubScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.02, 1.24),
    new THREE.MeshBasicMaterial({ map: createCodeScreenTexture('software') })
  );
  hubScreen.position.z = 0.05;
  startGroup.add(mainHub, hubScreen);
  const link = createDataConduit([[-1.3, -0.7, 0.4], [0, 0, 0.1], [1.3, 0.7, 0.3]], { color: 0x3478f6 });
  startGroup.add(link.tube, link.pulse);
  root.add(startGroup);
  worlds.startups = startGroup;

  return { root, worlds, sectorLight, isMobile, alignRight };
}

export function tickIndustriesWorldsScene({
  elapsed,
  pointer,
  camera,
  built,
  reducedMotion,
  activeIndustry = 'education',
}) {
  if (!built?.root) return;

  camera.position.set(pointer.x * 0.4, 0.18 + pointer.y * 0.25, built.isMobile ? 8.8 : 7.4);
  camera.lookAt(built.isMobile ? 0 : built.alignRight ? 0.55 : 0, 0, 0);

  const cfg = SECTOR_CONFIG[activeIndustry] || SECTOR_CONFIG.education;
  built.sectorLight.color.setHex(cfg.color);

  const mappedKey = built.worlds[activeIndustry] ? activeIndustry : 'startups';
  Object.entries(built.worlds).forEach(([key, grp]) => {
    const isSelected = key === mappedKey;
    const s = isSelected ? 1 : 0.001;
    grp.visible = grp.scale.x > 0.02 || isSelected;
    grp.scale.lerp(new THREE.Vector3(s, s, s), 0.12);
    if (isSelected && !reducedMotion) {
      grp.position.y = Math.sin(elapsed * 0.85) * 0.08;
      grp.rotation.y = Math.sin(elapsed * 0.45) * 0.18;
    }
  });
}
