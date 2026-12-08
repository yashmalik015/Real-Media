import * as THREE from 'three';

export function isWebGLAvailable() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Generates a lightweight procedural studio environment map using PMREMGenerator
 * so metallic chips, pins, and glass surfaces have realistic specular reflections
 * without downloading external HDRI files.
 */
export function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x060608);

  const keyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 6),
    new THREE.MeshBasicMaterial({ color: 0xe8edf5, side: THREE.DoubleSide })
  );
  keyPanel.position.set(6, 7, 5);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 4),
    new THREE.MeshBasicMaterial({ color: 0xff174f, side: THREE.DoubleSide })
  );
  rimPanel.position.set(-7, 2, -6);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  const fillPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 8),
    new THREE.MeshBasicMaterial({ color: 0x202430, side: THREE.DoubleSide })
  );
  fillPanel.position.set(0, -6, 4);
  fillPanel.lookAt(0, 0, 0);
  envScene.add(fillPanel);

  const envRT = pmrem.fromScene(envScene, 0.04);
  keyPanel.geometry.dispose();
  keyPanel.material.dispose();
  rimPanel.geometry.dispose();
  rimPanel.material.dispose();
  fillPanel.geometry.dispose();
  fillPanel.material.dispose();
  pmrem.dispose();

  return envRT;
}
