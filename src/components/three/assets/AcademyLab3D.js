import * as THREE from 'three';
import { createCodeScreenTexture } from './textures.js';

/**
 * Academy Interactive Coding Environment 3D Scene (Cyan #00D5FF, Green #45D483, Purple #9164FF):
 * - CNC Graphite Mechanical Keyboard with multi-row instanced sculpted keycaps
 * - Dual Floating Glass IDE & Execution Output Displays
 */
export function buildAcademyLabScene({ scene, isMobile }) {
  scene.add(new THREE.AmbientLight(0xdce6fa, 0.7));

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 7, 5);
  scene.add(key);

  const cyanLight = new THREE.PointLight(0x00d5ff, 6.0, 15, 1.4);
  cyanLight.position.set(-3.5, 2.2, 3);
  scene.add(cyanLight);

  const greenLight = new THREE.PointLight(0x45d483, 4.5, 14, 1.4);
  greenLight.position.set(3.2, -1.5, 3);
  scene.add(greenLight);

  const root = new THREE.Group();
  scene.add(root);

  // 1. Floating Main IDE Code Display (Upper Center)
  const ideScreen = new THREE.Group();
  ideScreen.position.set(-0.25, 0.72, -0.3);
  ideScreen.rotation.set(0.08, 0.16, 0);

  const ideGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 1.72, 0.06),
    new THREE.MeshPhysicalMaterial({
      color: 0x00d5ff,
      metalness: 0.15,
      roughness: 0.12,
      transparent: true,
      opacity: 0.2,
    })
  );
  const ideTex = createCodeScreenTexture('academy');
  const ideFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.62, 1.58),
    new THREE.MeshBasicMaterial({ map: ideTex })
  );
  ideFace.position.z = 0.036;
  ideScreen.add(ideGlass, ideFace);
  root.add(ideScreen);

  // 2. Floating Mentor / Project Build Terminal Card (Right Side)
  const outputCard = new THREE.Group();
  outputCard.position.set(1.68, 0.35, 0.35);
  outputCard.rotation.set(0.1, -0.35, -0.02);

  const cardBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 1.25, 0.06),
    new THREE.MeshPhysicalMaterial({
      color: 0x202736,
      metalness: 0.8,
      roughness: 0.25,
    })
  );
  const cardStripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.08, 0.07),
    new THREE.MeshBasicMaterial({ color: 0x45d483 })
  );
  cardStripe.position.y = 0.45;
  outputCard.add(cardBody, cardStripe);
  root.add(outputCard);

  // 3. CNC Aluminum Mechanical Keyboard (Foreground Tilted)
  const keyboard = new THREE.Group();
  keyboard.position.set(0.1, -0.98, 0.72);
  keyboard.rotation.set(0.56, -0.18, 0.06);

  const caseMat = new THREE.MeshPhysicalMaterial({
    color: 0x242a38,
    metalness: 0.9,
    roughness: 0.24,
    clearcoat: 0.45,
  });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.18, 1.15), caseMat);
  keyboard.add(chassis);

  const underglow = new THREE.Mesh(
    new THREE.BoxGeometry(2.96, 0.03, 1.06),
    new THREE.MeshBasicMaterial({ color: 0x00d5ff })
  );
  underglow.position.y = -0.085;
  keyboard.add(underglow);

  // 4 rows x 12 columns of instanced keycaps with accent Esc/Enter caps
  const keyGeo = new THREE.BoxGeometry(0.18, 0.1, 0.18);
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.18,
    roughness: 0.45,
  });
  const rows = 4;
  const cols = 12;
  const keyMesh = new THREE.InstancedMesh(keyGeo, keyMat, rows * cols);
  const dummy = new THREE.Object3D();
  const cDark = new THREE.Color(0x161a24);
  const cCyan = new THREE.Color(0x00d5ff);
  const cGreen = new THREE.Color(0x45d483);
  const cPurple = new THREE.Color(0x9164ff);

  let kIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dummy.position.set(-1.26 + c * 0.228, 0.13, -0.34 + r * 0.225);
      dummy.updateMatrix();
      keyMesh.setMatrixAt(kIdx, dummy.matrix);

      if (r === 0 && c === 0) keyMesh.setColorAt(kIdx, cCyan);
      else if (r === 2 && c === cols - 1) keyMesh.setColorAt(kIdx, cGreen);
      else if (r === 3 && c >= 4 && c <= 7) keyMesh.setColorAt(kIdx, cPurple);
      else keyMesh.setColorAt(kIdx, cDark);

      kIdx++;
    }
  }
  keyMesh.instanceMatrix.needsUpdate = true;
  if (keyMesh.instanceColor) keyMesh.instanceColor.needsUpdate = true;
  keyboard.add(keyMesh);

  root.add(keyboard);

  return { root, ideScreen, outputCard, keyboard, isMobile };
}

export function tickAcademyLabScene({ elapsed, pointer, camera, built, reducedMotion }) {
  if (!built?.root) return;

  camera.position.set(pointer.x * 0.35, 0.2 + pointer.y * 0.25, built.isMobile ? 8.6 : 6.8);
  camera.lookAt(0, 0, 0);

  if (reducedMotion) return;

  built.ideScreen.position.y = 0.72 + Math.sin(elapsed * 0.7) * 0.06;
  built.outputCard.position.y = 0.35 + Math.cos(elapsed * 0.9) * 0.08;
  built.keyboard.position.y = -0.98 + Math.sin(elapsed * 0.85) * 0.06;
  built.keyboard.rotation.y = -0.18 + Math.sin(elapsed * 0.38) * 0.06;
}
