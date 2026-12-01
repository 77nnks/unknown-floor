import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, plane, standard } from './geometry.js';
import { signTexture } from './textures.js';

export function buildUndergroundPlatform(opening, wallX, mouth) {
  const group = place(opening, new THREE.Group(), wallX, 0, mouth.near);
  const concrete = standard(0x52645f, { emissive: 0x263b34, emissiveIntensity: 0.58 });
  const steel = standard(0x889990, { metalness: 0.51, roughness: 0.37, emissive: 0x293a33, emissiveIntensity: 0.42 });
  const timber = standard(0x3d4136, { roughness: 0.83, emissive: 0x242b22, emissiveIntensity: 0.43 });
  const dark = standard(0x1d2823, { emissive: 0x19271f, emissiveIntensity: 0.48 });
  const caution = standard(0xa08546, { emissive: 0x633c12, emissiveIntensity: 0.34 });
  const cold = new THREE.MeshBasicMaterial({ color: 0xb2d3c2, toneMapped: false });
  const length = 25.5;
  const centre = -length / 2;
  const height = mouth.height;
  box(group, concrete, 0.68, 0.13, length, 0.31, -0.072, centre);
  box(group, caution, 0.108, 0.018, length, 0.534, 0.001, centre);
  box(group, concrete, 0.088, 0.91, length, 0.657, -0.45, centre);
  const tactile = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.010, 0.048), caution, 142);
  const transform = new THREE.Matrix4();
  for (let index = 0; index < tactile.count; index += 1) {
    const row = Math.floor(index / 2);
    tactile.setMatrixAt(index, transform.makeTranslation(index % 2 ? 0.553 : 0.517, 0.013, -0.15 - row * 0.35));
  }
  group.add(tactile);

  box(group, concrete, 2.21, 0.21, length, 4.63, -0.03, centre);
  box(group, caution, 0.082, 0.020, length, 3.61, 0.083, centre);
  box(group, concrete, 0.14, height + 0.80, length, 5.82, height / 2 - 0.37, centre);
  box(group, concrete, 5.86, 0.12, length, 2.88, height + 0.069, centre);
  box(group, dark, 5.86, height + 0.86, 0.11, 2.88, height / 2 - 0.43, -length);

  box(group, dark, 2.99, 0.18, length, 2.12, -0.855, centre);
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(1.65, 0.095, 0.175), timber, 49);
  for (let index = 0; index < ties.count; index += 1) {
    ties.setMatrixAt(index, transform.makeTranslation(1.79, -0.713, -0.28 - index * 0.52));
  }
  group.add(ties);
  for (const x of [1.22, 2.36]) {
    box(group, steel, 0.112, 0.026, length, x, -0.658, centre);
    box(group, steel, 0.037, 0.103, length, x, -0.604, centre);
    box(group, steel, 0.084, 0.031, length, x, -0.547, centre);
  }

  for (const z of [-1.20, -5.07, -8.89, -12.72, -16.52, -20.40, -24.16]) {
    box(group, steel, 5.79, 0.093, 0.16, 2.88, height - 0.043, z);
    box(group, concrete, 0.166, height, 0.18, 4.08, height / 2, z);
    box(group, dark, 0.26, 0.065, 0.85, 1.01, height - 0.17, z);
    box(group, cold, 0.19, 0.021, 0.69, 1.01, height - 0.206, z);
  }
  for (const z of [-3.3, -8.4, -13.2, -18.4]) {
    place(group, new THREE.PointLight(0x8db5a9, 10.5, 5.6, 2), 1.14, 1.83, z);
  }
  const sign = signTexture('０番線', 'SERVICE TRACK', '#e1cc9c', '#283d35');
  beveledBox(group, dark, 0.77, 0.29, 0.09, 1.05, 2.35, -6.95, 0.011);
  plane(group, new THREE.MeshBasicMaterial({ map: sign, toneMapped: false }), 0.721, 0.239, 1.05, 2.35, -6.899);
  box(group, steel, 0.040, 0.34, 0.046, 1.05, 2.65, -6.95);

  const signal = place(group, new THREE.Group(), 0.79, 0, -5.65);
  box(signal, steel, 0.052, 1.26, 0.059, 0, 0.63, 0);
  beveledBox(signal, dark, 0.218, 0.43, 0.091, 0, 1.296, 0.022, 0.015);
  const lensGeometry = new THREE.SphereGeometry(0.059, 16, 8);
  const green = standard(0x3eb077, { emissive: 0x50e18f, roughness: 0.31 });
  const red = standard(0xb25139, { emissive: 0xf14d30, roughness: 0.31 });
  for (const [y, material] of [[1.19, green], [1.40, red]]) {
    place(signal, new THREE.Mesh(lensGeometry, material), 0, y, 0.083).scale.z = 0.46;
    box(signal, dark, 0.119, 0.029, 0.108, 0, y + 0.072, 0.086);
  }
  const reflection = place(signal, new THREE.PointLight(0x45ad76, 2.4, 2.2, 2), 0, 1.24, 0.19);
  const lowerSignal = new THREE.Color(0x45ad76);
  const upperSignal = new THREE.Color(0xec6549);

  function setSignal(amount) {
    green.emissiveIntensity = 1.25 * (1 - amount) + 0.075;
    red.emissiveIntensity = 1.25 * amount + 0.075;
    reflection.color.copy(lowerSignal).lerp(upperSignal, amount);
  }

  setSignal(0);
  group.visible = false;
  return { group, setSignal };
}
