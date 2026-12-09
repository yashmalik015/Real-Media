import * as THREE from 'three';
import { createCodeScreenTexture, createBookCoverTexture } from './textures.js';
import { createDataConduit } from './MicrochipAssembly3D.js';
import { computeCenterToExplode, tagInteractivePart } from '../threeUtils.js';

/**
 * Academy Developer Workstation 3D Scene (Section 06 + /academy):
 * - Dual Curved Monitors displaying live TypeScript/AI Code & Output Analytics
 * - Tilted CNC Graphite Mechanical Keyboard with instanced multi-color keycaps
 * - Stacked Hardcover Programming & Engineering Reference Books
 * - Floating Syntax Code Cards entering diagonally + Optical Conduits
 */
export function buildAcademyLabScene({ scene, isMobile, alignRight = true }) {
  scene.add(new THREE.AmbientLight(0xdce6fa, 0.78));

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 7, 5);
  scene.add(key);

  const cyanLight = new THREE.PointLight(0x00d5ff, 6.5, 17, 1.4);
  cyanLight.position.set(-3.5, 2.2, 3);
  scene.add(cyanLight);

  const greenLight = new THREE.PointLight(0x45d483, 5.2, 16, 1.4);
  greenLight.position.set(3.2, -1.5, 3);
  scene.add(greenLight);

  const purpleLight = new THREE.PointLight(0x9164ff, 4.2, 14, 1.4);
  purpleLight.position.set(0, 3.0, -2.0);
  scene.add(purpleLight);

  const root = new THREE.Group();
  root.position.set(0, -0.05, 0);
  scene.add(root);

  const metalMat = new THREE.MeshPhysicalMaterial({
    color: 0x222735,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.45,
  });

  // 1. Primary Wide Coding Monitor
  const mainMonitor = new THREE.Group();
  mainMonitor.position.set(-0.35, 0.72, -0.35);
  mainMonitor.rotation.set(0.06, 0.16, 0);
  const monFrame = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.56, 0.08), metalMat);
  const monScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.42, 1.44),
    new THREE.MeshBasicMaterial({ map: createCodeScreenTexture('academy') })
  );
  monScreen.position.z = 0.045;
  mainMonitor.add(monFrame, monScreen);
  root.add(mainMonitor);

  // 2. Secondary Vertical Output / Analytics Monitor (Angled Right)
  const subMonitor = new THREE.Group();
  subMonitor.position.set(1.62, 0.52, 0.18);
  subMonitor.rotation.set(0.08, -0.45, 0);
  const subFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.55, 0.07), metalMat);
  const subScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 1.42),
    new THREE.MeshBasicMaterial({ map: createCodeScreenTexture('analytics') })
  );
  subScreen.position.z = 0.04;
  subMonitor.add(subFrame, subScreen);
  root.add(subMonitor);

  // 3. Stacked Technical Programming Books (Left Side)
  const booksGroup = new THREE.Group();
  booksGroup.position.set(-1.95, -0.58, 0.25);
  booksGroup.rotation.set(0.12, 0.48, 0);
  const bookSpecs = [
    { title: 'AI SYSTEMS', color: '#9164FF', y: 0, ry: 0.05 },
    { title: 'FULLSTACK TS', color: '#00D5FF', y: 0.22, ry: -0.08 },
    { title: '3D SHADERS', color: '#45D483', y: 0.44, ry: 0.12 },
  ];
  bookSpecs.forEach((b) => {
    const coverMat = new THREE.MeshStandardMaterial({
      map: createBookCoverTexture(b.title, b.color),
      roughness: 0.55,
      metalness: 0.2,
    });
    const book = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 1.38), coverMat);
    book.position.y = b.y;
    book.rotation.y = b.ry;
    booksGroup.add(book);
  });
  root.add(booksGroup);

  // 4. Floating Glass Code Snippet Panes orbiting Upper/Side Workstation
  const snippetSpecs = [
    { pos: [-2.05, 1.48, -0.15], rot: [0.1, 0.35, -0.05], col: 0x00d5ff, variant: 'software' },
    { pos: [1.95, 1.62, -0.65], rot: [0.12, -0.32, 0.04], col: 0x9164ff, variant: 'hero' },
  ];
  const snippets = snippetSpecs.map((s, idx) => {
    const grp = new THREE.Group();
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.84, 0.04),
      new THREE.MeshPhysicalMaterial({ color: s.col, transparent: true, opacity: 0.22, roughness: 0.15 })
    );
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.26, 0.76),
      new THREE.MeshBasicMaterial({ map: createCodeScreenTexture(s.variant) })
    );
    face.position.z = 0.025;
    grp.add(back, face);
    grp.position.set(...s.pos);
    grp.rotation.set(...s.rot);
    root.add(grp);
    return { mesh: grp, basePos: new THREE.Vector3(...s.pos), phase: idx * 1.5 };
  });

  // 5. CNC Aluminum Mechanical Keyboard (Foreground Tilted)
  const keyboard = new THREE.Group();
  keyboard.position.set(0.15, -0.98, 0.72);
  keyboard.rotation.set(0.54, -0.18, 0.05);
  keyboard.add(new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.18, 1.15), metalMat));

  const underglow = new THREE.Mesh(
    new THREE.BoxGeometry(2.96, 0.03, 1.06),
    new THREE.MeshBasicMaterial({ color: 0x00d5ff })
  );
  underglow.position.y = -0.085;
  keyboard.add(underglow);

  const keyGeo = new THREE.BoxGeometry(0.18, 0.1, 0.18);
  const keyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.18, roughness: 0.45 });
  const rows = 4;
  const cols = 12;
  const keyMesh = new THREE.InstancedMesh(keyGeo, keyMat, rows * cols);
  const dummy = new THREE.Object3D();
  const cDark = new THREE.Color(0x161a24);
  const cCyan = new THREE.Color(0x00d5ff);
  const cGreen = new THREE.Color(0x45d483);
  const cPurple = new THREE.Color(0x9164ff);
  const cOrange = new THREE.Color(0xff963d);

  let kIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dummy.position.set(-1.26 + c * 0.228, 0.13, -0.34 + r * 0.225);
      dummy.updateMatrix();
      keyMesh.setMatrixAt(kIdx, dummy.matrix);

      if (r === 0 && c === 0) keyMesh.setColorAt(kIdx, cCyan);
      else if (r === 2 && c === cols - 1) keyMesh.setColorAt(kIdx, cGreen);
      else if (r === 3 && c >= 4 && c <= 7) keyMesh.setColorAt(kIdx, cPurple);
      else if (r === 0 && c === cols - 1) keyMesh.setColorAt(kIdx, cOrange);
      else keyMesh.setColorAt(kIdx, cDark);

      kIdx++;
    }
  }
  keyMesh.instanceMatrix.needsUpdate = true;
  if (keyMesh.instanceColor) keyMesh.instanceColor.needsUpdate = true;
  keyboard.add(keyMesh);
  root.add(keyboard);

  // 6. Optical Conduits connecting Keyboard & Snippets into Monitors
  const conduits = [
    createDataConduit([[0.15, -0.98, 0.72], [-0.15, -0.1, 0.2], [-0.35, 0.72, -0.35]], { color: 0x00d5ff }),
    createDataConduit([[-2.05, 1.48, -0.15], [-1.15, 1.15, -0.25], [-0.35, 0.72, -0.35]], { color: 0x45d483 }),
    createDataConduit([[1.95, 1.62, -0.65], [1.78, 1.1, -0.2], [1.62, 0.52, 0.18]], { color: 0x9164ff }),
  ].map((c, idx) => {
    root.add(c.tube, c.pulse);
    return { ...c, speed: 0.36 + idx * 0.05, offset: idx * 0.25 };
  });

  tagInteractivePart(mainMonitor, {
    partId: 'acad-main',
    label: 'IDE CODE WORKSPACE',
    spec: 'Live Compiler & AI Mentor',
    accent: '#00D5FF',
    separateOffset: [0, 0.32, 0.65],
  });
  tagInteractivePart(keyboard, {
    partId: 'acad-kbd',
    label: 'CNC KEYBOARD',
    spec: 'Mechanical Lab Controller',
    accent: '#45D483',
    separateOffset: [0, 0.28, 0.75],
  });
  tagInteractivePart(booksGroup, {
    partId: 'acad-books',
    label: 'SYSTEMS CURRICULUM',
    spec: 'Structured Cohort Syllabus',
    accent: '#9164FF',
    separateOffset: [-0.35, 0.35, 0.65],
  });

  const annotations = [
    {
      id: 'acad-ann-mon',
      partId: 'acad-main',
      label: 'FULL-STACK IDE',
      sublabel: 'LIVE TS + AI LABS',
      target: mainMonitor,
      align: 'right',
      elbowX: 34,
      elbowY: -76,
      armLength: 32,
      accent: '#00D5FF',
    },
    {
      id: 'acad-ann-kbd',
      partId: 'acad-kbd',
      label: 'DEVELOPER RIG',
      sublabel: 'HANDS-ON ENGINEERING',
      target: keyboard,
      align: 'right',
      elbowX: 44,
      elbowY: 30,
      armLength: 56,
      accent: '#45D483',
    },
    {
      id: 'acad-ann-books',
      partId: 'acad-books',
      label: 'CURRICULUM ARCHIVE',
      sublabel: 'FUNDAMENTALS TO PRODUCTION',
      target: booksGroup,
      align: 'left',
      elbowX: -40,
      elbowY: 38,
      armLength: 58,
      accent: '#9164FF',
      hideOnMobile: true,
    },
  ];

  return { root, mainMonitor, subMonitor, booksGroup, snippets, keyboard, conduits, annotations, isMobile, alignRight };
}

