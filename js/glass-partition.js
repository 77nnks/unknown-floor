import * as THREE from '../vendor/three/three.module.js';
import { box, place, standard } from './geometry.js';
import { seededRandom } from './textures.js';

export function buildGlassPartition(hall) {
  const group = place(hall, new THREE.Group(), 0, 1.42, -3.72);
  const width = 2.61;
  const height = 1.88;
  const frame = standard(0x68726a, { metalness: 0.48, roughness: 0.53 });
  for (const side of [-1, 1]) {
    box(group, frame, 0.065, height + 0.063, 0.064, side * width / 2, 0, 0);
    box(group, frame, width, 0.058, 0.061, 0, side * height / 2, 0);
  }
  const glass = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec3 glassNormal;
      varying vec3 toEye;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        glassNormal = normalMatrix * normal;
        toEye = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 glassNormal;
      varying vec3 toEye;
      void main() {
        float edge = 1.0 - abs(dot(normalize(glassNormal), normalize(toEye)));
        float sheen = edge * edge;
        gl_FragColor = vec4(vec3(0.31, 0.56, 0.53) + sheen * vec3(0.35, 0.29, 0.23), 0.13 + 0.51 * sheen);
        #include <colorspace_fragment>
      }
    `,
  });
  const rim = new THREE.LineBasicMaterial({ color: 0xc2ddcb, transparent: true, opacity: 0.67, depthWrite: false });
  const random = seededRandom(5913);
  const columns = 4;
  const rows = 4;
  const grid = Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: columns + 1 }, (_, column) => {
    const x = width * (column / columns - 0.5);
    const y = height * (row / rows - 0.5);
    const jitterX = column === 0 || column === columns ? 0 : (random() - 0.5) * 0.36;
    const jitterY = row === 0 || row === rows ? 0 : (random() - 0.5) * 0.29;
    return new THREE.Vector3(x + jitterX, y + jitterY, 0);
  }));
  const pieces = [];

  function addShard(vertices) {
    const center = new THREE.Vector3();
    vertices.forEach(point => center.add(point));
    center.multiplyScalar(1 / vertices.length);
    const shape = vertices.map(point => point.clone().sub(center));
    const localPositions = new THREE.BufferGeometry().setFromPoints(shape);
    localPositions.computeVertexNormals();
    const piece = place(group, new THREE.Group(), center.x, center.y, 0);
    piece.add(new THREE.Mesh(localPositions, glass));
    piece.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(shape), rim));
    const movement = new THREE.Vector3(center.x * 0.30 + (random() - 0.5) * 0.48,
      center.y * 0.19 + (random() - 0.5) * 0.43, -1.09 + random() * 2.31);
    const rotation = [0.37 + random() * 0.75, -1.05 + random() * 2.1, -0.65 + random() * 1.3];
    pieces.push({ piece, center, movement, rotation });
  }

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const a = grid[row][column];
      const b = grid[row][column + 1];
      const c = grid[row + 1][column];
      const d = grid[row + 1][column + 1];
      if ((row + column) % 2) {
        addShard([a, b, d]);
        addShard([a, d, c]);
      } else {
        addShard([a, b, c]);
        addShard([b, d, c]);
      }
    }
  }

  function aim({ pitch }) {
    const spread = 1 - THREE.MathUtils.smoothstep(pitch, -0.30, 0.29);
    rim.opacity = 0.24 + 0.43 * spread;
    for (const { piece, center, movement, rotation } of pieces) {
      piece.position.copy(center).addScaledVector(movement, spread);
      piece.rotation.set(spread * rotation[0], spread * rotation[1], spread * rotation[2]);
    }
  }

  aim({ pitch: 0 });
  group.visible = false;
  return { group, aim };
}
