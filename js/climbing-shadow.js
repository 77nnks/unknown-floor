import * as THREE from '../vendor/three/three.module.js';
import { box, place, standard } from './geometry.js';
import { canvasTexture } from './textures.js';

export const SHADOW_CLIMB_SECONDS = 5.4;

const KEY_X = -0.74;
const KEY_Z = 1.11;
const BASEBOARD_X = -2.047;
const WALL_X = -2.098;
const FLOOR_ROUTE = KEY_X - BASEBOARD_X;
const FLOOR_Y = 0.007;

function keySilhouette() {
  return canvasTexture(256, 112, ctx => {
    ctx.filter = 'blur(2px)';
    ctx.fillStyle = '#132019';
    ctx.beginPath();
    ctx.arc(61, 56, 34, 0, Math.PI * 2);
    ctx.arc(61, 56, 19, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.fillRect(87, 48, 140, 18);
    ctx.fillRect(183, 64, 17, 20);
    ctx.fillRect(213, 61, 14, 17);
  }).texture;
}

export function buildClimbingShadow(cabin) {
  const group = place(cabin, new THREE.Group(), 0, 0, 0);
  const key = place(group, new THREE.Group(), KEY_X, 0.019, KEY_Z);
  const metal = standard(0x9a7f46, { metalness: 0.53, roughness: 0.37 });
  place(key, new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.010, 10, 23), metal),
    0.089, 0, 0).rotation.x = -Math.PI / 2;
  box(key, metal, 0.174, 0.017, 0.031, -0.034, 0, 0);
  box(key, metal, 0.024, 0.017, 0.026, -0.080, 0, 0.024);
  box(key, metal, 0.022, 0.017, 0.021, -0.111, 0, 0.020);

  const surface = new THREE.PlaneGeometry(1, 1, 28, 1);
  const positions = surface.getAttribute('position').setUsage(THREE.DynamicDrawUsage);
  const coordinates = positions.array.slice();
  const shadowInk = new THREE.MeshBasicMaterial({
    map: keySilhouette(), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.66,
  });
  const shadow = place(group, new THREE.Mesh(surface, shadowInk), 0, 0, 0);
  shadow.frustumCulled = false;

  function setTime(time) {
    const progress = THREE.MathUtils.smoothstep(time, 0.24, SHADOW_CLIMB_SECONDS);
    const traveled = (FLOOR_ROUTE + 1.23) * progress;
    const length = 0.37 + 0.27 * progress;
    const width = 0.171 + 0.155 * progress;
    shadowInk.opacity = 0.61 + 0.25 * progress;
    for (let index = 0; index < positions.count; index += 1) {
      const start = index * 3;
      const distance = traveled + coordinates[start] * length;
      const rise = distance - FLOOR_ROUTE;
      const wallContact = THREE.MathUtils.smoothstep(rise, 0.152, 0.238);
      const x = rise > 0 ? THREE.MathUtils.lerp(BASEBOARD_X, WALL_X, wallContact) : KEY_X - distance;
      positions.setXYZ(index, x, FLOOR_Y + Math.max(0, rise), KEY_Z + coordinates[start + 1] * width);
    }
    positions.needsUpdate = true;
  }

  setTime(0);
  group.visible = false;
  return { group, setTime };
}
