import * as THREE from 'three';
import { createGeometry, createMaterial, uTime } from './shared';

const RING_COUNT = 300;
const RING_RADIUS = 14;
const RING_TILT = 1.3;
const ringPositions = new Float32Array(RING_COUNT * 3);
const ringSizes = new Float32Array(RING_COUNT);
const ringAngles = new Float32Array(RING_COUNT);
const ringRadii = new Float32Array(RING_COUNT);
const ringSpeeds = new Float32Array(RING_COUNT);

for (let i = 0; i < RING_COUNT; i++) {
  ringAngles[i] = Math.random() * Math.PI * 2;
  ringRadii[i] = RING_RADIUS + (Math.random() - 0.5) * 4;
  ringSpeeds[i] = 0.15 + Math.random() * 0.1;
  ringSizes[i] = Math.random() * 3 + 1;
}

const ringGeometry = createGeometry(ringPositions, { size: ringSizes });

const ringMaterial = createMaterial({
  vertexShader: `
    attribute float size;
    varying float vAlpha;
    void main() {
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * (30.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
      vAlpha = smoothstep(0.0, 1.0, size / 4.0) * 0.8;
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord - vec2(0.5));
      if (d > 0.5) discard;
      float glow = 1.0 - smoothstep(0.0, 0.45, d);
      gl_FragColor = vec4(0.796, 0.651, 0.969, glow * vAlpha);
    }
  `,
});

export const ring = new THREE.Points(ringGeometry, ringMaterial);
ring.rotation.z = 0.2;
ring.position.z = -10;

const haloMaterial = createMaterial({
  uniforms: { uTime },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    uniform float uTime;
    void main() {
      float d = length(vUv - vec2(0.5));
      float pulse = 0.95 + sin(uTime * 0.4) * 0.05;
      float glow = exp(-d * 8.0) * 0.15 * pulse;
      if (d > 0.45) discard;
      gl_FragColor = vec4(0.796, 0.651, 0.969, glow);
    }
  `,
});

export const halo = new THREE.Mesh(
  new THREE.PlaneGeometry(25, 25),
  haloMaterial,
);
halo.position.z = -20;

export function spinRing(elapsed: number) {
  for (let i = 0; i < RING_COUNT; i++) {
    const angle = ringAngles[i] + elapsed * ringSpeeds[i];
    const radius = ringRadii[i] + Math.sin(elapsed * 0.5 + i) * 0.3;
    ringPositions[i * 3] = Math.cos(angle) * radius;
    ringPositions[i * 3 + 1] = Math.sin(angle) * radius;
    ringPositions[i * 3 + 2] = Math.sin(angle * 2 + elapsed * 0.3) * 1.5;
  }
  ringGeometry.attributes.position.needsUpdate = true;
}

function placeAt(
  object: THREE.Object3D,
  camera: THREE.PerspectiveCamera,
  { left, top, width, height }: DOMRect,
) {
  const distance = camera.position.z - object.position.z;
  const viewHeight =
    2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const unitsPerPixel = viewHeight / window.innerHeight;
  object.position.x =
    (left + width / 2 - window.innerWidth / 2) * unitsPerPixel;
  object.position.y =
    (window.innerHeight / 2 - top - height / 2) * unitsPerPixel;
  return { distance, unitsPerPixel };
}

const moon = document.getElementById('moon');

export function followMoon(camera: THREE.PerspectiveCamera) {
  if (!moon) return;
  const rect = moon.getBoundingClientRect();
  placeAt(halo, camera, rect);
  const { distance, unitsPerPixel } = placeAt(ring, camera, rect);
  ring.rotation.x = RING_TILT + Math.atan2(ring.position.y, distance);
  ring.scale.setScalar((rect.width * 2 * unitsPerPixel) / RING_RADIUS);
}
