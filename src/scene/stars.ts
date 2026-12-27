import * as THREE from 'three';
import { createGeometry, createMaterial, uTime } from './shared';

export const uStars = { value: 1 };

const STAR_COUNT = 400;
const positions = new Float32Array(STAR_COUNT * 3);
const sizes = new Float32Array(STAR_COUNT);

for (let i = 0; i < STAR_COUNT; i++) {
  positions[i * 3] = (Math.random() - 0.5) * 120;
  positions[i * 3 + 1] = (Math.random() - 0.5) * 80;
  positions[i * 3 + 2] = (Math.random() - 0.5) * 60 - 20;
  sizes[i] = Math.random() * 2 + 0.5;
}

const geometry = createGeometry(positions, { size: sizes });

const material = createMaterial({
  uniforms: { uTime, uStars },
  vertexShader: `
    attribute float size;
    uniform float uTime;
    uniform float uStars;
    varying float vAlpha;
    void main() {
      vec3 pos = position;
      pos.x += sin(uTime * 0.1 + position.y * 0.3) * 0.3;
      pos.y += cos(uTime * 0.08 + position.x * 0.2) * 0.2;
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = size * (15.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
      float twinkle = sin(uTime * 1.5 + position.x * 10.0) * 0.3 + 0.7;
      vAlpha = smoothstep(0.0, 0.5, size / 2.5) * 0.5 * twinkle * uStars;
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord - vec2(0.5));
      if (d > 0.5) discard;
      float glow = 1.0 - smoothstep(0.0, 0.5, d);
      gl_FragColor = vec4(0.85, 0.82, 0.95, glow * vAlpha);
    }
  `,
});

export const stars = new THREE.Points(geometry, material);
