import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { renderToTarget } from './render-target.js';
import { OBSERVER_POSITION } from './view.js';

const CUTS = [0, 0.29, 0.66, 1];
const DEPTHS = [-0.87, -3.85, -2.03];
const SLIDE = [-0.35, 0.04, 0.39];
const ROTATION = [0.22, -0.23, 0.20];

function buildBraces(panel, material, size) {
  const { width, height } = size;
  const edge = width / 2 - 0.073;
  const low = -height / 2 + 0.31;
  const high = height / 2 - 0.39;
  const rear = -0.67;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const span = new THREE.Vector3();
  const vertical = new THREE.Vector3(0, 1, 0);
  function strut(start, end) {
    a.fromArray(start);
    b.fromArray(end);
    span.subVectors(b, a);
    const midpoint = a.lerp(b, 0.5);
    const piece = box(panel, material, 0.041, span.length(), 0.049, midpoint.x, midpoint.y, midpoint.z);
    piece.quaternion.setFromUnitVectors(vertical, span.normalize());
  }
  for (const x of [-edge, edge]) {
    strut([x, low, -0.011], [x, high, -0.011]);
    strut([x, low, rear], [x, high, -0.011]);
    strut([x, low, -0.011], [x, low, rear]);
  }
  strut([-edge, low, rear], [edge, low, rear]);
  strut([-edge, low, -0.010], [edge, high, -0.010]);
}

export function buildPaintedHall(parent, hall, width, height) {
  const group = place(parent, new THREE.Group(), 0, 0, 0);
  const target = new THREE.WebGLRenderTarget(832, 688, { minFilter: THREE.LinearFilter });
  const camera = new THREE.PerspectiveCamera();
  const { depth, height: eyeHeight } = OBSERVER_POSITION;
  camera.position.set(0, eyeHeight, depth);
  camera.near = depth + 0.018;
  camera.far = 40;
  const fraction = camera.near / depth;
  camera.projectionMatrix.makePerspective(-width / 2 * fraction, width / 2 * fraction,
    (height - eyeHeight) * fraction, -eyeHeight * fraction, camera.near, camera.far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  const print = new THREE.MeshBasicMaterial({ map: target.texture, fog: false });
  const wood = standard(0x484032, { emissive: 0x39281c, emissiveIntensity: 0.33 });
  const frame = standard(0x685c45, { roughness: 0.67 });
  const black = new THREE.MeshBasicMaterial({ color: 0x0d1410 });
  const panels = [];
  const paperThickness = 0.044;
  for (const [index, z] of DEPTHS.entries()) {
    const first = CUTS[index];
    const last = CUTS[index + 1];
    const scale = (depth - z) / depth;
    const boardWidth = width * (last - first) * scale;
    const boardHeight = height * scale;
    const x = width * ((first + last) / 2 - 0.5) * scale;
    const y = eyeHeight + (height / 2 - eyeHeight) * scale;
    const panel = place(group, new THREE.Group(), x, y, z);
    box(panel, wood, boardWidth, boardHeight, paperThickness, 0, 0, -paperThickness / 2);
    const sheet = plane(panel, print, boardWidth, boardHeight, 0, 0, 0.0015);
    const uv = sheet.geometry.attributes.uv;
    for (let vertex = 0; vertex < uv.count; vertex += 1) {
      uv.setX(vertex, THREE.MathUtils.lerp(first, last, uv.getX(vertex)));
    }
    for (const side of [-1, 1]) {
      box(panel, frame, 0.019, boardHeight, 0.045, side * (boardWidth / 2 + 0.010), 0, -0.022);
    }
    buildBraces(panel, frame, { width: boardWidth, height: boardHeight });
    panels.push({ panel, x, z });
  }

  box(group, black, 14, 10, 0.16, 0, 1.75, -8.10);
  box(group, black, 14, 0.11, 8.0, 0, -0.56, -4.37);
  place(group, new THREE.PointLight(0xe3ad70, 25, 7.5, 2), -0.34, 2.47, -3.24);
  place(group, new THREE.PointLight(0xc6c4a4, 8.5, 5.0, 2), 1.12, 0.33, -2.22);
  group.visible = false;
  let dirty = true;

  return {
    group,
    aim(amount, yaw) {
      const visible = amount > 0.23;
      if (group.visible && !visible) dirty = true;
      group.visible = visible;
      hall.visible = !visible;
      if (!visible) return;
      for (const [index, { panel, x, z }] of panels.entries()) {
        panel.position.x = x + SLIDE[index] * amount;
        panel.position.z = z + (index === 1 ? 0.21 : -0.085) * amount;
        panel.rotation.y = yaw * ROTATION[index] + SLIDE[index] * 0.45 * amount;
      }
    },
    invalidate() { dirty = true; },
    render(renderer, scene) {
      if (!dirty) return;
      group.visible = false;
      hall.visible = true;
      try {
        renderToTarget(renderer, target, scene, camera);
        dirty = false;
      } finally {
        hall.visible = false;
        group.visible = true;
      }
    },
  };
}
