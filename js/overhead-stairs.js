import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { signTexture } from './textures.js';

export function buildOverheadStairs(scene) {
  const stairs = place(scene, new THREE.Group(), 0, 3.11, 0);
  const wall = standard(0x393c36, { emissive: 0x282d29, emissiveIntensity: 0.57 });
  const trim = standard(0x706558, { roughness: 0.65, metalness: 0.31 });
  const metal = standard(0x525950, { emissive: 0x232920, emissiveIntensity: 0.43, metalness: 0.30 });
  const rail = standard(0x968265, { roughness: 0.42, metalness: 0.47 });
  box(stairs, wall, 4.54, 5.76, 0.15, 0, 2.85, -3.96);
  box(stairs, wall, 4.54, 5.76, 0.15, 0, 2.85, 3.35);
  box(stairs, wall, 4.55, 0.15, 7.37, 0, 5.73, -0.31);
  for (const side of [-1, 1]) {
    box(stairs, wall, 0.15, 5.76, 7.33, side * 2.245, 2.85, -0.31);
    box(stairs, trim, 0.15, 0.10, 3.45, side * 2.069, 0.048, 1.70);
    for (const y of [0.59, 2.39, 4.19]) {
      box(stairs, trim, 0.045, 0.055, 7.21, side * 2.157, y, -0.29);
    }
  }
  box(stairs, trim, 4.14, 0.083, 0.135, 0, 0.046, 0.026);
  box(stairs, trim, 4.14, 0.083, 0.13, 0, 0.046, 3.34);

  const pipe = new THREE.CylinderGeometry(0.025, 0.025, 1, 8);
  const vertical = new THREE.Vector3(0, 1, 0);
  function bar(x, startY, startZ, endY, endZ, material) {
    const direction = new THREE.Vector3(0, endY - startY, endZ - startZ);
    const beam = place(stairs, new THREE.Mesh(pipe, material), x, (startY + endY) / 2, (startZ + endZ) / 2);
    beam.scale.y = direction.length();
    beam.quaternion.setFromUnitVectors(vertical, direction.normalize());
  }

  const treadWidth = 1.11;
  const steps = 11;
  const rise = 0.177;
  function flight(x, y, z, run) {
    for (let step = 0; step < steps; step += 1) {
      const treadY = y + step * rise;
      const treadZ = z + step * run;
      box(stairs, metal, treadWidth, 0.048, Math.abs(run) + 0.042, x, treadY, treadZ);
      box(stairs, trim, treadWidth - 0.042, 0.027, 0.024, x, treadY + 0.013, treadZ - run * 0.46);
    }
    for (const side of [-1, 1]) {
      const edge = x + side * (treadWidth / 2 - 0.052);
      for (const step of [0, 3, 6, 9, 10]) {
        box(stairs, rail, 0.037, 0.78, 0.041, edge, y + step * rise + 0.41, z + step * run);
      }
      bar(edge, y + 0.79, z, y + 0.79 + (steps - 1) * rise, z + (steps - 1) * run, rail);
      bar(edge, y - 0.028, z, y - 0.028 + (steps - 1) * rise, z + (steps - 1) * run, trim);
    }
  }

  flight(-1.12, 0.23, 1.24, -0.292);
  box(stairs, metal, 3.48, 0.09, 1.07, -0.05, 1.98, -2.18);
  box(stairs, rail, 3.39, 0.047, 0.052, -0.05, 2.76, -2.69);
  for (const x of [-1.64, -0.50, 0.62, 1.62]) box(stairs, rail, 0.046, 0.78, 0.046, x, 2.38, -2.69);
  flight(1.03, 2.15, -1.75, 0.25);
  box(stairs, metal, 3.48, 0.10, 1.09, -0.03, 3.93, 1.25);
  flight(-1.12, 4.08, 0.86, -0.24);

  const bulb = new THREE.MeshBasicMaterial({ color: 0xe9b776, toneMapped: false });
  for (const [x, y, z] of [[-1.82, 1.60, -1.70], [1.75, 3.03, -2.08], [0.84, 4.82, -2.46]]) {
    box(stairs, trim, 0.28, 0.11, 0.10, x, y, z);
    box(stairs, bulb, 0.225, 0.046, 0.079, x, y - 0.011, z + 0.058);
    place(stairs, new THREE.PointLight(0xd99d66, 7.6, 4.75, 2), x, y - 0.07, z + 0.25);
  }
  const sign = new THREE.MeshBasicMaterial({
    map: signTexture('非常階段', 'STAIRS', '#e6d1ac', '#5e4a35'), toneMapped: false,
  });
  plane(stairs, sign, 0.65, 0.23, 0.46, 2.56, -3.87);
  stairs.visible = false;
  return stairs;
}
