import * as THREE from '../vendor/three/three.module.js';

function buildLeafBlade() {
  const positions = [];
  const colors = [];
  const indices = [];
  const columns = [-1, -0.075, 0, 0.075, 1];
  const rows = 12;
  for (let row = 0; row <= rows; row += 1) {
    const progress = row / rows;
    const curve = Math.sin(Math.PI * progress);
    const width = Math.max(0.001, curve ** 0.78 * (1.13 - 0.24 * progress));
    const spine = 0.38 * curve - 0.36 * progress * progress;
    for (const side of columns) {
      const cup = 0.59 * Math.abs(side) * curve;
      const light = 0.97 - 0.16 * Math.abs(side) + (side === 0 ? 0.18 * curve : 0);
      positions.push(side * width, spine - cup, 2 * progress - 1);
      colors.push(light * 0.99, light, light * 0.97);
    }
    if (row === 0) continue;
    const previous = (row - 1) * columns.length;
    for (let column = 0; column < columns.length - 1; column += 1) {
      const a = previous + column;
      const b = a + columns.length;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export const leafBlade = buildLeafBlade();
