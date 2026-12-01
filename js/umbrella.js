import * as THREE from '../vendor/three/three.module.js';
import { place, plane, standard } from './geometry.js';
import { radialTexture } from './textures.js';

export const UMBRELLA_SECONDS = 5.5;

const RIBS = 8;
const SECTIONS = 3;
const ANGLES = 64;
const RINGS = 10;
const CROWN = 0.51;
const SHAFT = new THREE.Vector3(0, 1, 0);

export function buildUmbrella(hall) {
  const group = place(hall, new THREE.Group(), 0.37, 0, -4.59);
  const umbrella = place(group, new THREE.Group(), 0, 0.66, 0);
  const shadow = plane(group, new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#0d1814c7'], [0.39, '#0d181485'], [1, '#0d181400']]),
    transparent: true, depthWrite: false,
  }), 1, 0.87, 0, 0.006, 0);
  shadow.rotation.x = -Math.PI / 2;

  const steel = standard(0x809489, { metalness: 0.52, roughness: 0.27 });
  const rubber = standard(0x17241e, { roughness: 0.84 });
  place(umbrella, new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 1.073, 12), steel), 0, 0.04, 0);
  place(umbrella, new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.024, 0.103, 12), rubber), 0, 0.535, 0);
  const hook = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, -0.46, 0), new THREE.Vector3(0, -0.736, 0),
    new THREE.Vector3(0.23, -0.691, 0), new THREE.Vector3(0.229, -0.524, 0),
  );
  place(umbrella, new THREE.Mesh(new THREE.TubeGeometry(hook, 24, 0.023, 9), rubber), 0, 0, 0);
  const runner = place(umbrella, new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.046, 12), rubber), 0, 0, 0);

  const canopy = new THREE.BufferGeometry();
  const vertices = new THREE.BufferAttribute(new Float32Array((1 + ANGLES * RINGS) * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const colors = new THREE.BufferAttribute(new Float32Array(vertices.array.length), 3);
  const fabric = new THREE.Color(0x30464a);
  const indices = [];
  vertices.setXYZ(0, 0, CROWN, 0);
  colors.setXYZ(0, fabric.r, fabric.g, fabric.b);
  for (let ring = 0; ring < RINGS; ring += 1) {
    const start = 1 + ring * ANGLES;
    for (let angle = 0; angle < ANGLES; angle += 1) {
      const vertex = start + angle;
      const next = start + (angle + 1) % ANGLES;
      const shade = 1 + Math.sin(angle * Math.PI / 8) * 0.099;
      colors.setXYZ(vertex, fabric.r * shade, fabric.g * shade, fabric.b * shade);
      if (ring === 0) indices.push(0, next, vertex);
      else indices.push(vertex - ANGLES, next - ANGLES, vertex, vertex, next - ANGLES, next);
    }
  }
  canopy.setAttribute('position', vertices);
  canopy.setAttribute('color', colors);
  canopy.setIndex(indices);
  const cloth = place(umbrella, new THREE.Mesh(canopy, standard(0xffffff, {
    vertexColors: true, side: THREE.DoubleSide, roughness: 0.48,
  })), 0, 0, 0);
  cloth.frustumCulled = false;
  const ribs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), steel, RIBS * (SECTIONS + 1));
  ribs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ribs.frustumCulled = false;
  umbrella.add(ribs);
  const rib = new THREE.Object3D();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  let previousOpen = -1;

  function setTime(time) {
    const open = THREE.MathUtils.smoothstep(time, 0.62, 2.47);
    const rise = THREE.MathUtils.smoothstep(time, 1.29, 3.15);
    const settle = THREE.MathUtils.smoothstep(time, 3.1, UMBRELLA_SECONDS);
    const wobble = Math.sin(time * 4.1) * rise * (1 - settle);
    umbrella.position.set(0.17 * rise, 0.66 + 0.59 * rise + 0.019 * wobble, 0.13 * rise);
    umbrella.rotation.set(0.22 + 0.18 * open, 1.095 * open + 1.285 * settle, -0.22 + 0.42 * rise + 0.070 * wobble);
    runner.position.y = -0.25 + 0.55 * open;
    shadow.material.opacity = 0.89 - 0.38 * rise;
    shadow.scale.setScalar(0.56 + 0.84 * rise);
    shadow.position.x = umbrella.position.x;
    shadow.position.z = umbrella.position.z;
    if (open === previousOpen) return;
    previousOpen = open;

    const radius = 0.08 + 0.635 * open;
    const drop = 0.84 - 0.657 * open;
    function surface(fraction, angle, target) {
      const stitch = Math.cos(angle * RIBS);
      const reach = fraction * radius * (0.958 + 0.042 * stitch);
      const curve = THREE.MathUtils.lerp(fraction ** 0.8, fraction ** 1.72, open);
      const drape = 0.015 * Math.sin(Math.PI * fraction) * (1 - stitch) * open;
      return target.set(Math.cos(angle) * reach, CROWN - drop * curve - drape, Math.sin(angle) * reach);
    }
    for (let ring = 1; ring <= RINGS; ring += 1) {
      for (let step = 0; step < ANGLES; step += 1) {
        const point = surface(ring / RINGS, step * Math.PI * 2 / ANGLES, a);
        vertices.setXYZ(1 + (ring - 1) * ANGLES + step, point.x, point.y, point.z);
      }
    }
    vertices.needsUpdate = true;
    canopy.computeVertexNormals();

    function rod(index, from, to) {
      tangent.subVectors(to, from);
      rib.position.copy(from).lerp(to, 0.5);
      rib.scale.y = tangent.length();
      rib.quaternion.setFromUnitVectors(SHAFT, tangent.normalize());
      rib.updateMatrix();
      ribs.setMatrixAt(index, rib.matrix);
    }
    for (let rail = 0; rail < RIBS; rail += 1) {
      const angle = rail * Math.PI * 2 / RIBS;
      const first = rail * (SECTIONS + 1);
      for (let section = 0; section < SECTIONS; section += 1) {
        surface(section / SECTIONS, angle, a).y -= 0.016;
        surface((section + 1) / SECTIONS, angle, b).y -= 0.016;
        rod(first + section, a, b);
      }
      a.set(0, runner.position.y, 0);
      surface(0.57, angle, b).y -= 0.022;
      rod(first + SECTIONS, a, b);
    }
    ribs.instanceMatrix.needsUpdate = true;
  }

  setTime(0);
  group.visible = false;
  return { group, setTime };
}