export function tickAcademyLabScene({ elapsed, pointer, scrollProgress = 0, camera, built, reducedMotion }) {
  if (!built?.root) return;

  const choreo = computeCenterToExplode(scrollProgress, {
    isMobile: built.isMobile,
    shiftDir: built.alignRight ? 1 : -1,
    shiftAmount: 1.72,
    restScale: 1.12,
    explodedScale: 0.92,
    mobileScale: 0.86,
    baseZ: 8.5,
    explodedZ: 10.4,
    mobileZ: 11.0,
  });

  const ex = choreo.explode;
  built.root.position.set(choreo.rootX, -0.05, 0);
  built.root.scale.setScalar(choreo.scale);
  built.root.rotation.set(0, -0.18 + choreo.shiftT * 0.32, 0);

  camera.position.set(pointer.x * 0.4, 0.24 + pointer.y * 0.26, choreo.camZ);
  camera.lookAt(0, 0, 0);

  if (reducedMotion) return;

  built.mainMonitor.userData.awPart.basePos.set(-0.35, 0.72 + ex * 0.42 + Math.sin(elapsed * 0.7) * 0.06, -0.35 + ex * 0.35);
  built.subMonitor.position.set(1.62 + ex * 0.48, 0.52 + ex * 0.24 + Math.cos(elapsed * 0.85) * 0.07, 0.18 + ex * 0.25);
  built.booksGroup.userData.awPart.basePos.set(-1.95 - ex * 0.45, -0.58 + ex * 0.15 + Math.sin(elapsed * 0.65 + 1.0) * 0.05, 0.25 + ex * 0.25);
  built.keyboard.userData.awPart.basePos.set(0.15, -0.98 - ex * 0.25 + Math.sin(elapsed * 0.85) * 0.06, 0.72 + ex * 0.65);
  built.snippets.forEach((s, idx) => {
    const dirX = idx === 0 ? -1 : 1;
    s.mesh.position.set(
      s.basePos.x + dirX * ex * 0.45,
      s.basePos.y + ex * 0.38 + Math.sin(elapsed * 0.9 + s.phase) * 0.09,
      s.basePos.z + ex * 0.3
    );
  });
  built.conduits.forEach((c) => {
    const u = (elapsed * c.speed + c.offset) % 1;
    c.pulse.position.copy(c.curve.getPointAt(u));
  });
}
