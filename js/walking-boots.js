import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { radialTexture } from './textures.js';

const STEP = 0.70;
const STRIDE = 0.76;
const STEPS = 6;
export const BOOTS_SECONDS = STEP * STEPS;

function soleShape() {
  const sole = new THREE.Shape();
  sole.moveTo(-0.064, -0.112);
  sole.quadraticCurveTo(-0.087, -0.082, -0.075, -0.018);
  sole.quadraticCurveTo(-0.089, 0.041, -0.084, 0.125);
  sole.quadraticCurveTo(-0.081, 0.186, -0.047, 0.200);
  sole.quadraticCurveTo(0.060, 0.223, 0.085, 0.140);
  sole.quadraticCurveTo(0.093, 0.098, 0.072, 0.022);
  sole.quadraticCurveTo(0.076, -0.052, 0.069, -0.100);
  sole.quadraticCurveTo(0.036, -0.136, -0.064, -0.112);
  sole.closePath();
  return sole;
}

export function buildWalkingBoots(hall) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const rubber = standard(0x292b24, { roughness: 0.84 });
  const upper = standard(0x544b3d, { roughness: 0.66, emissive: 0x21190f, emissiveIntensity: 0.25 });
  const collar = standard(0x3a342a, { roughness: 0.64, side: THREE.DoubleSide });
  const laces = standard(0x9a876a, { roughness: 0.78 });
  const metal = standard(0x8b8973, { metalness: 0.39, roughness: 0.48 });
  const sole = new THREE.ExtrudeGeometry(soleShape(), {
    depth: 0.030, curveSegments: 7, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2,
  }).rotateX(-Math.PI / 2).translate(0, 0.006, 0);
  const oval = new THREE.SphereGeometry(1, 20, 12);
  const ankle = new THREE.CylinderGeometry(0.068, 0.071, 0.133, 17, 1, true);
  const hem = new THREE.TorusGeometry(0.062, 0.014, 8, 20);
  const contact = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#0d1812ce'], [0.50, '#0d181263'], [1, '#0d181200']]),
    transparent: true, depthWrite: false,
  });

  const boots = [-1, 1].map((side, index) => {
    const boot = place(group, new THREE.Group(), 0, 0, 0);
    place(boot, new THREE.Mesh(sole, rubber), 0, 0, 0);
    place(boot, new THREE.Mesh(oval, upper), 0, 0.073, -0.073).scale.set(0.079, 0.058, 0.126);
    place(boot, new THREE.Mesh(oval, rubber), 0.001, 0.054, -0.153).scale.set(0.072, 0.036, 0.049);
    place(boot, new THREE.Mesh(ankle, collar), 0, 0.129, 0.037).scale.z = 1.09;
    const rim = place(boot, new THREE.Mesh(hem, upper), 0, 0.194, 0.037);
    rim.rotation.x = Math.PI / 2;
    rim.scale.y = 1.10;
    place(boot, new THREE.Mesh(oval, rubber), 0, 0.090, 0.037).scale.set(0.066, 0.021, 0.062);
    for (let band = 0; band < 3; band += 1) {
      const z = -0.012 - band * 0.026;
      const y = 0.121 - band * 0.002;
      box(boot, laces, 0.091, 0.008, 0.010, 0, y, z).rotation.y = (band % 2 === 0 ? 1 : -1) * 0.15;
      for (const j of [-1, 1]) box(boot, metal, 0.012, 0.008, 0.014, j * 0.048, y - 0.004, z);
    }
    const shadow = plane(group, contact.clone(), 0.45, 0.49, 0, 0.011, 0);
    shadow.rotation.x = -Math.PI / 2;
    return { boot, shadow, side, delay: index * STEP };
  });

  function setTime(seconds, previous, playCue) {
    for (const { boot, shadow, side, delay } of boots) {
      const step = Math.max(0, (seconds - delay) / STEP);
      const previousSteps = Math.floor(step / 2);
      const phase = Math.min(1, step - 2 * previousSteps);
      const swing = Math.sin(Math.PI * phase);
      const blend = phase * phase * (3 - 2 * phase);
      const x = 0.22 + side * (0.139 + swing * 0.027);
      const z = -1.93 + side * 0.097 - STRIDE * (previousSteps + blend);
      boot.position.set(x, 0.148 * swing, z);
      boot.rotation.set(0.32 * swing * Math.cos(Math.PI * phase), Math.PI + side * 0.09, -side * 0.08 * swing);
      shadow.position.x = x;
      shadow.position.z = z;
      shadow.material.opacity = 0.74 - swing * 0.36;
    }
    if (!playCue) return;
    for (let step = 1; step <= STEPS; step += 1) {
      const at = step * STEP;
      if (previous < at && seconds >= at) playCue('footstep', step % 2 ? 0.08 : 0.36);
    }
  }

  setTime(0);
  group.visible = false;
  return { group, setTime };
}
