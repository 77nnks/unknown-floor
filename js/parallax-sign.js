import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';

export function buildOverlappingSign(hall, sign, eye) {
  const z = -1.43;
  const scale = (eye.z - z) / (eye.z - sign.position.z);
  // Both signs cover the same area from the default eye position.
  const y = THREE.MathUtils.lerp(eye.y, sign.position.y, scale);
  const copy = place(hall, new THREE.Group(), sign.position.x * scale, y, z);
  const { width, height } = sign.geometry.parameters;
  box(copy, standard(0x657d6e, { metalness: 0.57 }),
    (width + 0.038) * scale, (height + 0.034) * scale, 0.020, 0, 0, -0.011);
  plane(copy, sign.material, width * scale, height * scale, 0, 0, 0);
  copy.visible = false;
  return copy;
}
