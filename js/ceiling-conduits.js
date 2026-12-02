import * as THREE from '../vendor/three/three.module.js';
import { box, place, standard } from './geometry.js';

export const CONDUIT_SECONDS = 5.4;
const JUNCTION = new THREE.Vector3(0, 2.435, -5.48);
const AXIS = new THREE.Vector3(0, 0, 1);

function pulseMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      glow: { value: new THREE.Color(color) },
      strength: { value: 0 },
      pulseDistance: { value: 0 },
      runLength: { value: 1 },
    },
    vertexShader: `
      varying float along;
      varying vec3 eye;
      varying vec3 tubeNormal;
      void main() {
        along = uv.x;
        vec4 point = modelViewMatrix * vec4(position, 1.0);
        eye = -point.xyz;
        tubeNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * point;
      }
    `,
    fragmentShader: `
      uniform vec3 glow;
      uniform float strength;
      uniform float pulseDistance;
      uniform float runLength;
      varying float along;
      varying vec3 eye;
      varying vec3 tubeNormal;
      void main() {
        float position = along * runLength - pulseDistance;
        float width = position < 0.0 ? 0.74 : 0.23;
        float packet = exp(-pow(abs(position) / width, 1.65));
        float core = exp(-abs(position) * 8.5);
        float face = max(0.0, dot(normalize(eye), normalize(tubeNormal)));
        gl_FragColor = vec4(glow, strength * (packet * (0.34 + 0.31 * face) + core * 0.32));
        #include <colorspace_fragment>
      }
    `,
  });
}

export function buildCeilingConduits(hall) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const glass = standard(0x6a9284, { transparent: true, opacity: 0.34, depthWrite: false, metalness: 0.19, roughness: 0.27 });
  const metal = standard(0x707e71, { metalness: 0.47, roughness: 0.48 });
  const dark = standard(0x324339, { roughness: 0.65 });
  const collarShape = new THREE.TorusGeometry(0.043, 0.010, 7, 16);

  function run(curve, color, framePoints) {
    const length = curve.getLength();
    const casing = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.048, 10, false), glass);
    group.add(casing);
    const material = pulseMaterial(color);
    material.uniforms.runLength.value = length;
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.035, 10, false), material);
    group.add(core);
    for (const sample of framePoints) {
      const point = curve.getPointAt(sample);
      const direction = curve.getTangentAt(sample);
      const collar = place(group, new THREE.Mesh(collarShape, metal), point.x, point.y, point.z);
      collar.quaternion.setFromUnitVectors(AXIS, direction);
      const drop = 2.76 - point.y;
      box(group, dark, 0.028, drop, 0.029, point.x, point.y + drop * 0.5, point.z);
    }
    return { curve, length, pulse: material.uniforms };
  }

  const trunk = run(new THREE.LineCurve3(new THREE.Vector3(0, 2.435, -13.77), JUNCTION), 0xf5c689, [0.07, 0.35, 0.68]);
  const branches = [-1, 1].map(side => run(new THREE.CatmullRomCurve3([
    JUNCTION,
    new THREE.Vector3(side * 0.39, 2.436, -4.56),
    new THREE.Vector3(side * 0.76, 2.48, -3.62),
    new THREE.Vector3(side * 0.83, 2.55, -2.34),
  ]), 0xf2bb79, [0.28, 0.75, 0.97]));
  box(group, metal, 0.19, 0.13, 0.155, JUNCTION.x, JUNCTION.y, JUNCTION.z);

  const lamps = [-1, 0, 1].map(() => place(group, new THREE.PointLight(0xe0af75, 0, 1.85, 2), 0, 0, 0));
  const fullLength = trunk.length + branches[0].length;
  let time = 0;
  let yaw = 0;

  function positionPulse(path, lamp, distance, weight) {
    const end = THREE.MathUtils.clamp(distance / path.length, 0, 1);
    path.pulse.pulseDistance.value = distance;
    path.pulse.strength.value = weight;
    path.curve.getPointAt(end, lamp.position);
    lamp.intensity = weight * 3.1;
  }

  function pose() {
    const distance = fullLength * Math.min(1, time / CONDUIT_SECONDS);
    const turn = THREE.MathUtils.smoothstep(Math.abs(yaw), 0.13, 0.49);
    const choice = Math.sign(yaw) * turn;
    const trunkWeight = 1 - THREE.MathUtils.smoothstep(distance, trunk.length, trunk.length + 0.53);
    const branchWeight = THREE.MathUtils.smoothstep(distance, trunk.length - 0.19, trunk.length + 0.34);
    positionPulse(trunk, lamps[0], distance, trunkWeight);
    positionPulse(branches[0], lamps[1], distance - trunk.length, branchWeight * (0.70 + 0.30 * choice));
    positionPulse(branches[1], lamps[2], distance - trunk.length, branchWeight * (0.70 - 0.30 * choice));
  }

  pose();
  group.visible = false;
  return {
    group,
    aim(value) {
      if (yaw === value) return;
      yaw = value;
      pose();
    },
    setTime(seconds) {
      time = seconds;
      pose();
    },
  };
}
