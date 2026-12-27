import * as THREE from 'three';
import { onSkyChange } from '../sky';
import { followMoon, halo, ring, spinRing } from './ring';
import { uTime } from './shared';
import { stars } from './stars';
import { followSky, weatherObjects } from './weather';

const canvas = document.getElementById('bg') as HTMLCanvasElement | null;
if (!canvas) throw new Error('Canvas element #bg not found');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: true,
});
renderer.setPixelRatio(1);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
camera.position.z = 50;

const scene = new THREE.Scene();
scene.add(stars, ring, halo, ...weatherObjects);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const timer = new THREE.Timer();
const mouse = new THREE.Vector2();
const smoothMouse = new THREE.Vector2();
let animationId = 0;

function animate(timestamp?: number) {
  if (!reducedMotion.matches) animationId = requestAnimationFrame(animate);

  timer.update(timestamp);
  uTime.value = timer.getElapsed();
  spinRing(uTime.value);

  smoothMouse.lerp(mouse, 0.03);
  scene.rotation.set(smoothMouse.y * 0.05, smoothMouse.x * 0.08, 0);

  followMoon(camera);
  followSky(reducedMotion.matches ? 1 : 0.02);
  renderer.render(scene, camera);
}

function redrawStillFrame() {
  if (reducedMotion.matches) animate();
}

function fitToWindow() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

export function initScene() {
  fitToWindow();
  animate();

  window.addEventListener('resize', () => {
    fitToWindow();
    redrawStillFrame();
  });
  window.addEventListener('scroll', redrawStillFrame);
  onSkyChange(redrawStillFrame);
  const bookmarks = document.getElementById('bookmarks');
  if (bookmarks) new ResizeObserver(redrawStillFrame).observe(bookmarks);

  reducedMotion.addEventListener('change', () => {
    cancelAnimationFrame(animationId);
    animate();
  });
  document.addEventListener('mousemove', (e) => {
    if (reducedMotion.matches) return;
    mouse.set(
      (e.clientX / window.innerWidth - 0.5) * 2,
      -(e.clientY / window.innerHeight - 0.5) * 2,
    );
  });
}
