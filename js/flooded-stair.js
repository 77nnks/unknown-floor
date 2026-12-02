import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { seededRandom } from './textures.js';

const SURFACE = 2.29;
const ROOM_WIDTH = 6.92;
const LENGTH = 13.40;
const MIDDLE = -7.77;
const STEPS = 18;
const TREAD = 0.382;
const RISE = 0.148;
export const FLOODED_SECONDS = 7.4;

export function buildFloodedStair(parent, wallX, opening, dryWall, nearWall) {
  const group = place(parent, new THREE.Group(), wallX, 0, 0);
  const stone = standard(0x3d6570, { emissive: 0x102f39, emissiveIntensity: 0.47, roughness: 0.83 });
  const concrete = standard(0x426269, { emissive: 0x152c37, emissiveIntensity: 0.59, roughness: 0.78 });
  const rail = standard(0x537980, { emissive: 0x23434a, emissiveIntensity: 0.42, metalness: 0.48, roughness: 0.47 });
  const grips = standard(0x3c4e4c, { emissive: 0x1e3a36, emissiveIntensity: 0.61, roughness: 0.77 });
  const nosing = standard(0x88a8aa, { emissive: 0x395f69, emissiveIntensity: 0.48, roughness: 0.56 });
  const stepWidth = 1.58;
  const landingLength = 0.68;
  const floorY = -STEPS * RISE;
  box(group, dryWall, 0.075, opening.height, -opening.near, 0.027, opening.height / 2, opening.near / 2);
  box(group, concrete, ROOM_WIDTH, 0.16, LENGTH, ROOM_WIDTH / 2, floorY - 0.075, MIDDLE);
  for (const z of [MIDDLE - LENGTH / 2, MIDDLE + LENGTH / 2]) {
    box(group, stone, ROOM_WIDTH, 6.02, 0.13, ROOM_WIDTH / 2, -0.30, z);
    for (const x of [0.45, 2.20, 3.95, 5.70]) {
      box(group, concrete, 0.15, 5.90, 0.18, x, -0.32, z + Math.sign(MIDDLE - z) * 0.094);
    }
  }
  box(group, concrete, 0.12, 6.02, LENGTH, ROOM_WIDTH, -0.30, MIDDLE);
  box(group, stone, ROOM_WIDTH, 0.12, LENGTH, ROOM_WIDTH / 2, SURFACE + 0.40, MIDDLE);

  const stair = place(group, new THREE.Group(), 0.82, 0, -6.29);
  stair.rotation.y = 1.27;
  box(stair, stone, landingLength + 0.04, 0.21, stepWidth, landingLength / 2, -0.116, 0);
  for (let index = 0; index < STEPS; index += 1) {
    const x = landingLength + TREAD * (index + 0.5);
    const y = -RISE * (index + 1);
    box(stair, index % 2 ? stone : concrete, TREAD + 0.012, RISE * 1.38, stepWidth, x, y - RISE * 0.69, 0);
    box(stair, nosing, 0.047, 0.012, stepWidth - 0.055, x + TREAD * 0.34, y + 0.004, 0);
  }
  box(stair, concrete, 0.94, 0.16, stepWidth, landingLength + TREAD * STEPS + 0.43, floorY - 0.078, 0);
  const span = new THREE.Vector3(TREAD * STEPS, -RISE * STEPS, 0);
  const upright = new THREE.Vector3(0, 1, 0);
  const bar = new THREE.CylinderGeometry(0.033, 0.033, span.length(), 12);
  const leg = new THREE.CylinderGeometry(0.024, 0.029, 0.86, 10);
  for (const z of [-0.739, 0.739]) {
    for (const y of [0.55, 0.86]) {
      place(stair, new THREE.Mesh(bar, rail), landingLength + span.x / 2, span.y / 2 + y, z)
        .quaternion.setFromUnitVectors(upright, span.clone().normalize());
    }
    for (let index = 0; index <= STEPS; index += 3) {
      place(stair, new THREE.Mesh(leg, rail), landingLength + index * TREAD, -index * RISE + 0.43, z);
    }
  }
  const lamp = new THREE.MeshBasicMaterial({ color: 0x94dcdb, toneMapped: false });
  const lowerLamp = new THREE.MeshBasicMaterial({ color: 0x507f96, toneMapped: false });
  for (const [x, y, z, material] of [[1.5, 1.14, -6.46, lamp], [2.63, -0.18, -8.53, lamp], [3.76, -1.37, -12.2, lowerLamp]]) {
    box(group, grips, 1.19, 0.18, 0.16, x, y, z);
    box(group, material, 1.035, 0.057, 0.021, x, y, z + 0.096);
    place(group, new THREE.PointLight(material.color, 11.5, 4.3, 2), x, y, z + 0.36);
  }
  place(group, new THREE.PointLight(0x98d7de, 8.3, 4.2, 2), 1.90, 1.37, -2.90);

  const uniforms = { time: { value: 0 }, sheen: { value: 0.28 } };
  const water = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float time;
      varying vec3 waterPoint;
      void main() {
        vec3 p = position;
        p.z += sin(4.8 * p.x + 2.5 * p.y + time * 2.2) * 0.043
          + sin(2.3 * p.x - 5.1 * p.y - time * 1.6) * 0.027;
        waterPoint = (modelMatrix * vec4(p, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(waterPoint, 1.0);
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform float sheen;
      varying vec3 waterPoint;
      void main() {
        vec2 p = waterPoint.xz;
        float v = sin(7.9 * p.x + 6.4 * p.y + 1.7 * time)
          + sin(10.6 * p.x - 7.7 * p.y - 1.4 * time);
        float glint = pow(max(0.0, v * 0.5), 6.0);
        float angle = 1.0 - abs(normalize(cameraPosition - waterPoint).y);
        vec3 color = mix(vec3(0.025, 0.16, 0.24), vec3(0.47, 0.86, 0.88), glint);
        gl_FragColor = vec4(color, 0.32 + 0.22 * angle + sheen * glint * 0.28);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  place(group, new THREE.Mesh(new THREE.PlaneGeometry(ROOM_WIDTH, LENGTH, 32, 27), water),
    ROOM_WIDTH / 2, SURFACE, MIDDLE).rotation.x = -Math.PI / 2;
  const haze = new THREE.MeshBasicMaterial({ color: 0x518da5, transparent: true, opacity: 0.10, depthWrite: false });
  plane(group, haze, opening.near - opening.far, opening.height, 0.011, opening.height / 2,
    (opening.far + opening.near) / 2).rotation.y = -Math.PI / 2;

  const bubbles = place(group, new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xa6dbe3, transparent: true, opacity: 0.52, depthWrite: false }), 30), 0, 0, 0);
  bubbles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bubbles.frustumCulled = false;
  const random = seededRandom(121);
  const paths = Array.from({ length: bubbles.count }, () => ({
    x: 0.71 + random() * 3.42, z: -12.86 + random() * 8.48,
    start: random(), speed: 0.065 + random() * 0.07, size: 0.016 + random() * 0.042,
  }));
  const instance = new THREE.Object3D();

  function setTime(time) {
    uniforms.time.value = time;
    for (const [index, { x, z, start, speed, size }] of paths.entries()) {
      const t = (start + time * speed) % 1;
      const edge = THREE.MathUtils.smoothstep(t, 0, 0.11) * (1 - THREE.MathUtils.smoothstep(t, 0.89, 1));
      instance.position.set(x + 0.074 * Math.sin(t * 14 + index), -2.98 + t * 5.18, z + 0.065 * Math.sin(t * 11 - index));
      instance.scale.setScalar(Math.max(0.001, size * edge));
      instance.updateMatrix();
      bubbles.setMatrixAt(index, instance.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
  }

  setTime(0);
  group.visible = false;
  return {
    group,
    setTime,
    widen(enabled) { nearWall.visible = !enabled; },
    lookUp(amount) { uniforms.sheen.value = 0.28 + 0.59 * amount; },
  };
}
