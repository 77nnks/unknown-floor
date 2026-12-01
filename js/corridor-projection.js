import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, standard } from './geometry.js';
import { renderToTarget } from './render-target.js';

const SOURCE = [0.98, 2.50, -0.89];
const SCREEN = [-1.54, 0.35, -3.14];

export function buildCorridorProjection(hall) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const image = new THREE.WebGLRenderTarget(448, 448, { minFilter: THREE.LinearFilter });
  const filmCamera = new THREE.PerspectiveCamera(61, 1, 0.06, 43);
  const opticalAxis = place(group, new THREE.Object3D(), ...SCREEN);
  const emitter = place(group, new THREE.SpotLight(0xffca8f, 0, 8.4, 0.50, 0.19, 2), ...SOURCE);
  emitter.target = opticalAxis;
  emitter.map = image.texture;
  emitter.castShadow = true;
  emitter.shadow.mapSize.set(512, 512);
  emitter.shadow.camera.near = 0.11;
  emitter.shadow.normalBias = 0.018;

  const steel = standard(0x637067, { metalness: 0.39, roughness: 0.56 });
  const dark = standard(0x293833, { roughness: 0.44 });
  const glass = standard(0x96734a, { emissive: 0xe8974c, emissiveIntensity: 1.44, roughness: 0.3 });
  const bracket = place(group, new THREE.Group(), SOURCE[0], 2.64, SOURCE[2]);
  box(bracket, steel, 0.33, 0.036, 0.22, 0, 0.138, 0);
  box(bracket, dark, 0.069, 0.22, 0.065, 0, 0.035, 0);
  const projector = place(group, new THREE.Group(), ...SOURCE);
  projector.lookAt(opticalAxis.position);
  beveledBox(projector, steel, 0.31, 0.218, 0.30, 0, 0, -0.211, 0.018);
  const ring = new THREE.CylinderGeometry(0.071, 0.093, 0.101, 20);
  place(projector, new THREE.Mesh(ring, dark), 0, 0, -0.034).rotation.x = Math.PI / 2;
  place(projector, new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 8), glass), 0, 0, 0.012).scale.z = 0.29;
  for (const x of [-0.107, -0.049, 0.049, 0.107]) {
    box(projector, dark, 0.022, 0.008, 0.172, x, -0.114, -0.236);
  }

  function setView(amount, yaw) {
    group.visible = amount > 0;
    emitter.intensity = 222 * amount;
    if (!group.visible) return;
    filmCamera.position.set(0.11 - yaw * 0.63, 1.68, 0.68);
    filmCamera.lookAt(1.34 * yaw, 1.35, -10.0);
    filmCamera.rotateZ(Math.PI);
  }

  setView(0, 0);
  return {
    group, setView,
    render(renderer, scene) {
      group.visible = false;
      try {
        renderToTarget(renderer, image, scene, filmCamera);
      } finally {
        group.visible = true;
      }
    },
  };
}
