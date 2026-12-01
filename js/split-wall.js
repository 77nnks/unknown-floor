import * as THREE from '../vendor/three/three.module.js';
import { box, place, standard } from './geometry.js';

export const WALL_OPEN_SECONDS = 1.65;

export function buildSplitWall(parent, wallX, opening, plaster) {
  const group = place(parent, new THREE.Group(), wallX, 0, (opening.near + opening.far) / 2);
  group.rotation.y = -Math.PI / 2;
  const width = opening.near - opening.far;
  const half = width / 2;
  const height = opening.height;
  const face = plaster.clone();
  face.map = plaster.map.clone();
  face.map.repeat.set(2, 1);
  face.map.needsUpdate = true;
  const edge = standard(0x6b6a5a, { roughness: 0.83 });
  const concrete = standard(0x35433d, { emissive: 0x2b3830, emissiveIntensity: 0.52 });
  const pipe = standard(0x617268, { metalness: 0.38, roughness: 0.51 });
  const heater = standard(0x826853, { metalness: 0.36, roughness: 0.53 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xe1b779, toneMapped: false });
  const seam = [
    [0.095, 0], [-0.037, 0.42], [0.19, 0.74], [-0.11, 1.17],
    [0.078, 1.47], [-0.16, 1.96], [0.096, 2.33], [0.008, height],
  ];

  function section(points) {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.105, bevelEnabled: false });
    const positions = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let index = 0; index < uv.count; index += 1) {
      uv.setXY(index, (positions.getX(index) + half) / width, positions.getY(index) / height);
    }
    return place(group, new THREE.Mesh(geometry, [face, edge]), 0, 0, -0.066);
  }
  const panels = [
    section([[-half, 0], ...seam, [-half, height]]),
    section([[half, height], ...seam.slice().reverse(), [half, 0]]),
  ];

  box(group, concrete, width + 1, height, 0.09, 0, height / 2, -1.46);
  box(group, concrete, width + 1, 0.12, 1.49, 0, -0.064, -0.75);
  box(group, concrete, width + 1, 0.12, 1.49, 0, height + 0.06, -0.75);
  for (const x of [-half - 0.52, half + 0.52]) box(group, concrete, 0.10, height, 1.49, x, height / 2, -0.75);
  for (const y of [0.46, 1.14, 2.16]) box(group, pipe, 3.56, 0.046, 0.051, -0.14, y, -1.32);
  const conduit = new THREE.CylinderGeometry(0.073, 0.073, height - 0.14, 12);
  for (const [x, z] of [[-1.83, -0.56], [-1.47, -0.48], [-1.12, -0.56], [-0.31, -0.93], [0.14, -0.98]]) {
    place(group, new THREE.Mesh(conduit, pipe), x, height / 2, z);
    for (const y of [0.5, 1.38, 2.29]) box(group, heater, 0.22, 0.057, 0.195, x, y, z);
  }
  for (const [x, y, z] of [[-0.73, 1.73, -0.327], [-1.40, 0.55, -0.639]]) {
    box(group, heater, 0.072, 0.51, 0.08, x, y, z);
    box(group, lamp, 0.041, 0.43, 0.026, x, y, z + 0.045);
    place(group, new THREE.PointLight(0xd69b60, 6, 3.2, 2), x, y, z + 0.10);
  }

  function setGap(amount) {
    for (const [index, side] of [-1, 1].entries()) {
      const panel = panels[index];
      panel.position.x = side * amount * 0.69;
      panel.position.z = -0.066 - amount * 0.18;
      panel.rotation.y = side * amount * 0.12;
    }
  }

  group.visible = false;
  return { group, setGap };
}
