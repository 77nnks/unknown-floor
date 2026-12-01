import * as THREE from '../vendor/three/three.module.js';
import { box, place, standard } from './geometry.js';

export const FASTENER_SECONDS = 4.3;

const FACE = 0.061;
const THREAD_LENGTH = 0.112;
const TURNS = 4.5;
const RIGHT_ANGLE = Math.PI / 2;

export function buildVentFasteners(vent) {
  const holder = place(vent, new THREE.Group(), 0, 0, 0);
  const metal = standard(0x888779, { metalness: 0.48, roughness: 0.38 });
  const dark = standard(0x202722, { roughness: 0.68 });
  const cap = new THREE.CylinderGeometry(0.028, 0.025, 0.016, 16);
  const seat = new THREE.CylinderGeometry(0.033, 0.033, 0.009, 16);
  const shank = new THREE.CylinderGeometry(0.012, 0.014, THREAD_LENGTH, 12);
  const thread = new THREE.CatmullRomCurve3(Array.from({ length: 46 }, (_, index) => {
    const progress = index / 45;
    const angle = progress * Math.PI * 2 * TURNS;
    return new THREE.Vector3(0.015 * Math.cos(angle), 0.015 * Math.sin(angle), -0.004 - progress * THREAD_LENGTH);
  }));
  const ridge = new THREE.TubeGeometry(thread, 52, 0.0032, 6, false);
  const loose = [];

  for (const side of [-1, 1]) {
    for (const edge of [-1, 1]) {
      const x = side * 0.462;
      const y = edge * 0.202;
      const angle = side * 0.64 + edge * 0.38;
      place(holder, new THREE.Mesh(seat, dark), x, y, FACE - 0.009).rotation.x = RIGHT_ANGLE;
      const screw = place(holder, new THREE.Group(), x, y, FACE);
      screw.rotation.z = angle;
      place(screw, new THREE.Mesh(cap, metal), 0, 0, 0).rotation.x = RIGHT_ANGLE;
      place(screw, new THREE.Mesh(shank, metal), 0, 0, -THREAD_LENGTH / 2).rotation.x = RIGHT_ANGLE;
      place(screw, new THREE.Mesh(ridge, metal), 0, 0, 0);
      box(screw, dark, 0.035, 0.006, 0.0018, 0, 0, 0.008);
      box(screw, dark, 0.006, 0.035, 0.0018, 0, 0, 0.008);
      if (side === edge) loose.push({ screw, x, y, angle, side });
    }
  }

  function setTime(time) {
    for (const { screw, angle, x, y, side } of loose) {
      const elapsed = time - (side === 1 ? 0.34 : 0);
      const turn = THREE.MathUtils.smoothstep(elapsed, 0.14, 1.93);
      const fall = THREE.MathUtils.smoothstep(elapsed, 1.93, 3.16);
      const settle = THREE.MathUtils.smoothstep(elapsed, 3.16, 3.96);
      const drift = 0.024 * Math.sin(elapsed * 8) * fall * (1 - settle);
      screw.position.set(x - side * 0.13 * fall, y - side * 0.045 * fall, FACE + THREAD_LENGTH * turn + 0.31 * fall + drift);
      screw.rotation.set(0.37 * side * fall, 0.43 * fall - drift * 10, angle - Math.PI * 2 * TURNS * turn - fall * 0.42);
    }
  }

  setTime(0);
  return { holder, setTime };
}
