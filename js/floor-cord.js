import * as THREE from '../vendor/three/three.module.js';
import { place, standard } from './geometry.js';

const SEGMENTS = 72;
const SIDES = 8;
const RADIUS = 0.020;
export const CORD_FLOOR_SECONDS = 2.1;
export const CORD_SECONDS = CORD_FLOOR_SECONDS + 1.7;
const { smoothstep } = THREE.MathUtils;

export function buildFloorCord(hall) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const path = new THREE.CatmullRomCurve3([
    [-1.67, 0.022, -3.55], [-1.16, 0.029, -3.31], [-0.94, 0.028, -2.83],
    [-0.48, 0.026, -2.48], [-0.25, 0.027, -2.24], [0.13, 0.029, -2.20],
    [0.51, 0.029, -1.96], [0.90, 0.028, -1.83], [1.20, 0.032, -1.56],
    [1.19, 0.039, -1.31], [0.97, 0.042, -1.33],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * SIDES * 3), 3);
  const normals = new THREE.BufferAttribute(new Float32Array(positions.array.length), 3);
  const colors = new THREE.BufferAttribute(new Float32Array(positions.array.length), 3);
  positions.setUsage(THREE.DynamicDrawUsage);
  normals.setUsage(THREE.DynamicDrawUsage);
  const indices = [];
  const red = new THREE.Color(0xb83021);
  const fiber = new THREE.Color(0xe38965);
  const color = new THREE.Color();
  for (let ring = 0; ring <= SEGMENTS; ring += 1) {
    for (let side = 0; side < SIDES; side += 1) {
      const index = ring * SIDES + side;
      const next = ring * SIDES + (side + 1) % SIDES;
      color.copy(red).lerp(fiber, (0.5 + 0.5 * Math.cos(ring * 1.38 - side * Math.PI / 2)) ** 5 * 0.42);
      colors.setXYZ(index, color.r, color.g, color.b);
      if (ring < SEGMENTS) indices.push(index, index + SIDES, next, next, index + SIDES, next + SIDES);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('normal', normals);
  geometry.setAttribute('color', colors);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(-0.18, 0.40, -2.35), 2.3);
  const cord = place(group, new THREE.Mesh(geometry, standard(0xffffff, {
    roughness: 0.72, vertexColors: true, emissive: 0x741710, emissiveIntensity: 0.26,
  })), 0, 0, 0);
  cord.receiveShadow = true;
  const tip = place(group, new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 10, 6), standard(0xb33525, {
    emissive: 0x741710, emissiveIntensity: 0.26,
  })), 0, 0, 0);
  const shadowGeometry = new THREE.BufferGeometry();
  const shadowPositions = new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * 4 * 3), 3);
  shadowPositions.setUsage(THREE.DynamicDrawUsage);
  const shadowIndices = [];
  const shadowUv = [];
  for (let ring = 0; ring <= SEGMENTS; ring += 1) {
    for (let edge = 0; edge < 4; edge += 1) {
      shadowUv.push(edge / 3, ring / SEGMENTS);
      const index = ring * 4 + edge;
      if (ring < SEGMENTS && edge < 3) shadowIndices.push(index, index + 1, index + 4, index + 1, index + 5, index + 4);
    }
  }
  shadowGeometry.setIndex(shadowIndices);
  shadowGeometry.setAttribute('position', shadowPositions);
  shadowGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(shadowUv, 2));
  shadowGeometry.boundingSphere = geometry.boundingSphere;
  const shadowMaterial = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 shade;
      void main() {
        shade = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 shade;
      void main() {
        float edge = sin(shade.x * 3.14159265);
        float tip = 1.0 - smoothstep(0.96, 1.0, shade.y);
        gl_FragColor = vec4(0.026, 0.019, 0.014, 0.55 * edge * edge * tip);
      }
    `,
  });
  place(group, new THREE.Mesh(shadowGeometry, shadowMaterial), 0, 0, 0);
  const point = new THREE.Vector3();
  const next = new THREE.Vector3();
  const last = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const vertical = new THREE.Vector3(0, 1, 0);

  function setTime(time) {
    const spread = 0.11 + 0.89 * smoothstep(time, 0, CORD_FLOOR_SECONDS);
    const rise = smoothstep(time, CORD_FLOOR_SECONDS, CORD_SECONDS);
    function sample(t, target) {
      path.getPoint(t, target);
      const lift = rise * smoothstep(t, 0.54, 0.91);
      target.x -= lift * 0.35;
      target.y += lift * (0.825 + 0.135 * Math.sin(t * 24 - rise * 2.9));
      target.z += lift * (0.22 + Math.sin(t * 16) * 0.176);
    }
    for (let ring = 0; ring <= SEGMENTS; ring += 1) {
      const t = spread * ring / SEGMENTS;
      sample(t, point);
      sample(Math.min(1, t + 0.002), next);
      sample(Math.max(0, t - 0.002), last);
      tangent.subVectors(next, last).normalize();
      side.crossVectors(tangent, vertical).normalize();
      up.crossVectors(side, tangent).normalize();
      const radius = RADIUS * (0.70 + 0.30 * smoothstep(spread - t, 0, 0.062));
      for (let slice = 0; slice < SIDES; slice += 1) {
        const angle = slice * Math.PI * 2 / SIDES;
        normal.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle));
        const index = ring * SIDES + slice;
        positions.setXYZ(index, point.x + normal.x * radius, point.y + normal.y * radius, point.z + normal.z * radius);
        normals.setXYZ(index, normal.x, normal.y, normal.z);
      }
      for (let edge = 0; edge < 4; edge += 1) {
        const width = (0.036 + point.y * 0.068) * (2 * edge / 3 - 1);
        shadowPositions.setXYZ(ring * 4 + edge, point.x + side.x * width, 0.014, point.z + side.z * width - point.y * 0.32);
      }
    }
    tip.position.copy(point);
    tip.scale.setScalar(0.64 + 0.16 * rise);
    positions.needsUpdate = normals.needsUpdate = shadowPositions.needsUpdate = true;
  }

  setTime(0);
  group.visible = false;
  return { group, tip, setTime };
}
