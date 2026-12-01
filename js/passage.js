import * as THREE from '../vendor/three/three.module.js';
import { box, place, standard } from './geometry.js';

export const EXIT_OPENING = { width: 1.08, height: 2.21 };

const LANDING = {
  depth: 5.9, rail: 0x736751, walls: 0x9f886d, floor: 0x635446,
  glow: 0xffe0a8, frameStops: [1.12, 3.12, 5.18], farGlow: 0xffe8b9,
};

const LOOP = {
  depth: 9.2, rail: 0x54535a, walls: 0x777481, floor: 0x453d49,
  glow: 0xad8a91, frameStops: [0.70, 2.05, 3.64, 5.57, 7.79], farGlow: 0xbe756e,
};

function passage(parent, endZ, layout) {
  const { depth, rail, walls, floor, glow, frameStops, farGlow } = layout;
  const group = place(parent, new THREE.Group(), 0, 0, endZ);
  const wall = standard(walls, { emissive: walls, emissiveIntensity: 0.22 });
  const sill = standard(floor, { roughness: 0.64, emissive: floor, emissiveIntensity: 0.14 });
  const frame = standard(rail, { emissive: rail, emissiveIntensity: 0.28, metalness: 0.29, roughness: 0.52 });
  const lamp = new THREE.MeshBasicMaterial({ color: glow, toneMapped: false, fog: false });
  const terminal = new THREE.MeshBasicMaterial({ color: farGlow, toneMapped: false, fog: false });
  const width = 1.63;
  const height = 2.34;

  box(group, sill, width, 0.07, depth, 0, -0.038, -depth / 2);
  box(group, wall, width, 0.06, depth, 0, height, -depth / 2);
  for (const side of [-1, 1]) {
    box(group, wall, 0.08, height, depth, side * width / 2, height / 2, -depth / 2);
    box(group, frame, 0.045, 0.11, depth, side * (width / 2 - 0.055), 0.055, -depth / 2);
  }
  box(group, wall, width, height, 0.09, 0, height / 2, -depth);
  for (const stop of frameStops) {
    for (const side of [-1, 1]) {
      box(group, frame, 0.12, height, 0.13, side * 0.566, height / 2, -stop);
      box(group, lamp, 0.031, 1.64, 0.035, side * 0.49, 0.96, -stop + 0.044);
    }
    box(group, frame, width - 0.1, 0.10, 0.13, 0, 2.235, -stop);
    box(group, lamp, 0.97, 0.021, 0.13, 0, 2.176, -stop);
    box(group, frame, width - 0.10, 0.014, 0.076, 0, 0.005, -stop);
  }
  box(group, terminal, 0.69, 1.82, 0.015, 0, 0.95, -depth + 0.057);
  group.visible = false;
  return group;
}

export function buildExitPassages(parent, endZ) {
  return {
    exitGlow: passage(parent, endZ, LANDING),
    loopPassage: passage(parent, endZ, LOOP),
  };
}
