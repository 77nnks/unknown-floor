import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, standard } from './geometry.js';

export const GEAR_SECONDS = 4.1;
const TOOTH_PROFILE = [[-0.50, -0.026], [-0.30, -0.026], [-0.18, 0.022], [0.18, 0.022], [0.30, -0.026]];

function gear(parent, count, width, material, hub, x, y, z) {
  const radius = count * 0.012;
  const shape = new THREE.Shape();
  const step = 2 * Math.PI / count;
  for (let tooth = 0; tooth < count; tooth += 1) {
    for (const [fraction, offset] of TOOTH_PROFILE) {
      const angle = (tooth + fraction) * step;
      const px = Math.cos(angle) * (radius + offset);
      const py = Math.sin(angle) * (radius + offset);
      if (tooth === 0 && fraction === -0.50) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
  }
  shape.closePath();
  for (let hole = 0; hole < 4; hole += 1) {
    const angle = 0.25 + hole * Math.PI / 2;
    const path = new THREE.Path();
    const center = radius * 0.58;
    path.absarc(Math.cos(angle) * center, Math.sin(angle) * center, radius * 0.19, 0, Math.PI * 2, true);
    shape.holes.push(path);
  }
  const profile = new THREE.ExtrudeGeometry(shape, {
    depth: width, steps: 1, curveSegments: 8,
    bevelEnabled: true, bevelThickness: 0.0035, bevelSize: 0.003, bevelSegments: 2,
  }).translate(0, 0, -width * 0.5);
  const wheel = place(parent, new THREE.Group(), x, y, z);
  place(wheel, new THREE.Mesh(profile, material), 0, 0, 0);
  const axle = place(wheel, new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.27, width + 0.021, 12), hub), 0, 0, 0);
  axle.rotation.x = Math.PI / 2;
  const marker = new THREE.MeshBasicMaterial({ color: 0xbe8d4f });
  box(wheel, marker, radius * 0.23, 0.013, 0.004, radius * 0.80, 0, width * 0.5 + 0.005);
  return wheel;
}

export function buildThresholdGears(parent, cover, edge, highlight) {
  const group = place(parent, new THREE.Group(), 0, 0, 0.192);
  const braces = place(cover, new THREE.Group(), 0, 0, 0);
  for (const x of [-1.38, -0.66, 0.66, 1.38]) box(braces, edge, 0.047, 0.022, 0.217, x, 0.010, 0.112);
  const brass = standard(0x9f7246, { metalness: 0.41, roughness: 0.42, emissive: 0x261303, emissiveIntensity: 0.38 });
  const steel = standard(0x82938a, { metalness: 0.46, roughness: 0.42 });
  const lit = standard(0xc88d4e, { emissive: 0xce7927, emissiveIntensity: 0.74 });
  beveledBox(group, edge, 1.57, 0.12, 0.26, 0, 0.05, 0, 0.011);
  for (const side of [-1, 1]) {
    box(group, highlight, 0.086, 0.011, 0.175, side * 0.698, 0.115, 0);
    box(group, lit, 0.141, 0.015, 0.012, side * 0.641, 0.103, 0.13);
  }
  const carriage = place(group, new THREE.Group(), 0, 0, 0);
  beveledBox(carriage, edge, 1.22, 0.099, 0.213, 0, 0, 0, 0.012);
  const wheels = [
    gear(carriage, 12, 0.066, steel, highlight, -0.374, 0.239, 0.062),
    gear(carriage, 18, 0.079, brass, edge, -0.014, 0.239, 0.062),
    gear(carriage, 14, 0.066, steel, highlight, 0.370, 0.239, 0.062),
  ];
  for (const wheel of wheels) {
    beveledBox(carriage, edge, 0.068, 0.239, 0.078, wheel.position.x, 0.133, -0.024, 0.010);
    const sleeve = place(carriage, new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.105, 12), highlight),
      wheel.position.x, wheel.position.y, 0.013);
    sleeve.rotation.x = Math.PI / 2;
  }

  let gaze = 0;
  let door = 1;
  function setPose() {
    const amount = gaze * THREE.MathUtils.smoothstep(door, 0.61, 0.97);
    group.visible = amount > 0;
    braces.visible = group.visible;
    group.position.y = -0.15 * (1 - amount);
    cover.rotation.x = -1.71 * amount;
    carriage.position.y = -0.18 + 0.31 * THREE.MathUtils.smoothstep(amount, 0.20, 0.93);
  }

  function setTime(seconds, previous, playCue) {
    const travel = Math.min(1, seconds / GEAR_SECONDS);
    const angle = -4.3 * (travel - Math.sin(travel * Math.PI * 2) / (2 * Math.PI));
    wheels[0].rotation.z = Math.PI / 12 - angle * 18 / 12;
    wheels[1].rotation.z = angle;
    wheels[2].rotation.z = Math.PI / 14 - angle * 18 / 14;
    if (previous < 0.53 && seconds >= 0.53) playCue?.('gearClack', 0);
  }

  setPose();
  setTime(0);
  return {
    group,
    setOpen(amount) {
      if (gaze === amount) return;
      gaze = amount;
      setPose();
    },
    setDoor(openness) {
      if (door === openness) return;
      door = openness;
      if (gaze > 0) setPose();
    },
    setTime,
  };
}
