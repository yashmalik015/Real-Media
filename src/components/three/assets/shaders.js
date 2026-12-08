import * as THREE from 'three';

/**
 * Custom GLSL animated topological neural wave floor shader for AI & Spatial scenes.
 * Compositor-friendly vertex wave + subtle fresnel/grid attenuation.
 */
export function createNeuralWaveFloor(colorHexA = '#9164FF', colorHexB = '#00D5FF') {
  const geo = new THREE.PlaneGeometry(14, 14, 48, 48);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorHexA) },
      uColorB: { value: new THREE.Color(colorHexB) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vElev;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave = sin(pos.x * 1.15 + uTime * 1.2) * cos(pos.y * 1.15 - uTime * 0.9) * 0.18;
        pos.z += wave;
        vElev = wave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying float vElev;
      void main() {
        float gx = abs(fract(vUv.x * 24.0 - 0.5) - 0.5) / fwidth(vUv.x * 24.0);
        float gy = abs(fract(vUv.y * 24.0 - 0.5) - 0.5) / fwidth(vUv.y * 24.0);
        float line = 1.0 - min(min(gx, gy), 1.0);
        float radial = 1.0 - smoothstep(0.15, 0.52, distance(vUv, vec2(0.5)));
        vec3 col = mix(uColorA, uColorB, clamp(vElev * 2.8 + 0.5, 0.0, 1.0));
        float alpha = line * radial * 0.38;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -2.1;
  return { mesh, uniforms: mat.uniforms };
}
