import * as THREE from '../vendor/three/three.module.js';
import { place, plane, standard } from './geometry.js';
import { canvasTexture, radialTexture, seededRandom } from './textures.js';

export const MARBLE_SECONDS = 6.7;
const RADIUS = 0.148;
const CORNER = 0.18;
const DEPTH = -4.77;

function paintMarble(ctx, width, height) {
  ctx.fillStyle = '#69462f';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#ab4428';
  ctx.fillRect(0, 0.34 * height, width, 0.34 * height);
  ctx.fillStyle = '#d1b98c';
  ctx.fillRect(0, 0.34 * height, width, 2);
  ctx.fillRect(0, 0.68 * height, width, 2);
  const random = seededRandom(652);
  for (let index = 0; index < 1680; index += 1) {
    ctx.fillStyle = index % 4 === 0 ? '#f3c29636' : '#3d28152d';
    ctx.fillRect(random() * width, random() * height, 0.4 + random() * 2.1, 0.7 + random() * 1.4);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 21px sans-serif';
  for (const x of [0.25 * width, 0.75 * width]) {
    ctx.fillStyle = '#dbc89c';
    ctx.beginPath();
    ctx.arc(x, height / 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f332a';
    ctx.fillText('0', x, height / 2 + 1);
  }
}

function track(halfWidth, height) {
  const edge = halfWidth - RADIUS - 0.008;
  const ground = RADIUS + 0.006;
  const top = height - RADIUS - 0.006;
  const straight = edge - CORNER;
  const bend = CORNER * Math.PI / 2;
  const rise = top - ground - 2 * CORNER;
  const far = 0.58;
  const length = 2 * (straight + bend) + rise + far;

  function sample(distance) {
    if (distance < straight) return [distance, ground];
    distance -= straight;
    if (distance < bend) {
      const angle = distance / CORNER - Math.PI / 2;
      return [straight + Math.cos(angle) * CORNER, ground + CORNER + Math.sin(angle) * CORNER];
    }
    distance -= bend;
    if (distance < rise) return [edge, ground + CORNER + distance];
    distance -= rise;
    if (distance < bend) {
      const angle = distance / CORNER;
      return [straight + Math.cos(angle) * CORNER, top - CORNER + Math.sin(angle) * CORNER];
    }
    return [straight - (distance - bend), top];
  }

  return { length, sample };
}

export function buildWallMarble(hall, width, height) {
  const group = place(hall, new THREE.Group(), 0, 0, DEPTH);
  const roll = track(width / 2, height);
  const material = standard(0xffffff, { map: canvasTexture(256, 128, paintMarble).texture, roughness: 0.36, metalness: 0.24 });
  const pivot = place(group, new THREE.Group(), 0, 0, 0);
  const ball = place(pivot, new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 30, 16), material), 0, 0, 0);
  ball.rotation.set(0.29, -0.84, 0.42);
  ball.castShadow = true;
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#06110ede'], [0.35, '#06100d72'], [1, '#06110e00']]),
    transparent: true, depthWrite: false,
  });
  const floorShadow = plane(group, shadowMaterial, 0.47, 0.44, 0, 0.012, 0);
  floorShadow.rotation.x = -Math.PI / 2;
  const wallShadow = plane(group, shadowMaterial.clone(), 0.47, 0.44, 0, 0, 0);
  const ceilingShadow = plane(group, shadowMaterial.clone(), 0.47, 0.44, 0, height - 0.009, 0);
  ceilingShadow.rotation.x = Math.PI / 2;

  function contact(shadow, clearance) {
    shadow.material.opacity = 0.83 * (1 - THREE.MathUtils.smoothstep(clearance, RADIUS, RADIUS + 0.28));
    shadow.visible = shadow.material.opacity > 0;
  }

  function setTime(seconds, side) {
    const distance = roll.length * THREE.MathUtils.smoothstep(seconds, 0, MARBLE_SECONDS);
    const [x, y] = roll.sample(distance);
    pivot.position.set(side * x, y, 0);
    pivot.rotation.z = -side * distance / RADIUS;
    floorShadow.position.x = ceilingShadow.position.x = side * x;
    wallShadow.rotation.y = -side * Math.PI / 2;
    wallShadow.position.set(side * (width / 2 - 0.009), y, 0);
    contact(floorShadow, y);
    contact(wallShadow, width / 2 - x);
    contact(ceilingShadow, height - y);
  }

  setTime(0, 1);
  group.visible = false;
  return { group, setTime };
}
