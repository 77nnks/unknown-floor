import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { signTexture } from './textures.js';

export const TWIST_SECONDS = 3.85;

export function buildTwistedHall(parent, width, height, depth, { trim, door, wall, floor, foreground }) {
  const group = place(parent, new THREE.Group(), 0, 0, 0);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const distances = [0, 1.6, 2.35, 2.8, 4.15, 5.5, 6.85, 8.2, 9.55, 10.9, 12.25, 13.6, 15, 16.45, depth];
  const corners = [[-halfWidth, -halfHeight], [halfWidth, -halfHeight], [halfWidth, halfHeight], [-halfWidth, halfHeight]];
  const ceiling = standard(0x92978a);
  const rail = standard(0x636f62);
  const led = standard(0xbbcfc1, { emissive: 0xb0dfd1, emissiveIntensity: 1.92 });
  const surfaces = [];
  const fittings = [];

  function panel(points, material, wallTexture = false) {
    const geometry = new THREE.BufferGeometry();
    const vertices = new THREE.BufferAttribute(new Float32Array(distances.length * 6), 3);
    geometry.setAttribute('position', vertices.setUsage(THREE.DynamicDrawUsage));
    const uv = [];
    const faces = [];
    for (const [index, distance] of distances.entries()) {
      for (const edge of [0, 1]) {
        uv.push(...(wallTexture ? [distance / depth, (points[edge][1] + halfHeight) / height] : [edge, distance / depth]));
      }
      if (index === distances.length - 1) continue;
      const first = index * 2;
      faces.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
    }
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(faces);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    group.add(mesh);
    surfaces.push({ geometry, vertices, points });
  }

  for (const [index, material] of [floor, wall, ceiling, wall].entries()) {
    panel([corners[index], corners[(index + 1) % corners.length]], material, material === wall);
  }
  for (const side of [-1, 1]) {
    const x = side * (halfWidth - 0.009);
    const marks = [[x, 0.84 - halfHeight], [x, 0.894 - halfHeight]];
    panel(side > 0 ? marks : marks.reverse(), rail);
  }

  function fitting(distance, section = group) {
    const frame = place(section, new THREE.Group(), 0, halfHeight, -distance);
    fittings.push({ distance, frame });
    return frame;
  }

  const familiar = place(group, new THREE.Group(), 0, 0, 0);
  for (const original of foreground) {
    const detail = original.clone();
    const frame = fitting(-detail.position.z, familiar);
    detail.position.z = 0;
    detail.position.y -= halfHeight;
    frame.add(detail);
  }

  for (const [index, distance] of [1.61, 5.03, 8.44, 11.82, 15.26].entries()) {
    const frame = fitting(distance);
    for (const side of [-1, 1]) {
      box(frame, trim, width - 0.015, 0.065, 0.11, 0, side * (halfHeight - 0.035), 0);
      box(frame, trim, 0.074, height - 0.07, 0.11, side * (halfWidth - 0.038), 0, 0);
    }
    box(frame, trim, 1.36, 0.055, 0.256, 0, halfHeight - 0.092, 0);
    box(frame, led, 1.17, 0.029, 0.148, 0, halfHeight - 0.134, 0);
    place(frame, new THREE.PointLight(0xc6e2d8, 18 - index * 2.43, 6.5, 2), 0, halfHeight - 0.206, 0);
  }

  for (const [side, distance] of [[-1, 2.95], [1, 4.12], [-1, 7.28], [1, 10.31]]) {
    const frame = fitting(distance);
    const panel = place(frame, new THREE.Group(), side * (halfWidth - 0.046), -0.299, 0);
    panel.rotation.y = -side * Math.PI / 2;
    box(panel, trim, 1.18, 2.20, 0.108, 0, 0, 0);
    box(panel, door, 1.035, 2.088, 0.061, 0, -0.019, 0.063);
    box(panel, rail, 0.127, 0.032, 0.046, side * 0.345, -0.016, 0.115);
  }

  const end = fitting(depth - 0.044);
  const sign = new THREE.MeshBasicMaterial({
    map: signTexture('非常口', 'EXIT', '#e4ffe4', '#3d8d68'), toneMapped: false, fog: false,
  });
  box(end, wall, width, height, 0.088, 0, 0, 0);
  box(end, trim, 1.22, 2.16, 0.096, 0, -0.294, 0.078);
  box(end, door, 1.08, 2.058, 0.044, 0, -0.337, 0.148);
  plane(end, sign, 0.86, 0.236, 0, 1.036, 0.169);

  function setProfile(crossSection) {
    const frames = distances.map(distance => {
      const { x, z, yaw, roll } = crossSection(distance);
      return { x, z, yawSin: Math.sin(yaw), yawCos: Math.cos(yaw), rollSin: Math.sin(roll), rollCos: Math.cos(roll) };
    });
    for (const { geometry, vertices, points } of surfaces) {
      for (const [index, { x, z, yawSin, yawCos, rollSin, rollCos }] of frames.entries()) {
        for (const [edge, [localX, localY]] of points.entries()) {
          const side = localX * rollCos - localY * rollSin;
          vertices.setXYZ(index * 2 + edge, x + side * yawCos, halfHeight + localX * rollSin + localY * rollCos, z - side * yawSin);
        }
      }
      vertices.needsUpdate = true;
      geometry.computeVertexNormals();
    }
    for (const { distance, frame } of fittings) {
      const { x, z, yaw, roll } = crossSection(distance);
      frame.position.set(x, halfHeight, z);
      frame.rotation.set(0, yaw, roll, 'YXZ');
    }
  }

  function setTime(seconds) {
    familiar.visible = false;
    const progress = Math.min(1, seconds / TWIST_SECONDS);
    const intensity = 1.21 + 0.84 * progress * progress * (3 - 2 * progress);
    setProfile(distance => ({
      x: 0, z: -distance, yaw: 0,
      roll: intensity * Math.pow(Math.max(0, (distance - 1.6) / (depth - 1.6)), 1.18),
    }));
  }

  function bend(amount, direction) {
    familiar.visible = true;
    const straight = 2.35;
    const radius = 7.55 / amount;
    setProfile(distance => {
      if (distance <= straight) return { x: 0, z: -distance, yaw: 0, roll: 0 };
      // Follow a circular arc without moving the entrance or changing floor height.
      const angle = (distance - straight) / radius;
      return {
        x: direction * radius * (1 - Math.cos(angle)),
        z: -straight - radius * Math.sin(angle),
        yaw: -direction * angle,
        roll: 0,
      };
    });
  }

  setTime(0);
  group.visible = false;
  return { group, setTime, bend };
}
