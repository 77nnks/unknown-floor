import * as THREE from '../vendor/three/three.module.js';
import { place, standard } from './geometry.js';
import { leafBlade } from './leaf-blade.js';

export const GROWTH_SECONDS = 5.1;

export function buildVines(hall, plant) {
  const group = place(hall, new THREE.Group(), plant.position.x, 0, plant.position.z);
  const stem = standard(0x435230, { roughness: 0.85 });
  const blade = standard(0x547046, { roughness: 0.71, side: THREE.DoubleSide, vertexColors: true });
  const youngBlade = standard(0x778b54, { roughness: 0.74, side: THREE.DoubleSide, vertexColors: true });
  const tipMaterial = standard(0x778b54, { roughness: 0.74 });
  const tipGeometry = new THREE.SphereGeometry(1, 9, 6);
  const pathSteps = 48;
  const radialSteps = 7;

  function shoot(points, radius, leafCount, delay) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    const geometry = new THREE.TubeGeometry(curve, pathSteps, radius, radialSteps, false);
    const mesh = new THREE.Mesh(geometry, stem);
    group.add(mesh);
    const tip = place(group, new THREE.Mesh(tipGeometry, tipMaterial), 0, 0, 0);
    tip.scale.setScalar(radius * 1.32);
    const leaves = [];
    for (let index = 0; index < leafCount; index += 1) {
      const progress = 0.19 + 0.73 * index / leafCount;
      const point = curve.getPointAt(progress);
      const tangent = curve.getTangentAt(progress);
      const side = index % 2 ? 1 : -1;
      const leaf = place(group, new THREE.Mesh(leafBlade, index % 3 ? blade : youngBlade),
        point.x - side * tangent.z * 0.086, point.y + 0.020, point.z + side * tangent.x * 0.086);
      leaf.rotation.set(0.07, Math.atan2(tangent.x, tangent.z) - side * 0.77, side * 0.16);
      const length = 0.197 - 0.043 * progress;
      leaves.push({ leaf, progress, length });
    }
    return { curve, mesh, tip, leaves, delay };
  }

  const shoots = [
    shoot([
      [-0.097, 0.36, 0.048], [-0.235, 0.178, 0.117], [-0.40, 0.055, 0.21],
      [-0.72, 0.045, 0.31], [-0.98, 0.045, 0.66], [-1.34, 0.053, 0.73],
      [-1.56, 0.044, 1.14], [-1.98, 0.044, 1.28], [-2.10, 0.045, 1.78],
      [-2.40, 0.075, 2.18], [-2.59, 0.12, 2.38],
    ], 0.024, 13, 0),
    shoot([
      [-0.09, 0.33, -0.08], [-0.17, 0.176, -0.25], [-0.33, 0.048, -0.36],
      [-0.49, 0.043, -0.63], [-0.78, 0.044, -0.79], [-0.67, 0.049, -1.07],
      [-0.91, 0.046, -1.32], [-0.87, 0.078, -1.67],
    ], 0.018, 10, 0.68),
  ];

  function setTime(seconds) {
    for (const { curve, mesh, tip, leaves, delay } of shoots) {
      const age = THREE.MathUtils.clamp((seconds - delay) / (GROWTH_SECONDS - delay), 0, 1);
      const progress = age * (2 - age);
      const segment = Math.floor(pathSteps * progress);
      mesh.geometry.setDrawRange(0, segment * radialSteps * 6);
      tip.visible = segment > 0;
      curve.getPointAt(segment / pathSteps, tip.position);
      for (const { leaf, progress: root, length } of leaves) {
        const growth = THREE.MathUtils.smoothstep(progress, root, root + 0.12);
        leaf.visible = growth > 0;
        leaf.scale.set(length * 0.48 * growth, 0.025 * growth, length * growth);
      }
    }
  }

  group.visible = false;
  setTime(0);
  return { group, setTime };
}
