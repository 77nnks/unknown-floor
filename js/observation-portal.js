import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { renderToTarget } from './render-target.js';
import { signTexture } from './textures.js';

function nightOffice() {
  const scene = new THREE.Scene();
  scene.position.y = 0.86;
  scene.background = new THREE.Color(0x121c1c);
  scene.fog = new THREE.FogExp2(0x162725, 0.094);
  scene.add(new THREE.HemisphereLight(0x9ab5b3, 0x444b3c, 1.16));
  const wall = standard(0x58706a);
  const ceiling = standard(0x3a4e4b);
  const floor = standard(0x555f54);
  const edge = standard(0x36433d, { metalness: 0.23, roughness: 0.58 });
  const steel = standard(0x758276, { metalness: 0.34, roughness: 0.52 });
  const wood = standard(0x746554, { roughness: 0.78 });
  const shade = standard(0x345c52, { metalness: 0.31, roughness: 0.51 });
  const paper = standard(0xd8d2b6, { roughness: 0.83 });

  box(scene, floor, 6.96, 0.13, 5.42, -1.02, -1.945, -2.71);
  box(scene, ceiling, 6.96, 0.11, 5.42, -1.02, 0.895, -2.71);
  for (const x of [-4.46, 2.42]) {
    box(scene, wall, 0.13, 2.89, 5.50, x, -0.481, -2.70);
    box(scene, edge, 0.192, 0.129, 5.41, x, -1.805, -2.70);
  }
  box(scene, wall, 6.96, 2.89, 0.12, -1.02, -0.481, -5.41);
  box(scene, edge, 6.96, 0.128, 0.14, -1.02, -1.805, -5.34);
  for (const x of [-3.43, -2.31, -1.19, -0.07, 1.05]) {
    box(scene, edge, 0.018, 0.52, 0.016, x, -0.45, -5.34);
  }
  for (const z of [-4.6, -3.43, -2.26, -1.09]) {
    box(scene, edge, 6.87, 0.004, 0.014, -1.02, -1.878, z);
  }

  const desk = place(scene, new THREE.Group(), -2.36, -1.875, -2.10);
  desk.rotation.y = 0.08;
  box(desk, wood, 1.82, 0.092, 0.76, 0, 0.74, 0);
  box(desk, edge, 1.67, 0.25, 0.035, 0, 0.56, -0.296);
  for (const x of [-0.774, 0.729]) {
    for (const z of [-0.291, 0.291]) box(desk, edge, 0.055, 0.686, 0.058, x, 0.343, z);
  }
  box(desk, steel, 0.394, 0.648, 0.625, -0.558, 0.348, 0.014);
  for (const y of [0.151, 0.343, 0.539]) {
    box(desk, edge, 0.379, 0.168, 0.019, -0.558, y, 0.333);
    box(desk, steel, 0.144, 0.020, 0.023, -0.558, y + 0.031, 0.353);
  }
  for (const [x, y, z, angle] of [[-0.423, 0.792, 0.194, 0.22], [-0.408, 0.799, 0.182, -0.13], [-0.393, 0.808, 0.174, 0.06]]) {
    box(desk, paper, 0.263, 0.005, 0.198, x, y, z).rotation.y = angle;
  }
  const lamp = place(desk, new THREE.Group(), 0.313, 0.786, -0.130);
  place(lamp, new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.127, 0.039, 18), shade), 0, 0.012, 0);
  const stem = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(0, 0.54, -0.097),
    new THREE.Vector3(0.128, 0.59, 0.023));
  place(lamp, new THREE.Mesh(new THREE.TubeGeometry(stem, 20, 0.019, 8), steel), 0, 0.034, 0);
  place(lamp, new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.196, 0.150, 22, 1, true), shade),
    0.138, 0.538, 0.039).rotation.z = -0.18;
  const bulb = new THREE.MeshBasicMaterial({ color: 0xffdc9c, toneMapped: false });
  place(lamp, new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 8), bulb), 0.121, 0.476, 0.041);
  place(lamp, new THREE.PointLight(0xffc989, 10.7, 3.55, 2), 0.12, 0.407, 0.051);

  const chair = place(scene, new THREE.Group(), -1.89, -1.872, -1.33);
  chair.rotation.y = -0.61;
  box(chair, edge, 0.468, 0.070, 0.446, 0, 0.49, 0.0);
  box(chair, edge, 0.448, 0.324, 0.068, 0, 0.779, 0.211);
  for (const x of [-0.171, 0.171]) {
    box(chair, steel, 0.037, 0.842, 0.042, x, 0.431, 0.193);
    box(chair, steel, 0.037, 0.472, 0.041, x, 0.236, -0.179);
  }

  const cabinet = place(scene, new THREE.Group(), -3.46, -1.875, -3.48);
  box(cabinet, steel, 0.89, 1.448, 0.474, 0, 0.726, 0);
  for (const y of [0.260, 0.625, 0.990, 1.355]) {
    box(cabinet, edge, 0.832, 0.330, 0.02, 0, y - 0.037, 0.247);
    box(cabinet, steel, 0.191, 0.029, 0.028, 0, y, 0.274);
  }
  const label = standard(0xffffff, { map: signTexture('宿直室', 'NIGHT OFFICE', '#d8cdb1', '#4d5f53') });
  plane(scene, label, 0.835, 0.24, -4.383, -0.28, -2.64).rotation.y = Math.PI / 2;
  place(scene, new THREE.PointLight(0x86b5ac, 3.2, 6.0, 2), -1.62, 0.63, -0.82);
  return scene;
}

export function buildObservationPortal(frame) {
  const width = 0.697;
  const height = 0.701;
  const centerY = 0.008;
  const glassZ = 0.096;
  const scene = nightOffice();
  const view = new THREE.PerspectiveCamera();
  const eye = new THREE.Vector3();
  const target = new THREE.WebGLRenderTarget(384, 384, { minFilter: THREE.LinearFilter });
  const glass = new THREE.MeshBasicMaterial({ map: target.texture, transparent: true, depthWrite: false, toneMapped: false });
  const pane = plane(frame, glass, width, height, 0, centerY, glassZ);
  const spill = place(frame, new THREE.PointLight(0xf0bb81, 0, 1.45, 2), -0.07, -0.14, 0.23);
  pane.visible = false;
  spill.visible = false;

  return {
    pane,
    setCoverage(amount) {
      pane.visible = spill.visible = amount > 0;
      glass.opacity = amount;
      spill.intensity = 0.79 * amount * amount;
    },
    render(renderer, camera) {
      frame.worldToLocal(camera.getWorldPosition(eye));
      eye.y -= centerY;
      eye.z -= glassZ;
      view.position.copy(eye);
      view.near = eye.z;
      view.far = 24;
      // The near plane coincides with the glass, so the pane is an aperture into the room.
      view.projectionMatrix.makePerspective(-width / 2 - eye.x, width / 2 - eye.x,
        height / 2 - eye.y, -height / 2 - eye.y, view.near, view.far);
      view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
      renderToTarget(renderer, target, scene, view);
    },
  };
}
