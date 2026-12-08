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
 * Generates a balanced studio environment map (silver overhead key, electric blue fill,
 * subtle cyan/violet rim) so metals, brushed aluminum, silicon, and lenses show crisp
 * specular highlights without washing everything in a single hue.
 */
export function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x07090e);

  const overheadSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 8),
    new THREE.MeshBasicMaterial({ color: 0xf0f4ff, side: THREE.DoubleSide })
  );
  overheadSoftbox.position.set(4, 8, 5);
  overheadSoftbox.lookAt(0, 0, 0);
  envScene.add(overheadSoftbox);

  const cyanRim = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 5),
    new THREE.MeshBasicMaterial({ color: 0x38b6ff, side: THREE.DoubleSide })
  );
  cyanRim.position.set(-7, 2.5, -5);
  cyanRim.lookAt(0, 0, 0);
  envScene.add(cyanRim);

  const violetRim = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 5),
    new THREE.MeshBasicMaterial({ color: 0x8f66ff, side: THREE.DoubleSide })
  );
  violetRim.position.set(6, -3, -6);
  violetRim.lookAt(0, 0, 0);
  envScene.add(violetRim);

  const groundFill = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 10),
    new THREE.MeshBasicMaterial({ color: 0x1d2332, side: THREE.DoubleSide })
  );
  groundFill.position.set(0, -7, 3);
  groundFill.lookAt(0, 0, 0);
  envScene.add(groundFill);

  const envRT = pmrem.fromScene(envScene, 0.04);
  overheadSoftbox.geometry.dispose();
  overheadSoftbox.material.dispose();
  cyanRim.geometry.dispose();
  cyanRim.material.dispose();
  violetRim.geometry.dispose();
  violetRim.material.dispose();
  groundFill.geometry.dispose();
  groundFill.material.dispose();
  pmrem.dispose();

  return envRT;
}
