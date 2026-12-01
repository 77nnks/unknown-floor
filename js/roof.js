import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { canvasTexture, seededRandom } from './textures.js';

export function buildRoof(hall, wallX, doorZ, opening) {
  const roof = place(hall, new THREE.Group(), wallX, 0, doorZ);
  const concrete = standard(0x4e626c, { emissive: 0x243745, emissiveIntensity: 0.39 });
  const steel = standard(0x324652, { metalness: 0.33, roughness: 0.63, emissive: 0x182936, emissiveIntensity: 0.59 });
  const cap = standard(0x6b7881, { metalness: 0.34, roughness: 0.5 });
  const span = opening.near - opening.far;
  const openingCenter = (opening.near + opening.far) / 2 - doorZ;
  for (const z of [opening.near - doorZ, opening.far - doorZ]) {
    box(roof, steel, 0.21, opening.height, 0.128, -0.032, opening.height / 2, z);
  }
  box(roof, steel, 0.21, 0.128, span, -0.032, opening.height - 0.064, openingCenter);
  box(roof, cap, 0.23, 0.028, span, 0, 0.012, openingCenter);
  box(roof, concrete, 5.95, 0.16, 19.0, 2.97, -0.087, -7.25);
  box(roof, concrete, 0.19, 0.56, 19.0, 5.85, 0.24, -7.25);
  box(roof, concrete, 5.95, 0.56, 0.19, 2.97, 0.24, -16.72);
  for (const y of [0.80, 1.10]) {
    box(roof, steel, 0.040, 0.042, 18.95, 5.85, y, -7.25);
    box(roof, steel, 5.88, 0.042, 0.040, 2.95, y, -16.72);
  }
  for (let post = 0; post < 10; post += 1) {
    box(roof, steel, 0.056, 0.58, 0.056, 5.85, 0.82, 1.75 - post * 2.03);
  }
  for (const x of [0.23, 1.98, 3.91]) {
    box(roof, steel, 0.056, 0.58, 0.056, x, 0.82, -16.72);
  }

  for (const [x, z, height] of [[1.01, -4.72, 0.63], [2.22, -8.16, 0.85], [2.91, -11.87, 0.48]]) {
    box(roof, concrete, 0.70, 0.17, 0.64, x, 0.057, z);
    box(roof, steel, 0.53, height, 0.50, x, height / 2 + 0.06, z);
    box(roof, cap, 0.65, 0.099, 0.61, x, height + 0.09, z);
    for (const offset of [0.22, 0.28, 0.34]) {
      box(roof, steel, 0.47, 0.021, 0.016, x, offset, z + 0.263);
    }
  }
  for (const z of [-3, -6, -9, -12, -15]) {
    box(roof, steel, 5.75, 0.007, 0.017, 2.9, -0.003, z);
  }
  box(roof, concrete, 0.48, 0.10, 0.48, 1.62, 0.042, -8.39);
  box(roof, steel, 0.052, 2.16, 0.054, 1.62, 1.10, -8.39);
  for (const y of [1.69, 1.94]) box(roof, steel, 0.55, 0.037, 0.043, 1.62, y, -8.39);
  const marker = new THREE.MeshBasicMaterial({ color: 0xe49471, fog: false, toneMapped: false });
  place(roof, new THREE.Mesh(new THREE.SphereGeometry(0.061, 10, 7), marker), 1.62, 2.204, -8.39);

  const skyMap = canvasTexture(128, 128, (ctx, width, height) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#0c1423');
    gradient.addColorStop(0.70, '#202f41');
    gradient.addColorStop(1, '#486273');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }).texture;
  const sky = new THREE.MeshBasicMaterial({ map: skyMap, fog: false, toneMapped: false });
  plane(roof, sky, 18.0, 13.0, 9.0, 2.9, -27.5);
  plane(roof, sky, 29.0, 13.0, 17.5, 2.9, -13.3).rotation.y = -Math.PI / 2;

  const dark = new THREE.MeshBasicMaterial({ color: 0x1a2837, fog: false, toneMapped: false });
  const darker = new THREE.MeshBasicMaterial({ color: 0x142231, fog: false, toneMapped: false });
  const warmWindows = [];
  const coolWindows = [];
  const random = seededRandom(5168);
  for (const [x, z, width, height, depth] of [
    [0.57, -21.2, 1.7, 6.1, 2.4], [3.02, -21.6, 1.7, 5.4, 2.2], [5.39, -21.5, 2.1, 7.9, 2.21],
    [7.48, -23.5, 1.8, 6.9, 2.4], [9.67, -22.3, 2.15, 8.6, 2.6], [6.92, -16.9, 1.4, 5.9, 2.8],
  ]) {
    const bottom = -5.26;
    box(roof, random() < 0.5 ? dark : darker, width, height, depth, x, bottom + height / 2, z);
    box(roof, dark, width + 0.15, 0.16, depth + 0.06, x, bottom + height, z);
    for (let story = 0; story < Math.floor(height / 0.53); story += 1) {
      for (const offset of [-0.30, 0.03, 0.36]) {
        if (random() < 0.48) continue;
        const lights = random() < 0.53 ? warmWindows : coolWindows;
        lights.push([x + offset * width, bottom + story * 0.53 + 0.27, z + depth / 2 + 0.006]);
      }
    }
  }

  const pane = new THREE.PlaneGeometry(0.187, 0.125);
  const transform = new THREE.Matrix4();
  for (const [color, windows] of [[0xc0aa78, warmWindows], [0x819fae, coolWindows]]) {
    const material = new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false });
    const lights = new THREE.InstancedMesh(pane, material, windows.length);
    windows.forEach(([x, y, z], index) => lights.setMatrixAt(index, transform.makeTranslation(x, y, z)));
    roof.add(lights);
  }
  place(roof, new THREE.PointLight(0x779fcc, 11.4, 4.9, 2), 0.51, 1.97, -0.65);
  roof.visible = false;
  return roof;
}
