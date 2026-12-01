import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { canvasTexture } from './textures.js';

export const SHUTTER_SECONDS = 4.0;

const SHUTTER_Z = -4.68;
const AXLE_Y = 2.47;
const SLAT_HEIGHT = 0.106;
const SLAT_WIDTH = 3.08;
const SLATS = 20;
const CORE_RADIUS = 0.178;

export function buildRollingShutter(hall) {
  const group = place(hall, new THREE.Group(), 0, 0, SHUTTER_Z);
  const brackets = standard(0x46524d, { metalness: 0.54, roughness: 0.48 });
  const guide = standard(0x252e2a, { metalness: 0.40, roughness: 0.58 });
  const blades = standard(0x8b9890, { metalness: 0.49, roughness: 0.44 });
  const rubber = standard(0x252d29, { roughness: 0.81 });
  const axleGeometry = new THREE.CylinderGeometry(0.119, 0.119, 3.15, 22);
  place(group, new THREE.Mesh(axleGeometry, guide), 0, AXLE_Y, -CORE_RADIUS).rotation.z = Math.PI / 2;
  const disc = new THREE.CylinderGeometry(0.235, 0.235, 0.044, 24);
  for (const side of [-1, 1]) {
    box(group, brackets, 0.106, 2.57, 0.163, side * 1.604, 1.285, -0.015);
    box(group, guide, 0.034, 2.524, 0.096, side * 1.544, 1.262, 0.008);
    box(group, brackets, 0.188, 0.157, 0.397, side * 1.58, 2.701, -0.194);
    place(group, new THREE.Mesh(disc, brackets), side * 1.56, AXLE_Y, -CORE_RADIUS).rotation.z = Math.PI / 2;
  }

  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(SLAT_WIDTH, SLAT_HEIGHT * 1.035, 0.031), blades, SLATS);
  slats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  slats.frustumCulled = false;
  const tint = new THREE.Color();
  for (let index = 0; index < SLATS; index += 1) {
    slats.setColorAt(index, tint.setScalar(index % 2 ? 0.90 : 1));
  }
  group.add(slats);

  const foot = place(group, new THREE.Group(), 0, AXLE_Y, 0);
  box(foot, brackets, 3.145, 0.092, 0.084, 0, 0, 0);
  box(foot, rubber, 3.093, 0.022, 0.078, 0, -0.050, 0);
  const tape = canvasTexture(512, 32, (ctx, width, height) => {
    ctx.fillStyle = '#8c7046';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#322d24';
    ctx.lineWidth = 13;
    for (let x = -24; x < width + 20; x += 29) {
      ctx.beginPath();
      ctx.moveTo(x, height);
      ctx.lineTo(x + 22, 0);
      ctx.stroke();
    }
  }).texture;
  plane(foot, standard(0xffffff, { map: tape }), 2.97, 0.059, 0, -0.003, 0.044);
  const pose = new THREE.Object3D();

  function setTime(time) {
    const distance = 1.35 * THREE.MathUtils.smoothstep(time, 0.36, SHUTTER_SECONDS);
    foot.position.y = AXLE_Y - distance;
    for (let index = 0; index < SLATS; index += 1) {
      const span = distance - (index + 0.8) * SLAT_HEIGHT;
      const radius = CORE_RADIUS + Math.max(0, -span) * 0.014;
      const angle = Math.max(0, -span / radius);
      pose.position.set(0, AXLE_Y - Math.max(0, span) + radius * Math.sin(angle),
        -radius * (1 - Math.cos(angle)));
      pose.rotation.x = -angle;
      pose.updateMatrix();
      slats.setMatrixAt(index, pose.matrix);
    }
    slats.instanceMatrix.needsUpdate = true;
  }

  setTime(0);
  group.visible = false;
  return { group, setTime };
}
