import * as THREE from '../vendor/three/three.module.js';

const cube = new THREE.BoxGeometry();
const bevelShapes = new Map();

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

export function beveledBox(parent, material, width, height, depth, x, y, z, radius) {
  const key = [width, height, depth, radius].join(':');
  let geometry = bevelShapes.get(key);
  if (!geometry) {
    const shape = new THREE.Shape();
    const insetX = width / 2 - radius;
    const insetY = height / 2 - radius;
    const insetDepth = depth - 2 * radius;
    shape.moveTo(-insetX, -insetY);
    shape.lineTo(insetX, -insetY);
    shape.lineTo(insetX, insetY);
    shape.lineTo(-insetX, insetY);
    shape.closePath();
    geometry = new THREE.ExtrudeGeometry(shape, {
      depth: insetDepth, bevelThickness: radius, bevelSize: radius, bevelSegments: 2,
    });
    geometry.translate(0, 0, -insetDepth / 2);
    bevelShapes.set(key, geometry);
  }
  return place(parent, new THREE.Mesh(geometry, material), x, y, z);
}

export function plane(parent, material, width, height, x, y, z) {
  return place(parent, new THREE.Mesh(new THREE.PlaneGeometry(width, height), material), x, y, z);
}
