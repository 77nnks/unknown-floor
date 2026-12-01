import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, plane, standard } from './geometry.js';
import { signTexture } from './textures.js';

export const MAINTENANCE_ROOM = { z: -3.306, width: 1.08, height: 2.21 };

export function buildMaintenanceRoom(hall, wallX) {
  const room = place(hall, new THREE.Group(), wallX - 0.026, 0, MAINTENANCE_ROOM.z);
  room.rotation.y = Math.PI / 2;
  const wall = standard(0x46615a, { emissive: 0x223a35, emissiveIntensity: 0.40 });
  const floor = standard(0x46504a, { roughness: 0.73 });
  const frame = standard(0x28322d, { metalness: 0.36, roughness: 0.49 });
  const trim = standard(0x8d9d86, { metalness: 0.35, roughness: 0.46 });
  const painted = standard(0x60776b, { roughness: 0.63 });
  const tube = new THREE.MeshBasicMaterial({ color: 0xa4d2b8, toneMapped: false });
  const copper = standard(0x8d7458, { metalness: 0.42, roughness: 0.50 });
  const indicator = new THREE.MeshBasicMaterial({ color: 0xe07946, toneMapped: false });
  const width = 3.99;
  const height = 2.34;
  const depth = 1.49;
  const middle = 1.30;
  box(room, floor, width, 0.074, depth, middle, -0.042, -depth / 2);
  box(room, wall, width, 0.066, depth, middle, height, -depth / 2);
  box(room, wall, width, height, 0.081, middle, height / 2, -depth);
  for (const edge of [-1, 1]) {
    const x = middle + edge * width / 2;
    box(room, wall, 0.083, height, depth, x, height / 2, -depth / 2);
    box(room, frame, 0.029, 0.096, depth, x - edge * 0.051, 0.049, -depth / 2);
  }
  box(room, frame, width, 0.12, 0.041, middle, 0.062, -1.43);
  box(room, frame, width, 0.04, 0.029, middle, 2.18, -1.43);
  for (const x of [0.35, 1.23, 2.18, 3.11]) box(room, frame, 0.039, height, 0.026, x, height / 2, -1.43);

  beveledBox(room, frame, 0.89, 0.096, 0.173, 2.45, 2.205, -0.76, 0.010);
  box(room, tube, 0.77, 0.018, 0.112, 2.45, 2.149, -0.76);
  place(room, new THREE.PointLight(0x80bdaa, 9.4, 3.5, 2), 2.04, 1.98, -0.64);

  const cabinet = place(room, new THREE.Group(), 3.18, 0, -0.86);
  cabinet.rotation.y = -Math.PI / 2;
  beveledBox(cabinet, frame, 0.96, 1.75, 0.34, 0, 0.91, 0, 0.019);
  for (const side of [-1, 1]) {
    const x = side * 0.226;
    beveledBox(cabinet, painted, 0.431, 1.633, 0.042, x, 0.912, 0.187, 0.007);
    box(cabinet, trim, 0.036, 0.166, 0.06, x - side * 0.121, 1.02, 0.23);
    for (let slot = 0; slot < 4; slot += 1) box(cabinet, frame, 0.235, 0.010, 0.011, x, 1.49 + slot * 0.034, 0.218);
    box(cabinet, indicator, 0.033, 0.013, 0.009, x, 1.357, 0.218);
  }
  const badge = signTexture('配電室', 'ELECTRICAL', '#d7cfa7', '#38453b');
  plane(cabinet, standard(0xffffff, { map: badge }), 0.253, 0.063, -0.228, 0.777, 0.216);

  const tubeEnd = new THREE.Vector3(3.17, 2.02, -1.20);
  for (const y of [2.01, 2.12]) {
    const line = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.38, 0.56, -1.38), new THREE.Vector3(0.38, y - 0.19, -1.38),
      new THREE.Vector3(0.57, y, -1.38), new THREE.Vector3(2.98, y, -1.38),
      tubeEnd.clone().setY(y),
    ], false, 'centripetal');
    place(room, new THREE.Mesh(new THREE.TubeGeometry(line, 28, 0.022, 9, false), copper), 0, 0, 0);
  }
}
