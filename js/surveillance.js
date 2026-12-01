import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { canvasTexture } from './textures.js';

export const MONITOR_LAYER = 2;
const CAMERA_FIGURE_LAYER = 1;

export function buildSurveillance(hall, sourceFigure) {
  const group = place(hall, new THREE.Group(), -0.94, 0, -2.15);
  group.rotation.y = 0.17;
  const steel = standard(0x474b41, { roughness: 0.6, metalness: 0.32 });
  const stand = standard(0x373c34, { roughness: 0.66, metalness: 0.25 });
  const bevel = standard(0x6b6b5b, { roughness: 0.48, metalness: 0.44 });
  box(group, stand, 0.68, 0.079, 0.45, 0, 0.084, 0);
  box(group, steel, 0.127, 1.16, 0.074, 0, 0.685, -0.041);
  for (const x of [-0.277, 0.277]) {
    for (const z of [-0.159, 0.159]) {
      const foot = place(group, new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.029, 12), stand), x, 0.048, z);
      foot.rotation.z = Math.PI / 2;
    }
  }
  box(group, steel, 0.845, 0.573, 0.34, 0, 1.420, -0.034);
  box(group, bevel, 0.808, 0.529, 0.057, 0, 1.417, 0.160);
  box(group, stand, 0.753, 0.475, 0.029, 0, 1.433, 0.193);
  const target = new THREE.WebGLRenderTarget(320, 200, { minFilter: THREE.LinearFilter });
  const image = new THREE.MeshBasicMaterial({
    map: target.texture, color: 0xaed7bc, toneMapped: false,
  });
  plane(group, image, 0.697, 0.418, 0, 1.438, 0.209);
  const scanlines = canvasTexture(128, 80, (ctx, width, height) => {
    ctx.fillStyle = '#17292255';
    for (let row = 1; row < height; row += 3) ctx.fillRect(0, row, width, 1);
    ctx.fillStyle = '#c7e3cd';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('CAM 02', 7, 11);
    ctx.fillStyle = '#d27760';
    ctx.beginPath();
    ctx.arc(117, 8, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }).texture;
  plane(group, new THREE.MeshBasicMaterial({ map: scanlines, transparent: true, depthWrite: false, toneMapped: false }),
    0.697, 0.418, 0, 1.438, 0.213);
  const status = new THREE.MeshBasicMaterial({ color: 0x89a77b });
  box(group, status, 0.030, 0.019, 0.009, 0.304, 1.191, 0.192);
  group.traverse(object => object.layers.set(MONITOR_LAYER));

  const figure = sourceFigure.clone();
  figure.position.set(-0.23, 0, -4.75);
  figure.rotation.y = Math.PI;
  figure.traverse(object => object.layers.set(CAMERA_FIGURE_LAYER));
  hall.add(figure);
  const camera = new THREE.PerspectiveCamera(56, 320 / 200, 0.065, 25);
  camera.position.set(1.23, 2.46, -8.42);
  camera.layers.enable(CAMERA_FIGURE_LAYER);

  function aim({ yaw, pitch }) {
    camera.lookAt(-yaw * 1.29, 1.11 + pitch * 0.82, -2.83);
  }
  function setVisible(visible) {
    group.visible = figure.visible = visible;
  }
  aim({ yaw: 0, pitch: 0 });
  setVisible(false);

  return {
    group, aim, setVisible,
    render(renderer, scene) {
      const previous = renderer.getRenderTarget();
      try {
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(previous);
      }
    },
  };
}
