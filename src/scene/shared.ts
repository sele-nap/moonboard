import * as THREE from 'three';

export const uTime = { value: 0 };

export function createMaterial(
  parameters: Pick<
    THREE.ShaderMaterialParameters,
    'uniforms' | 'vertexShader' | 'fragmentShader'
  >,
) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    ...parameters,
  });
}

export function createGeometry(
  positions: Float32Array,
  attributes: Record<string, Float32Array>,
) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  for (const [name, values] of Object.entries(attributes)) {
    geometry.setAttribute(name, new THREE.BufferAttribute(values, 1));
  }
  return geometry;
}
