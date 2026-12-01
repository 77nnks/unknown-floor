import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, plane, standard } from './geometry.js';
import { canvasTexture, radialTexture, signTexture } from './textures.js';

export const CROSSING_LIFT_SECONDS = 5.25;

function warningStripe() {
  return canvasTexture(256, 32, (ctx, width, height) => {
    ctx.fillStyle = '#baa46d';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#282d29';
    for (let x = -42; x < width; x += 35) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 16, 0);
      ctx.lineTo(x + 48, height);
      ctx.lineTo(x + 32, height);
      ctx.fill();
    }
  }).texture;
}

export function buildCrossingLift(hall, endZ, width, height, casingMap) {
  const bay = place(hall, new THREE.Group(), 0, 0, endZ);
  const lining = standard(0x465a57, { roughness: 0.63, emissive: 0x0a3029, emissiveIntensity: 0.28 });
  const track = standard(0x3d4b46, { metalness: 0.42, roughness: 0.51 });
  const steel = standard(0xa3b6ac, { metalness: 0.34, roughness: 0.43, map: casingMap });
  const rubber = standard(0x202824, { roughness: 0.61 });
  const bulb = new THREE.MeshBasicMaterial({ color: 0xf1ca80, toneMapped: false });
  const back = 2.78;
  box(bay, lining, 12.8, 0.14, back, 0, -0.077, -back / 2);
  box(bay, lining, 12.8, 0.14, back, 0, height + 0.055, -back / 2);
  box(bay, lining, 12.8, height, 0.16, 0, height / 2, -back);
  for (const y of [0.19, 0.53, 1.82, 2.33, 2.59]) {
    box(bay, track, 12.5, 0.06, 0.12, 0, y, -2.65);
  }
  for (const x of [-5.1, -2.55, 0, 2.55, 5.1]) {
    box(bay, track, 0.097, height, 0.071, x, height / 2, -2.53);
  }

  for (const side of [-1, 1]) {
    const x = side * (width / 2 - 0.095);
    beveledBox(bay, track, 0.19, height, 0.41, x, height / 2, 0.02, 0.016);
    box(bay, rubber, 0.032, height - 0.056, 0.039, x - side * 0.106, height / 2, 0.14);
    box(bay, lining, 4.74, height, 0.13, side * (width / 2 + 2.37), height / 2, 0.13);
  }
  beveledBox(bay, track, width, 0.175, 0.44, 0, height - 0.087, 0.018, 0.018);
  const stripe = standard(0xd0d3ba, { map: warningStripe(), emissive: 0x5d5741, emissiveIntensity: 0.26 });
  plane(bay, stripe, width - 0.38, 0.11, 0, height - 0.11, 0.244);
  box(bay, track, width, 0.021, 0.27, 0, 0.011, 0.041);
  const rail = standard(0x637b70, { emissive: 0x274138, emissiveIntensity: 0.42, metalness: 0.35 });
  for (const z of [-0.08, -0.56]) {
    box(bay, rail, 12.4, 0.037, 0.067, 0, 0.046, z);
    box(bay, rail, 12.4, 0.057, 0.099, 0, height - 0.197, z);
  }

  const car = place(bay, new THREE.Group(), 0, 0, -0.99);
  beveledBox(car, track, 2.05, 2.30, 0.99, 0, 1.25, 0, 0.028);
  box(car, steel, 1.97, 0.155, 0.078, 0, 2.304, 0.516);
  box(car, rail, 1.99, 0.087, 0.104, 0, 0.172, 0.512);
  box(car, rubber, 1.86, 1.984, 0.024, 0, 1.187, 0.547);
  for (const side of [-1, 1]) {
    const x = side * 0.463;
    box(car, steel, 0.886, 1.94, 0.042, x, 1.178, 0.571);
    beveledBox(car, rubber, 0.685, 0.584, 0.057, x, 1.57, 0.596, 0.009);
    box(car, bulb, 0.627, 0.516, 0.016, x, 1.568, 0.629);
    box(car, rail, 0.635, 0.028, 0.018, x, 1.723, 0.643);
    box(car, track, 0.089, 0.17, 0.20, side * 0.62, 2.46, 0.35);
    const wheel = place(car, new THREE.Mesh(new THREE.CylinderGeometry(0.091, 0.091, 0.10, 12), rubber),
      side * 0.62, 2.56, 0.428);
    wheel.rotation.x = Math.PI / 2;
  }
  const sign = signTexture('00', 'SERVICE', '#f1a775', '#34241c');
  plane(car, new THREE.MeshBasicMaterial({ map: sign }), 0.415, 0.115, 0, 2.31, 0.558);
  place(car, new THREE.PointLight(0xdacf9b, 23, 5.4, 2), 0, 1.57, 0.73);
  const spill = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#ffd38f90'], [0.50, '#ddb97c44'], [1, '#d4b87200']]),
    transparent: true, depthWrite: false, opacity: 0.64,
  });
  plane(car, spill, 2.73, 2.54, 0, 0.009, 0.97).rotation.x = -Math.PI / 2;

  function setTime(seconds) {
    const travel = THREE.MathUtils.smoothstep(seconds, 0.42, CROSSING_LIFT_SECONDS);
    car.position.x = THREE.MathUtils.lerp(-2.45, 2.07, travel);
  }

  setTime(0);
  bay.visible = false;
  return { bay, setTime };
}
