import * as THREE from '../vendor/three/three.module.js';
import { box, place, standard } from './geometry.js';

export const SERVICE_ROOM = { z: -3.939, width: 1.08, height: 2.21 };

export function buildServiceRoom(hall, wallX) {
  const room = place(hall, new THREE.Group(), wallX, 0, SERVICE_ROOM.z);
  const wall = standard(0x82725a, { emissive: 0x4d3e2c, emissiveIntensity: 0.31 });
  const floor = standard(0x554e41);
  const frame = standard(0x3a332b, { metalness: 0.22, roughness: 0.54 });
  const wood = standard(0x79624a, { emissive: 0x513921, emissiveIntensity: 0.22 });
  const can = standard(0xa27245, { roughness: 0.67 });
  const handle = standard(0xaaa28b, { metalness: 0.30, roughness: 0.44 });
  const bulb = new THREE.MeshBasicMaterial({ color: 0xd2aa71, toneMapped: false });
  const depth = 1.17;
  const width = 1.24;
  const height = 2.28;
  box(room, floor, depth, 0.07, width, depth / 2, -0.039, 0);
  box(room, wall, depth, 0.06, width, depth / 2, height, 0);
  box(room, wall, 0.075, height, width, depth, height / 2, 0);
  for (const side of [-1, 1]) {
    box(room, wall, depth, height, 0.07, depth / 2, height / 2, side * width / 2);
    box(room, frame, depth, 0.13, 0.031, depth / 2, 0.065, side * (width / 2 - 0.04));
  }
  box(room, frame, 0.49, 0.10, 0.12, 0.33, 2.117, -0.535);
  box(room, bulb, 0.39, 0.028, 0.10, 0.33, 2.054, -0.535);

  for (const y of [0.52, 1.23, 1.73]) {
    box(room, wood, 0.83, 0.036, 0.27, 0.55, y, -0.445);
    box(room, frame, 0.83, 0.046, 0.023, 0.55, y - 0.018, -0.301);
  }
  for (const x of [0.18, 0.94]) {
    box(room, frame, 0.03, 1.39, 0.03, x, 1.038, -0.327);
  }
  const bucket = new THREE.CylinderGeometry(0.115, 0.09, 0.217, 14);
  place(room, new THREE.Mesh(bucket, can), 0.298, 0.647, -0.44);
  place(room, new THREE.Mesh(new THREE.CylinderGeometry(0.119, 0.119, 0.024, 14), handle), 0.298, 0.76, -0.44);
  box(room, can, 0.18, 0.145, 0.19, 0.507, 1.321, -0.451);
  box(room, wood, 0.18, 0.143, 0.20, 0.756, 1.818, -0.448);
  room.visible = false;
  return room;
}
