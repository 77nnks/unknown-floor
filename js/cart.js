import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { radialTexture } from './textures.js';

export const WHEEL_RADIUS = 0.087;

export function buildCleaningCart(parent) {
  const frame = place(parent, new THREE.Group(), 1.04, 0, -11.55);
  const green = standard(0x45695c, { roughness: 0.53 });
  const steel = standard(0xa2a99d, { metalness: 0.52, roughness: 0.40 });
  const rubber = standard(0x1a221f, { roughness: 0.89 });
  const canvas = standard(0x706249, { roughness: 0.92 });
  const plastic = standard(0xc79b54, { roughness: 0.67 });
  const cloth = standard(0xc6cbb1, { roughness: 0.94 });

  for (const height of [0.21, 0.57]) {
    box(frame, green, 0.53, 0.035, 0.78, 0, height, 0);
    for (const side of [-1, 1]) {
      box(frame, green, 0.024, 0.051, 0.78, side * 0.251, height + 0.035, 0);
    }
  }
  for (const side of [-1, 1]) {
    for (const z of [-0.32, 0.32]) {
      box(frame, steel, 0.031, 0.72, 0.031, side * 0.228, 0.50, z);
    }
    box(frame, steel, 0.037, 0.22, 0.043, side * 0.223, 0.935, -0.325);
  }
  box(frame, rubber, 0.49, 0.047, 0.052, 0, 1.048, -0.325);
  box(frame, plastic, 0.285, 0.235, 0.27, 0.074, 0.704, 0.145);
  box(frame, canvas, 0.318, 0.075, 0.301, 0.071, 0.824, 0.145);
  box(frame, cloth, 0.22, 0.079, 0.28, -0.092, 0.636, -0.157).rotation.y = 0.13;
  box(frame, cloth, 0.33, 0.138, 0.24, 0.007, 0.305, -0.13).rotation.y = -0.12;
  box(frame, canvas, 0.192, 0.025, 0.239, -0.084, 0.693, -0.154);

  const wheels = [];
  const tire = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.057, 16);
  const hub = new THREE.CylinderGeometry(0.044, 0.044, 0.062, 12);
  for (const side of [-1, 1]) {
    for (const z of [-0.295, 0.295]) {
      const wheel = place(frame, new THREE.Group(), side * 0.238, WHEEL_RADIUS, z);
      place(wheel, new THREE.Mesh(tire, rubber), 0, 0, 0).rotation.z = Math.PI / 2;
      place(wheel, new THREE.Mesh(hub, steel), 0, 0, 0).rotation.z = Math.PI / 2;
      box(wheel, green, 0.064, 0.072, 0.015, 0, 0.01, 0.02);
      wheels.push(wheel);
    }
  }
  const shade = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#080e0eb5'], [0.62, '#0a14116a'], [1, '#0a141100']]),
    transparent: true, depthWrite: false,
  });
  plane(frame, shade, 0.86, 1.11, 0, 0.012, 0).rotation.x = -Math.PI / 2;
  frame.visible = false;
  return { frame, wheels };
}
