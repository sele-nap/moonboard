import * as THREE from 'three';
import { sky } from '../sky';
import { createGeometry, createMaterial, uTime } from './shared';
import { uStars } from './stars';

const PRECIPITATION_HEIGHT = 90;

function createPrecipitation(
  count: number,
  verticesPerDrop: number,
  speed: number,
) {
  const total = count * verticesPerDrop;
  const positions = new Float32Array(total * 3);
  const speeds = new Float32Array(total);
  const tails = new Float32Array(total);
  for (let i = 0; i < count; i++) {
    const position = [
      (Math.random() - 0.5) * 140,
      Math.random() * PRECIPITATION_HEIGHT,
      Math.random() * 40 - 20,
    ];
    const dropSpeed = speed * (0.7 + Math.random() * 0.6);
    for (let vertex = 0; vertex < verticesPerDrop; vertex++) {
      const index = i * verticesPerDrop + vertex;
      positions.set(position, index * 3);
      speeds[index] = dropSpeed;
      tails[index] = vertex;
    }
  }
  return createGeometry(positions, { speed: speeds, tail: tails });
}

const FALL = `
  attribute float speed;
  uniform float uTime;
  float fall() {
    float height = ${PRECIPITATION_HEIGHT.toFixed(1)};
    return mod(position.y - uTime * speed, height) - height * 0.5;
  }
`;

const uRain = { value: 0 };
const rain = new THREE.LineSegments(
  createPrecipitation(350, 2, 55),
  createMaterial({
    uniforms: { uTime, uOpacity: uRain },
    vertexShader: `
      ${FALL}
      attribute float tail;
      varying float vAlpha;
      void main() {
        vec3 pos = vec3(position.x + tail * 0.15, fall() + tail * 2.0, position.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        vAlpha = 1.0 - tail;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(0.72, 0.8, 0.96, vAlpha * uOpacity * 0.45);
      }
    `,
  }),
);

const uSnow = { value: 0 };
const snow = new THREE.Points(
  createPrecipitation(350, 1, 4),
  createMaterial({
    uniforms: { uTime, uOpacity: uSnow },
    vertexShader: `
      ${FALL}
      void main() {
        float sway = sin(uTime * 0.6 + position.y) * 1.2;
        vec4 mvPosition = modelViewMatrix * vec4(position.x + sway, fall(), position.z, 1.0);
        gl_PointSize = speed * 40.0 / -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        gl_FragColor = vec4(0.93, 0.94, 1.0, smoothstep(0.5, 0.1, d) * uOpacity * 0.6);
      }
    `,
  }),
);

const uFog = { value: 0 };
const fog = new THREE.Mesh(
  new THREE.PlaneGeometry(260, 90),
  createMaterial({
    uniforms: { uTime, uOpacity: uFog },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = smoothstep(0.0, 1.0, fract(p));
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      void main() {
        vec2 p = vec2(vUv.x * 9.0 + uTime * 0.05, vUv.y * 5.0);
        float mist = noise(p) * 0.65 + noise(p * 2.1 - uTime * 0.03) * 0.35;
        gl_FragColor = vec4(0.75, 0.78, 0.9, smoothstep(0.15, 0.95, mist) * uOpacity * 0.14);
      }
    `,
  }),
);
fog.position.z = -15;

const effects = [
  { name: 'rain', object: rain, opacity: uRain },
  { name: 'snow', object: snow, opacity: uSnow },
  { name: 'fog', object: fog, opacity: uFog },
] as const;

export const weatherObjects = effects.map(({ object }) => object);
for (const object of weatherObjects) object.frustumCulled = false;

export function followSky(speed: number) {
  const ease = (uniform: { value: number }, target: number) => {
    uniform.value += (target - uniform.value) * speed;
  };
  ease(uStars, (1 - sky.daylight * 0.8) * (1 - sky.clouds * 0.5));
  for (const { name, object, opacity } of effects) {
    ease(opacity, sky[name]);
    object.visible = opacity.value > 0.01;
  }
}
