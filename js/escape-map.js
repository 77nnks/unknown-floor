import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, plane, standard } from './geometry.js';
import { signTexture } from './textures.js';

export function buildEscapeMap(service) {
  const board = place(service, new THREE.Group(), 0, -0.013, 0.084);
  const steel = standard(0x556257, { metalness: 0.36, roughness: 0.48, emissive: 0x181e15, emissiveIntensity: 0.32 });
  const dark = standard(0x19251e, { roughness: 0.65 });
  const room = standard(0x667d65, { emissive: 0x2e3e2d, emissiveIntensity: 0.30 });
  const path = standard(0xc6bb93, { roughness: 0.47 });
  const wall = standard(0x98a68e, { roughness: 0.62, emissive: 0x294235, emissiveIntensity: 0.26 });
  const furniture = standard(0x4c5e4b, { roughness: 0.48 });
  const route = new THREE.MeshBasicMaterial({ color: 0xec754b, toneMapped: false });
  beveledBox(board, steel, 0.72, 0.64, 0.039, 0, 0, 0, 0.009);
  box(board, dark, 0.665, 0.535, 0.014, 0, -0.029, 0.023);
  const title = signTexture('避難経路図', 'EVACUATION PLAN', '#dacda7', '#344538');
  plane(board, standard(0xffffff, { map: title, emissive: 0x273526, emissiveIntensity: 0.28 }), 0.38, 0.063, 0, 0.252, 0.024);

  const relief = place(board, new THREE.Group(), 0, -0.044, 0.032);
  box(relief, room, 0.625, 0.476, 0.013, 0, 0, 0);
  box(relief, path, 0.139, 0.463, 0.012, 0, 0, 0.006);
  const cylinder = new THREE.CylinderGeometry(0.011, 0.015, 0.022, 9);
  const leaves = new THREE.DodecahedronGeometry(0.013, 0);
  const green = standard(0x365b3a, { emissive: 0x192818, emissiveIntensity: 0.30 });
  for (const side of [-1, 1]) {
    box(relief, wall, 0.013, 0.479, 0.054, side * 0.309, 0, 0.028);
    for (const y of [-0.233, -0.117, -0.002, 0.114, 0.233]) {
      box(relief, wall, 0.228, 0.012, 0.059, side * 0.192, y, 0.031);
    }
    for (const y of [-0.182, -0.066, 0.049, 0.165]) {
      box(relief, wall, 0.012, 0.057, 0.074, side * 0.073, y + 0.023, 0.038);
      box(relief, steel, 0.014, 0.017, 0.023, side * 0.073, y - 0.014, 0.014);
      box(relief, furniture, 0.059, 0.032, 0.025, side * 0.231, y + 0.023, 0.016);
      box(relief, path, 0.052, 0.027, 0.006, side * 0.231, y + 0.023, 0.031);
      box(relief, steel, 0.023, 0.024, 0.013, side * 0.23, y - 0.014, 0.014);
    }
    for (const y of [-0.207, 0.207]) {
      const pot = place(relief, new THREE.Mesh(cylinder, steel), side * 0.282, y, 0.020);
      pot.rotation.x = Math.PI / 2;
      place(relief, new THREE.Mesh(leaves, green), side * 0.282, y, 0.043);
    }
  }
  box(relief, route, 0.008, 0.271, 0.005, 0, -0.073, 0.014);
  for (const side of [-1, 1]) {
    box(relief, route, 0.006, 0.037, 0.005, side * 0.011, 0.059, 0.015).rotation.z = side * 0.61;
  }
  for (let step = 0; step < 7; step += 1) {
    const rise = 0.015 + step * 0.012;
    box(relief, step % 2 ? wall : path, 0.087, 0.018, rise, 0, 0.104 + step * 0.019, rise / 2 + 0.011);
  }
  box(relief, dark, 0.096, 0.027, 0.083, 0, 0.226, 0.053);
  box(relief, route, 0.071, 0.013, 0.007, 0, 0.226, 0.098);

  function setReveal(amount) {
    board.visible = amount > 0;
    board.position.z = 0.058 + amount * 0.129;
    board.rotation.x = -0.24 * amount;
    relief.scale.z = Math.max(0.025, amount);
  }

  setReveal(0);
  return { board, setReveal };
}
