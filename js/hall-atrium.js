import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, plane, standard } from './geometry.js';
import { signTexture } from './textures.js';

export function buildHallAtrium(hall, width, depth, metalMap) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const wall = standard(0x495b57, { roughness: 0.63, emissive: 0x223630, emissiveIntensity: 0.27 });
  const dark = standard(0x273930, { roughness: 0.65, emissive: 0x1a2621, emissiveIntensity: 0.37 });
  const steel = standard(0x718476, { metalness: 0.38, roughness: 0.49, emissive: 0x29392d, emissiveIntensity: 0.32 });
  const deck = standard(0x6c7b6d, { map: metalMap, roughness: 0.64, metalness: 0.26 });
  const guard = standard(0x9b9471, { roughness: 0.47, metalness: 0.35 });
  const led = new THREE.MeshBasicMaterial({ color: 0xb6cbbb, toneMapped: false });
  const downlight = new THREE.MeshBasicMaterial({ color: 0xe0ab76, toneMapped: false });
  const bridgeWidth = 1.17;
  const opening = 0.62;
  const bridgeDepth = depth - opening;
  const centre = -(depth + opening) / 2;
  const span = width + 0.84;
  box(group, deck, width, 0.075, opening, 0, -0.039, -opening / 2).receiveShadow = true;
  box(group, deck, bridgeWidth, 0.085, bridgeDepth, 0, -0.037, centre).receiveShadow = true;
  box(group, dark, span, 0.14, depth, 0, -7.94, -depth / 2);
  box(group, wall, span, 7.80, 0.13, 0, -3.90, -depth);
  box(group, wall, span, 7.80, 0.13, 0, -3.90, -0.032);

  // The plant keeps its own platform when the original floor is absent.
  box(group, deck, 0.72, 0.076, 0.73, 1.35, -0.038, -2.69);
  box(group, dark, 0.42, 0.23, 0.062, 1.465, -0.14, -2.95).rotation.z = 0.33;

  const ribs = new THREE.InstancedMesh(new THREE.BoxGeometry(bridgeWidth - 0.036, 0.012, 0.035), steel, 34);
  const transform = new THREE.Matrix4();
  for (let index = 0; index < ribs.count; index += 1) {
    ribs.setMatrixAt(index, transform.makeTranslation(0, 0.011, -0.80 - index * 0.50));
  }
  group.add(ribs);

  for (const side of [-1, 1]) {
    const edge = side * (bridgeWidth / 2 - 0.026);
    box(group, dark, 0.092, 0.26, bridgeDepth, edge, -0.154, centre);
    box(group, steel, 0.042, 0.049, bridgeDepth - 0.055, edge, 0.44, centre);
    beveledBox(group, guard, 0.053, 0.054, bridgeDepth - 0.055, edge, 0.92, centre, 0.009);
    box(group, wall, 0.13, 7.82, depth, side * (span / 2 - 0.045), -3.89, -depth / 2);
    for (const z of [-0.95, -3.35, -5.75, -8.15, -10.55, -12.95, -15.35, -17.65]) {
      box(group, steel, 0.046, 0.93, 0.048, edge, 0.45, z);
      box(group, steel, 0.082, 0.14, 0.16, edge, -0.176, z);
    }
    for (const z of [-1.58, -6.08, -10.58, -15.08]) {
      box(group, steel, 0.091, 7.79, 0.10, side * (span / 2 - 0.164), -3.96, z);
    }
  }

  const panel = standard(0x818f81, { map: metalMap, metalness: 0.19, roughness: 0.62 });
  for (const [level, y] of [-2.32, -4.93, -7.43].entries()) {
    const floor = signTexture(String(level + 2).padStart(2, '0'), 'SERVICE', '#d7d5b2', '#37453c');
    const numberPlate = new THREE.MeshBasicMaterial({ map: floor });
    const colour = level === 1 ? downlight : led;
    const hue = level === 1 ? 0xd9a56d : 0x90b8a4;
    for (const side of [-1, 1]) {
      box(group, deck, 0.47, 0.123, depth, side * (span / 2 - 0.271), y, -depth / 2);
      box(group, steel, 0.062, 0.10, depth, side * (span / 2 - 0.527), y - 0.057, -depth / 2);
      for (const z of [-2.64, -6.46, -10.34, -14.17, -16.82]) {
        const portal = place(group, new THREE.Group(), side * (span / 2 - 0.121), y, z);
        portal.rotation.y = side * -Math.PI / 2;
        box(portal, dark, 1.08, 1.79, 0.074, 0, 0.93, 0.01);
        box(portal, panel, 0.949, 1.64, 0.032, 0, 0.907, 0.053);
        box(portal, steel, 0.035, 1.62, 0.014, 0, 0.91, 0.074);
        box(portal, colour, 0.58, 0.047, 0.075, 0, 1.95, 0.102);
        plane(portal, numberPlate, 0.21, 0.079, 0.350, 1.72, 0.082);
      }
      place(group, new THREE.PointLight(hue, 7.1, 4.6, 2), side * (span / 2 - 0.42), y + 1.76, -4.12);
    }
  }

  group.visible = false;
  return group;
}
