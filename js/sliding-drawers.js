import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, plane, standard } from './geometry.js';
import { radialTexture, signTexture } from './textures.js';
import { clueOpacity } from './view.js';

export function buildSlidingDrawers(hall) {
  const group = place(hall, new THREE.Group(), 0.05, 0, -4.83);
  group.rotation.y = -0.18;
  const shell = standard(0x646e64, { metalness: 0.32, roughness: 0.55 });
  const front = standard(0x829083, { metalness: 0.35, roughness: 0.48 });
  const steel = standard(0x393f39, { metalness: 0.55, roughness: 0.47 });
  const rail = standard(0xaaa892, { metalness: 0.43, roughness: 0.41 });
  const pocket = standard(0x3c443d);
  const papers = [0x9a8a64, 0xb7a578, 0x7f8366].map(color => standard(color, { roughness: 0.86 }));
  const shadowMap = radialTexture([[0, '#10201ac5'], [0.51, '#10201a72'], [1, '#10201a00']]);
  const shadow = plane(group, new THREE.MeshBasicMaterial({
    map: shadowMap, transparent: true, depthWrite: false, opacity: 0.78,
  }), 1.32, 0.94, 0, 0.008, 0);
  shadow.rotation.x = -Math.PI / 2;
  for (const side of [-1, 1]) {
    beveledBox(group, shell, 0.057, 1.20, 0.56, side * 0.377, 0.66, 0, 0.010);
    box(group, steel, 0.074, 0.071, 0.513, side * 0.34, 0.046, 0);
  }
  beveledBox(group, shell, 0.844, 0.065, 0.602, 0, 1.258, 0.004, 0.009);
  box(group, shell, 0.772, 1.143, 0.041, 0, 0.664, -0.249);
  box(group, shell, 0.79, 0.076, 0.551, 0, 0.119, 0);
  for (const y of [0.465, 0.805]) box(group, pocket, 0.745, 0.032, 0.49, 0, y, -0.01);
  const labels = ['11', '12', '13'].map(number => standard(0xffffff, {
    map: signTexture(number, 'FILE', '#ccbea0', '#465245'),
  }));

  const drawers = [0.297, 0.634, 0.972].map((y, index) => {
    const drawer = place(group, new THREE.Group(), 0, y, 0);
    beveledBox(drawer, front, 0.698, 0.289, 0.046, 0, 0, 0.254, 0.007);
    box(drawer, shell, 0.671, 0.032, 0.488, 0, -0.118, 0.002);
    box(drawer, shell, 0.670, 0.183, 0.026, 0, -0.008, -0.229);
    for (const side of [-1, 1]) {
      box(drawer, shell, 0.033, 0.210, 0.497, side * 0.320, -0.016, 0.004);
      box(drawer, rail, 0.014, 0.029, 0.382, side * 0.34, -0.060, 0.043);
      box(drawer, steel, 0.035, 0.038, 0.030, side * 0.084, 0.027, 0.285);
    }
    box(drawer, steel, 0.187, 0.028, 0.027, 0, 0.021, 0.309);
    plane(drawer, labels[index], 0.122, 0.041, 0, 0.092, 0.278);
    for (const [file, material] of papers.entries()) {
      const folder = box(drawer, material, 0.466, 0.127 + file * 0.021, 0.018,
        -0.026 + file * 0.011, -0.027 + file * 0.010, 0.11 - file * 0.108);
      folder.rotation.x = 0.11 + index * 0.023;
    }
    return drawer;
  });

  function aim(view) {
    const left = clueOpacity(view, 'left');
    const right = clueOpacity(view, 'right');
    drawers[0].position.x = -0.58 * left;
    drawers[1].position.x = 0.76 * right;
    drawers[2].position.x = -0.83 * left;
    drawers[0].position.z = 0.30 * left;
    drawers[1].position.z = 0.37 * right;
    drawers[2].position.z = 0.41 * left;
  }

  group.visible = false;
  return { group, aim };
}
