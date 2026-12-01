import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';

export function buildFloatingTiles(hall, width, depth, material) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const columns = 4;
  const rows = 4;
  const tileWidth = width / columns;
  const tileDepth = depth / 20;
  const near = -3 * tileDepth;
  const far = near - rows * tileDepth;
  const middle = (near + far) / 2;
  const span = near - far;
  const edge = standard(0x4c564e, { roughness: 0.74 });
  const pit = standard(0x263630, { emissive: 0x172821, emissiveIntensity: 0.44 });
  const frame = standard(0x535a4b, { metalness: 0.34, roughness: 0.63 });
  const indicator = new THREE.MeshBasicMaterial({ color: 0xba8d5e, toneMapped: false });

  function surface(parent, across, along, x, y, z, atlasX = x, atlasZ = z) {
    const mesh = plane(parent, material, across, along, x, y, z);
    mesh.rotation.x = -Math.PI / 2;
    const uv = mesh.geometry.attributes.uv;
    for (let index = 0; index < uv.count; index += 1) {
      const worldX = atlasX + (uv.getX(index) - 0.5) * across;
      const worldZ = atlasZ + (0.5 - uv.getY(index)) * along;
      uv.setXY(index, worldX / width + 0.5, -worldZ / depth);
    }
  }

  surface(group, width, -near, 0, 0, near / 2);
  surface(group, width, depth + far, 0, 0, (far - depth) / 2);
  box(group, pit, width, 0.11, span, 0, -0.586, middle);
  for (const z of [near, far]) box(group, edge, width, 0.515, 0.078, 0, -0.258, z);
  for (const side of [-1, 1]) {
    box(group, pit, 0.096, 0.555, span, side * (width / 2 - 0.038), -0.278, middle);
    box(group, frame, 0.076, 0.045, span, side * (width / 2 - 0.096), -0.207, middle);
    for (const z of [near - 0.21, far + 0.21]) {
      box(group, indicator, 0.054, 0.037, 0.24, side * (width / 2 - 0.129), -0.211, z);
    }
  }
  for (let row = 0; row <= rows; row += 1) {
    box(group, frame, width - 0.16, 0.055, 0.091, 0, -0.396, near - row * tileDepth);
  }
  for (const x of [-tileWidth, 0, tileWidth]) box(group, frame, 0.083, 0.052, span, x, -0.388, middle);

  const plates = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = -width / 2 + (column + 0.5) * tileWidth;
      const z = near - (row + 0.5) * tileDepth;
      const tile = place(group, new THREE.Group(), x, 0, z);
      const across = tileWidth - 0.033;
      const along = tileDepth - 0.033;
      box(tile, edge, across, 0.092, along, 0, -0.047, 0);
      surface(tile, across, along, 0, 0.001, 0, x, z);
      plates.push({ x, z, tile });
    }
  }

  function aim({ yaw, pitch }) {
    const focusX = -yaw * 2.25;
    const focusZ = middle - pitch * 4.9;
    for (const { x, z, tile } of plates) {
      const dx = x - focusX;
      const dz = z - focusZ;
      const lift = 0.78 * Math.exp(-1.46 * (dx * dx + 0.57 * dz * dz));
      tile.position.y = 0.19 + lift + (Math.sin(x * 2 + z * 1.4) + 1) * 0.027;
      tile.rotation.set(dz * lift * 0.23, 0, -dx * lift * 0.21);
    }
  }

  aim({ yaw: 0, pitch: 0 });
  group.visible = false;
  return { group, aim };
}
