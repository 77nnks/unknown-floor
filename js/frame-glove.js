import * as THREE from '../vendor/three/three.module.js';
import { box, place, standard } from './geometry.js';

export const GLOVE_SECONDS = 2.45;

export function buildFrameGlove(scene) {
  const group = place(scene, new THREE.Group(), 0, 0, 0);
  const hand = place(group, new THREE.Group(), 0, 0, 0);
  const fabric = standard(0xbebba1, { roughness: 0.82, emissive: 0x34382a, emissiveIntensity: 0.28 });
  const lining = standard(0x6d725d, { roughness: 0.87 });
  const stitch = standard(0x8d9278, { roughness: 0.76 });
  const sphere = new THREE.SphereGeometry(1, 18, 12);
  place(hand, new THREE.Mesh(sphere, fabric), 0, 0.004, 0).scale.set(0.064, 0.076, 0.034);
  place(hand, new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.069, 5, 10), fabric), 0.003, -0.089, -0.002);
  place(hand, new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.050, 0.053, 14), lining), 0.005, -0.133, -0.002);
  place(hand, new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.049, 0.009, 14), stitch), 0.005, -0.119, -0.002);
  for (const x of [-0.030, 0, 0.029]) {
    box(hand, stitch, 0.004, 0.047, 0.004, x, 0.023, 0.0325).rotation.z = -0.09 + 3.2 * x;
  }

  function fingers(x, y, sizes, radius) {
    const joints = [];
    let joint = place(hand, new THREE.Group(), x, y, 0.005);
    for (const [index, length] of sizes.entries()) {
      joints.push(joint);
      const thick = radius * (1 - index * 0.135);
      place(joint, new THREE.Mesh(new THREE.CapsuleGeometry(thick, Math.max(0, length - thick * 1.65), 4, 8), fabric),
        0, length * 0.48, 0);
      if (index < sizes.length - 1) joint = place(joint, new THREE.Group(), 0, length * 0.94, 0);
    }
    return joints;
  }

  const grip = [
    fingers(-0.037, 0.057, [0.055, 0.032, 0.029], 0.014),
    fingers(-0.010, 0.069, [0.059, 0.036, 0.031], 0.014),
    fingers(0.017, 0.065, [0.054, 0.033, 0.027], 0.013),
    fingers(0.041, 0.046, [0.043, 0.027, 0.025], 0.012),
  ];
  const thumb = fingers(-0.050, -0.019, [0.047, 0.036], 0.017);
  thumb[0].rotation.z = 0.59;
  let openness = 1;
  let time = 0;

  function pose() {
    const cleared = THREE.MathUtils.smoothstep(openness, 0.69, 0.98);
    const reach = cleared * THREE.MathUtils.smoothstep(time, 0.05, 1.14);
    const curl = THREE.MathUtils.smoothstep(time, 0.66, 1.95);
    const tighten = THREE.MathUtils.smoothstep(time, 1.91, GLOVE_SECONDS);
    hand.visible = reach > 0.02;
    hand.position.set(-1.805 + reach * 0.302, 1.58 + reach * 0.035, 0.415 - curl * 0.014);
    hand.rotation.set(0.03 + curl * 0.06, -0.15 + reach * 0.10, -Math.PI / 2 - reach * 0.015);
    for (const [index, joints] of grip.entries()) {
      const amount = THREE.MathUtils.smoothstep(time, 0.63 + index * 0.095, 1.76 + index * 0.125);
      joints[0].rotation.x = -0.18 - amount * 0.77;
      joints[1].rotation.x = -0.11 - amount * 0.84;
      joints[2].rotation.x = -0.16 - amount * 0.48 - tighten * 0.11;
    }
    thumb[0].rotation.x = -0.18 - 0.62 * curl;
    thumb[1].rotation.x = -0.24 - 0.41 * curl;
  }

  pose();
  group.visible = false;
  return {
    group,
    setTime(seconds) {
      time = seconds;
      pose();
    },
    setDoor(amount) {
      if (amount === openness) return;
      openness = amount;
      if (group.visible) pose();
    },
  };
}
