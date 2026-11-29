import * as THREE from '../vendor/three/three.module.js';

const cube = new THREE.BoxGeometry();

export function standard(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...options });
}

export function place(parent, object, x, y, z) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

export function box(parent, material, width, height, depth, x, y, z) {
  const mesh = place(parent, new THREE.Mesh(cube, material), x, y, z);
  mesh.scale.set(width, height, depth);
  return mesh;
}

export function plane(parent, material, width, height, x, y, z) {
  return place(parent, new THREE.Mesh(new THREE.PlaneGeometry(width, height), material), x, y, z);
}
