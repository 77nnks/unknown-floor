import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, plane, standard } from './geometry.js';
import { brushedMetal, floorTexture, signTexture } from './textures.js';

export function buildInvertedCabin(scene) {
  const group = place(scene, new THREE.Group(), 0, 3.11, 0);
  const shaft = standard(0x344945, { emissive: 0x263a33, emissiveIntensity: 0.44 });
  const panel = standard(0x899a8d, { map: brushedMetal(), roughness: 0.51, metalness: 0.31 });
  const trim = standard(0x4a6358, { roughness: 0.49, metalness: 0.39 });
  const edge = standard(0x8d9077, { metalness: 0.35, roughness: 0.43 });
  const dark = standard(0x1d2c26);
  const lightFace = new THREE.MeshBasicMaterial({ color: 0xb3d1b9, toneMapped: false });

  box(group, shaft, 4.57, 4.38, 0.15, 0, 2.17, -4.24);
  box(group, shaft, 4.57, 4.38, 0.15, 0, 2.17, 3.46);
  box(group, shaft, 4.58, 0.13, 7.77, 0, 4.32, -0.39);
  for (const side of [-1, 1]) {
    box(group, shaft, 0.13, 4.37, 7.77, side * 2.25, 2.16, -0.39);
    box(group, trim, 0.16, 0.093, 3.44, side * 2.07, 0.057, 1.71);
    box(group, trim, 0.063, 4.29, 0.089, side * 1.98, 2.10, -3.42);
    box(group, trim, 0.063, 4.29, 0.089, side * 1.98, 2.10, -0.84);
  }
  box(group, trim, 4.11, 0.083, 0.17, 0, 0.048, 0.05);

  const cabin = place(group, new THREE.Group(), 0, 3.22, -2.24);
  cabin.rotation.z = Math.PI;
  box(cabin, trim, 4.31, 0.17, 1.88, 0, -0.065, -0.73);
  box(cabin, panel, 3.74, 2.76, 0.12, 0, 1.38, -1.61);
  box(cabin, panel, 3.89, 0.12, 1.84, 0, 2.74, -0.73);
  box(cabin, dark, 1.64, 0.054, 0.43, 0, 2.65, -0.69);
  box(cabin, lightFace, 1.53, 0.024, 0.37, 0, 2.607, -0.69);
  box(cabin, panel, 4.20, 0.47, 0.22, 0, 2.66, 0.08);
  box(cabin, trim, 2.67, 0.084, 0.23, 0, 2.426, 0.104);
  for (let index = 0; index < 4; index += 1) {
    box(cabin, index % 2 ? trim : edge, 2.66, 0.016, 0.013, 0, 0.028, -0.007 + 0.044 * index);
  }
  for (const side of [-1, 1]) {
    box(cabin, panel, 0.91, 2.73, 0.27, side * 1.65, 1.35, 0.07);
    beveledBox(cabin, trim, 0.119, 2.48, 0.24, side * 1.246, 1.22, 0.117, 0.011);
    box(cabin, trim, 0.073, 2.68, 1.66, side * 1.92, 1.33, -0.762);
    beveledBox(cabin, edge, 0.043, 0.04, 1.28, side * 1.842, 1.04, -0.84, 0.008);
  }

  const controls = place(cabin, new THREE.Group(), -1.62, 1.03, 0.253);
  beveledBox(controls, dark, 0.422, 0.714, 0.058, 0, 0, 0, 0.009);
  const readout = floorTexture();
  readout.redraw(0, 'down', false);
  plane(controls, new THREE.MeshBasicMaterial({ map: readout.texture, toneMapped: false }), 0.335, 0.114, 0, 0.216, 0.033);
  for (const side of [-1, 1]) {
    const mark = signTexture(side === 1 ? '▲' : '▼', '', '#dac69d', '#515443');
    box(controls, trim, 0.205, 0.136, 0.034, 0, 0.026 - side * 0.092, 0.034);
    plane(controls, new THREE.MeshBasicMaterial({ map: mark }), 0.157, 0.106, 0, 0.026 - side * 0.092, 0.054);
  }
  place(cabin, new THREE.PointLight(0x9dcdb1, 29, 7.8, 2), 0, 2.36, -0.80);

  const doors = [-1, 1].map(side => {
    const leaf = place(cabin, new THREE.Group(), 0, 0, 0);
    box(leaf, panel, 1.17, 2.352, 0.079, 0, 1.215, 0.09);
    box(leaf, edge, 0.018, 2.304, 0.012, -side * 0.566, 1.218, 0.138);
    return { side, leaf };
  });

  function aim(yaw) {
    const travel = THREE.MathUtils.smoothstep(Math.abs(yaw), 0.10, 0.48);
    for (const { side, leaf } of doors) {
      const shift = side === -Math.sign(yaw) ? 0.83 : 0.12;
      leaf.position.x = side * (0.77 + travel * shift);
    }
  }

  aim(0);
  group.visible = false;
  return { group, aim };
}
