import * as THREE from '../vendor/three/three.module.js';
import { place, standard } from './geometry.js';
import { canvasTexture, seededRandom } from './textures.js';

export const PAPER_DRIFT_SECONDS = 5.5;

export function buildPaperDrift(hall) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const stationery = canvasTexture(128, 176, (ctx, width, height) => {
    ctx.fillStyle = '#d5d3bd';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#5f6b59';
    ctx.fillRect(9, 12, 109, 3);
    ctx.fillRect(9, 24, 58, 8);
    ctx.fillStyle = '#6c746363';
    const random = seededRandom(9024);
    for (let row = 0; row < 13; row += 1) {
      const y = 46 + row * 8;
      ctx.fillRect(9, y, 22 + random() * 61, 1.4);
      if (row % 4 === 0) ctx.fillRect(91, y, 24, 1.4);
    }
    ctx.fillStyle = '#785a47af';
    ctx.fillRect(91, 143, 21, 13);
  }).texture;
  const material = standard(0xf9f7e2, { map: stationery, side: THREE.DoubleSide, roughness: 0.76 });
  const random = seededRandom(4211);
  const papers = [
    [-0.64, 1.02, -1.76], [0.07, 1.68, -2.21], [0.70, 1.20, -2.91],
    [0.16, 0.52, -3.41], [-0.96, 1.96, -3.59], [0.95, 2.19, -4.26],
    [-0.27, 1.47, -4.62], [0.32, 1.84, -5.83], [-0.90, 0.81, -6.72],
    [0.88, 1.18, -7.77], [-0.52, 2.13, -8.54], [0.32, 1.49, -10.16],
  ].map(([x, y, z], index) => {
    const geometry = new THREE.PlaneGeometry(0.26 + random() * 0.067, 0.34 + random() * 0.081, 4, 6);
    geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    const mesh = place(group, new THREE.Mesh(geometry, material), x, y, z);
    const phase = random() * Math.PI * 2;
    const side = index % 2 ? -1 : 1;
    return {
      mesh, x, y, z, phase, side,
      tilt: side * (0.30 + random() * 0.72),
      direction: side * (0.33 + random() * 0.46),
      travel: 0.57 + random() * 0.62,
      seconds: 3.9 + random() * 1.6,
    };
  });

  function setTime(time) {
    for (const { mesh, x, y, z, phase, tilt, side, direction, travel, seconds } of papers) {
      const progress = Math.min(1, time / seconds);
      const settle = THREE.MathUtils.smoothstep(progress, 0.68, 1);
      const airborne = 1 - settle;
      const flutter = Math.sin(time * 3.8 + phase);
      const drop = progress * (0.66 + progress * 0.34);
      mesh.position.set(
        x + side * 0.27 * Math.sin(progress * Math.PI * 0.86),
        THREE.MathUtils.lerp(y, 0.023, drop) + 0.06 * Math.sin(progress * Math.PI) * flutter,
        z + drop * travel,
      );
      mesh.rotation.set(
        THREE.MathUtils.lerp(tilt + 0.30 * flutter, -Math.PI / 2, settle),
        (direction + 0.28 * flutter) * airborne,
        direction + side * 1.08 * progress,
      );
      const positions = mesh.geometry.attributes.position;
      for (let vertex = 0; vertex < positions.count; vertex += 1) {
        const edge = positions.getY(vertex) * 5.3;
        const bend = Math.sin(edge * 1.59 + phase + time * 5.2) * 0.029 * edge * edge;
        positions.setZ(vertex, bend * airborne);
      }
      positions.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
  }

  group.visible = false;
  setTime(0);
  return { group, setTime };
}
