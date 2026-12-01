import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { signTexture } from './textures.js';

export const PHONE_SECONDS = 4.25;
const RINGS = [0.23, 0.75, 1.27];

export function buildWallPhone(hall) {
  const group = place(hall, new THREE.Group(), -1.649, 1.492, -2.46);
  group.rotation.y = 1.26;
  const caseMaterial = standard(0x797365, { roughness: 0.61 });
  const inset = standard(0x373b32, { roughness: 0.74 });
  const bright = standard(0xb4a98a, { metalness: 0.13, roughness: 0.50 });
  const body = standard(0x3c4136, { roughness: 0.53 });
  const wire = standard(0x222a24, { roughness: 0.87 });
  box(group, inset, 0.405, 0.485, 0.024, 0, 0, -0.046);
  box(group, caseMaterial, 0.388, 0.458, 0.11, 0, 0, 0);
  box(group, bright, 0.181, 0.254, 0.026, 0.071, -0.023, 0.06);
  box(group, inset, 0.15, 0.224, 0.016, 0.071, -0.025, 0.071);
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      box(group, bright, 0.035, 0.030, 0.017, 0.024 + column * 0.047, 0.054 - row * 0.053, 0.083);
    }
  }
  const label = new THREE.MeshBasicMaterial({ map: signTexture('内 線', 'INTERCOM', '#dad2b7', '#4a5145') });
  plane(group, label, 0.181, 0.059, 0.060, 0.154, 0.057);
  const lamp = standard(0x93643f, { emissive: 0xef6e35, emissiveIntensity: 0 });
  box(group, lamp, 0.065, 0.037, 0.030, 0.094, 0.197, 0.087);
  for (const y of [-0.144, 0.117]) box(group, inset, 0.102, 0.073, 0.076, -0.122, y, 0.058);

  const receiver = place(group, new THREE.Group(), 0, 0, 0);
  const grip = place(receiver, new THREE.Mesh(new THREE.CapsuleGeometry(0.030, 0.215, 6, 10), body), 0, 0, 0);
  grip.scale.set(1.04, 1, 0.81);
  const speakers = new THREE.CylinderGeometry(0.062, 0.055, 0.068, 16);
  for (const y of [-0.144, 0.139]) {
    place(receiver, new THREE.Mesh(speakers, body), 0, y, 0.024).rotation.x = Math.PI / 2;
    place(receiver, new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), inset), 0, y, 0.059);
  }

  const segmentCount = 48;
  const cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0074, 0.0074, 1, 6), wire, segmentCount);
  cord.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cord.frustumCulled = false;
  group.add(cord);
  const cable = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.14, -0.214, 0.079),
    new THREE.Vector3(-0.24, -0.64, 0.35), new THREE.Vector3());
  const up = new THREE.Vector3(0, 1, 0);
  const axis = new THREE.Vector3(1, 0, 0);
  const point = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const center = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const radial = new THREE.Vector3();
  const cross = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  const matrix = new THREE.Matrix4();

  function setTime(time, lastTime, playCue) {
    const lift = THREE.MathUtils.smoothstep(time, 0.78, PHONE_SECONDS);
    receiver.position.set(-0.125 + 0.22 * lift, 0.001 + 0.48 * lift, 0.146 + 0.40 * lift);
    receiver.rotation.set(-0.19 * lift, 0.55 * lift, -0.99 * lift);
    const ring = RINGS.findLast(at => time >= at && time - at < 0.27);
    lamp.emissiveIntensity = ring === undefined ? 1.07 * lift : 1.68 * (1 - (time - ring) / 0.27);
    if (ring !== undefined && ring > lastTime) playCue?.('phoneRing', group.position.x);

    cable.v2.set(0, -0.191, 0.027).applyQuaternion(receiver.quaternion).add(receiver.position);
    cable.v1.set(-0.24 - 0.08 * lift, -0.61 + 0.13 * lift, 0.29 + 0.08 * lift);
    previous.copy(cable.v0);
    for (let index = 0; index < segmentCount; index += 1) {
      const progress = (index + 1) / segmentCount;
      const coil = 2 * Math.PI * 7 * progress;
      const thickness = 0.024 * Math.sin(Math.PI * progress);
      cable.getPoint(progress, point);
      cable.getTangent(progress, tangent);
      radial.crossVectors(tangent, axis).normalize();
      cross.crossVectors(tangent, radial);
      point.addScaledVector(radial, Math.sin(coil) * thickness).addScaledVector(cross, Math.cos(coil) * thickness);
      center.copy(previous).lerp(point, 0.5);
      direction.subVectors(point, previous);
      scale.y = direction.length() + 0.003;
      rotation.setFromUnitVectors(up, direction.normalize());
      cord.setMatrixAt(index, matrix.compose(center, rotation, scale));
      previous.copy(point);
    }
    cord.instanceMatrix.needsUpdate = true;
  }

  setTime(0);
  group.visible = false;
  return { group, setTime };
}
