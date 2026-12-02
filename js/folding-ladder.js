import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, standard } from './geometry.js';

const SEGMENTS = [0.919, 0.971, 0.925];
const CLOSED_Z = -2.18;
const HATCH_X = 0.12;
const HATCH_WIDTH = 0.86;
const HATCH_DEPTH = 1.09;
const HATCH_HEIGHT = 2.72;
const { smoothstep } = THREE.MathUtils;
export const LADDER_SECONDS = 3.8;

export function buildFoldingLadder(hall, width, depth, ceiling, fixtureShadow) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const structure = standard(0x566050, { roughness: 0.66, metalness: 0.11 });
  const face = standard(0x747b6b, { roughness: 0.65 });
  const metal = standard(0x7b745f, { roughness: 0.53, metalness: 0.30 });
  const rim = standard(0xb0a183, { roughness: 0.50, metalness: 0.32 });
  const grip = standard(0x403e33, { roughness: 0.83 });
  const darkness = standard(0x2a332a, { emissive: 0x142118, emissiveIntensity: 0.23 });
  const bounds = width / 2 + 0.010;
  const leftOpening = HATCH_X - HATCH_WIDTH / 2;
  const rightOpening = HATCH_X + HATCH_WIDTH / 2;
  const farZ = CLOSED_Z - HATCH_DEPTH;
  const { y: baseHeight } = ceiling.position;
  const [material, thickness] = [ceiling.material, ceiling.scale.y];

  box(group, material, bounds * 2, thickness, -CLOSED_Z + 0.020, 0, baseHeight, CLOSED_Z / 2 + 0.010);
  box(group, material, bounds * 2, thickness, depth + farZ + 0.020, 0, baseHeight, (farZ - depth - 0.020) / 2);
  box(group, material, bounds + leftOpening, thickness, HATCH_DEPTH, (leftOpening - bounds) / 2, baseHeight, (CLOSED_Z + farZ) / 2);
  box(group, material, bounds - rightOpening, thickness, HATCH_DEPTH, (rightOpening + bounds) / 2, baseHeight, (CLOSED_Z + farZ) / 2);

  const hatch = place(group, new THREE.Group(), HATCH_X, HATCH_HEIGHT, CLOSED_Z);
  for (const side of [-1, 1]) {
    const x = side * (HATCH_WIDTH / 2 + 0.015);
    box(hatch, structure, 0.064, 0.060, HATCH_DEPTH + 0.084, x, 0.064, -HATCH_DEPTH / 2);
    box(hatch, darkness, 0.048, 0.85, HATCH_DEPTH + 0.045, x, 0.49, -HATCH_DEPTH / 2);
  }
  for (const z of [0.020, -HATCH_DEPTH - 0.020]) {
    box(hatch, structure, HATCH_WIDTH + 0.058, 0.058, 0.063, 0, 0.064, z);
    box(hatch, darkness, HATCH_WIDTH + 0.016, 0.85, 0.038, 0, 0.49, z);
  }
  box(hatch, darkness, HATCH_WIDTH + 0.08, 0.05, HATCH_DEPTH + 0.08, 0, 0.91, -HATCH_DEPTH / 2);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xf0b474, toneMapped: false });
  box(hatch, lamp, 0.033, 0.037, 0.088, -0.397, 0.178, -0.875);
  place(hatch, new THREE.PointLight(0xedba7c, 2.55, 2.1, 2), -0.351, 0.240, -0.842);

  const lid = place(hatch, new THREE.Group(), 0, 0.012, -HATCH_DEPTH + 0.013);
  box(lid, face, HATCH_WIDTH - 0.050, 0.056, HATCH_DEPTH - 0.063, 0, 0, HATCH_DEPTH / 2 - 0.012);
  const hingePin = new THREE.CylinderGeometry(0.025, 0.025, 0.10, 10);
  for (const side of [-1, 1]) {
    place(hatch, new THREE.Mesh(hingePin, rim), side * 0.304, 0.030, -HATCH_DEPTH + 0.040).rotation.z = Math.PI / 2;
    box(lid, structure, 0.047, 0.020, HATCH_DEPTH - 0.138, side * 0.351, -0.029, HATCH_DEPTH / 2);
  }
  box(lid, grip, 0.146, 0.022, 0.035, 0, -0.039, 0.86);

  const pivot = place(hatch, new THREE.Group(), 0, 0.022, -0.063);
  const sections = [];
  const rung = new THREE.CylinderGeometry(0.024, 0.024, 0.459, 12);
  for (const [index, length] of SEGMENTS.entries()) {
    const previous = sections.at(-1);
    const segment = place(previous ?? pivot, new THREE.Group(), 0, 0, previous ? -SEGMENTS[index - 1] : 0);
    sections.push(segment);
    for (const x of [-0.247, 0.247]) {
      beveledBox(segment, metal, 0.054, 0.067, length - 0.024, x, 0, -length / 2, 0.011).castShadow = true;
      place(segment, new THREE.Mesh(hingePin, rim), x, 0, -0.023).rotation.z = Math.PI / 2;
      box(segment, index === SEGMENTS.length - 1 ? grip : structure,
        0.062, 0.075, 0.077, x, 0, -length + 0.014).castShadow = true;
    }
    for (const z of [-0.17, -0.456, -0.742]) {
      const bar = place(segment, new THREE.Mesh(rung, rim), 0, 0.005, z);
      bar.rotation.z = Math.PI / 2;
      bar.castShadow = true;
      box(segment, grip, 0.312, 0.011, 0.026, 0, -0.018, z);
    }
  }

  function setTime(time, previous, playCue) {
    lid.rotation.x = 2.09 * smoothstep(time, 0.16, 1.19);
    const settles = smoothstep(time, 2.82, 3.12) * (1 - smoothstep(time, 3.30, LADDER_SECONDS));
    sections[0].rotation.x = -1.30 * smoothstep(time, 0.40, 1.56) + 0.025 * settles * Math.sin(time * 39);
    sections[1].rotation.x = -Math.PI * (1 - smoothstep(time, 1.04, 2.38));
    sections[2].rotation.x = Math.PI * (1 - smoothstep(time, 1.78, 3.12));
    fixtureShadow.shadow.needsUpdate = true;
    if (!playCue) return;
    for (const release of [0.24, 1.68, 3.11]) {
      if (previous < release && time >= release) playCue('gearClack', HATCH_X);
    }
  }

  setTime(0);
  group.visible = false;
  return {
    group,
    setOpen(enabled) {
      group.visible = enabled;
      ceiling.visible = !enabled;
    },
    setTime,
  };
}
