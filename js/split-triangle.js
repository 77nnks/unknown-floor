import * as THREE from '../vendor/three/three.module.js';
import { place, standard } from './geometry.js';
import { OBSERVER_POSITION } from './view.js';

const IMAGE_DEPTH = -4.15;
const CORNERS = [[-0.72, 0.86], [0.74, 0.86], [0.02, 2.24]];
const LOCAL_AXIS = new THREE.Vector3(0, 0, 1);

function outline(path, half, bevel) {
  path.moveTo(-half + bevel, -half);
  path.lineTo(half - bevel, -half);
  path.lineTo(half, -half + bevel);
  path.lineTo(half, half - bevel);
  path.lineTo(half - bevel, half);
  path.lineTo(-half + bevel, half);
  path.lineTo(-half, half - bevel);
  path.lineTo(-half, -half + bevel);
  path.closePath();
}

export function buildSplitTriangle(hall) {
  const triangle = place(hall, new THREE.Group(), 0, 0, 0);
  const surface = standard(0x967e59, { metalness: 0.43, roughness: 0.41, emissive: 0x34251a, emissiveIntensity: 0.23 });
  const edge = standard(0x574b37, { roughness: 0.58, metalness: 0.28 });
  const { height, depth } = OBSERVER_POSITION;

  for (const [first, last, z] of [[0, 1, -2.99], [0, 2, -5.49], [1, 2, -8.32]]) {
    const scale = (depth - z) / (depth - IMAGE_DEPTH);
    const [start, end] = [CORNERS[first], CORNERS[last]].map(([x, y]) =>
      new THREE.Vector3(x * scale, height + (y - height) * scale, z),
    );
    const direction = end.sub(start);
    const section = new THREE.Shape();
    const inside = new THREE.Path();
    outline(section, 0.071 * scale, 0.012 * scale);
    outline(inside, 0.047 * scale, 0.007 * scale);
    section.holes.push(inside);
    const rail = place(triangle, new THREE.Mesh(new THREE.ExtrudeGeometry(section, {
      depth: direction.length(), bevelEnabled: false,
    }), [edge, surface]), start.x, start.y, start.z);
    rail.quaternion.setFromUnitVectors(LOCAL_AXIS, direction.normalize());
  }

  triangle.visible = false;
  return triangle;
}
