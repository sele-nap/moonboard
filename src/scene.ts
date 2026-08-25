import * as THREE from 'three';

const canvas = document.getElementById('bg') as HTMLCanvasElement | null;
if (!canvas) throw new Error('Canvas element #bg not found');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: true,
});
renderer.setPixelRatio(1);
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  200,
);
camera.position.z = 50;

const STAR_COUNT = 400;
const starPositions = new Float32Array(STAR_COUNT * 3);
const starSizes = new Float32Array(STAR_COUNT);

for (let i = 0; i < STAR_COUNT; i++) {
  starPositions[i * 3] = (Math.random() - 0.5) * 120;
  starPositions[i * 3 + 1] = (Math.random() - 0.5) * 80;
  starPositions[i * 3 + 2] = (Math.random() - 0.5) * 60 - 20;
  starSizes[i] = Math.random() * 2 + 0.5;
}

const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute(
  'position',
  new THREE.BufferAttribute(starPositions, 3),
);
starGeometry.setAttribute('size', new THREE.BufferAttribute(starSizes, 1));

const starMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    attribute float size;
    uniform float uTime;
    varying float vAlpha;
    void main() {
      vec3 pos = position;
      pos.x += sin(uTime * 0.1 + position.y * 0.3) * 0.3;
      pos.y += cos(uTime * 0.08 + position.x * 0.2) * 0.2;
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = size * (15.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
      float twinkle = sin(uTime * 1.5 + position.x * 10.0) * 0.3 + 0.7;
      vAlpha = smoothstep(0.0, 0.5, size / 2.5) * 0.5 * twinkle;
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

const starPoints = new THREE.Points(starGeometry, starMaterial);
scene.add(starPoints);

const RING_COUNT = 300;
const ringPositions = new Float32Array(RING_COUNT * 3);
const ringSizes = new Float32Array(RING_COUNT);
const ringAngles = new Float32Array(RING_COUNT);
const ringRadii = new Float32Array(RING_COUNT);
const ringSpeeds = new Float32Array(RING_COUNT);

for (let i = 0; i < RING_COUNT; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 12 + Math.random() * 4;
  ringAngles[i] = angle;
  ringRadii[i] = radius;
  ringSpeeds[i] = 0.15 + Math.random() * 0.1;
  ringPositions[i * 3] = Math.cos(angle) * radius;
  ringPositions[i * 3 + 1] = Math.sin(angle) * radius;
  ringPositions[i * 3 + 2] = (Math.random() - 0.5) * 2;
  ringSizes[i] = Math.random() * 3 + 1;
}

const ringGeometry = new THREE.BufferGeometry();
ringGeometry.setAttribute(
  'position',
  new THREE.BufferAttribute(ringPositions, 3),
);
ringGeometry.setAttribute('size', new THREE.BufferAttribute(ringSizes, 1));

const ringMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    attribute float size;
    uniform float uTime;
    varying float vAlpha;
    varying float vSize;
    void main() {
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * (30.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
      vSize = size;
      vAlpha = smoothstep(0.0, 1.0, size / 4.0) * 0.8;
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    varying float vSize;
    void main() {
      float d = length(gl_PointCoord - vec2(0.5));
      if (d > 0.5) discard;
      float glow = 1.0 - smoothstep(0.0, 0.45, d);
      gl_FragColor = vec4(0.796, 0.651, 0.969, glow * vAlpha);
    }
  `,
});

const ringPoints = new THREE.Points(ringGeometry, ringMaterial);
ringPoints.rotation.x = 1.3;
ringPoints.rotation.z = 0.2;
ringPoints.position.y = 5;
ringPoints.position.z = -10;
scene.add(ringPoints);

const haloGeometry = new THREE.PlaneGeometry(25, 25);
const haloMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uTime: { value: 0 } },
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

const halo = new THREE.Mesh(haloGeometry, haloMaterial);
halo.position.y = 4;
halo.position.z = -20;
scene.add(halo);

const mouse = { x: 0, y: 0 };
const smoothMouse = { x: 0, y: 0 };

function onMouseMove(e: MouseEvent) {
  mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
  mouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

document.addEventListener('mousemove', onMouseMove);
window.addEventListener('resize', onResize);

const clock = new THREE.Clock();
let animationId: number;

function animate() {
  animationId = requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();

  starMaterial.uniforms.uTime.value = elapsed;
  ringMaterial.uniforms.uTime.value = elapsed;
  haloMaterial.uniforms.uTime.value = elapsed;

  const ringPos = ringGeometry.attributes.position.array as Float32Array;
  for (let i = 0; i < RING_COUNT; i++) {
    const angle = ringAngles[i] + elapsed * ringSpeeds[i];
    const radius = ringRadii[i] + Math.sin(elapsed * 0.5 + i) * 0.3;
    ringPos[i * 3] = Math.cos(angle) * radius;
    ringPos[i * 3 + 1] = Math.sin(angle) * radius;
    ringPos[i * 3 + 2] = Math.sin(angle * 2 + elapsed * 0.3) * 1.5;
  }
  ringGeometry.attributes.position.needsUpdate = true;

  smoothMouse.x += (mouse.x - smoothMouse.x) * 0.03;
  smoothMouse.y += (mouse.y - smoothMouse.y) * 0.03;
  scene.rotation.y = smoothMouse.x * 0.08;
  scene.rotation.x = smoothMouse.y * 0.05;

  renderer.render(scene, camera);
}

function cleanup() {
  cancelAnimationFrame(animationId);
  document.removeEventListener('mousemove', onMouseMove);
  window.removeEventListener('resize', onResize);

  starGeometry.dispose();
  starMaterial.dispose();
  ringGeometry.dispose();
  ringMaterial.dispose();
  haloGeometry.dispose();
  haloMaterial.dispose();

  scene.remove(starPoints);
  scene.remove(ringPoints);
  scene.remove(halo);

  renderer.dispose();
}

export function initScene() {
  animate();
  return cleanup;
}
