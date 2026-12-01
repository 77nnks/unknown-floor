import * as THREE from '../vendor/three/three.module.js';
import { place, plane, standard } from './geometry.js';
import { seededRandom } from './textures.js';

export const CONDENSATION_SECONDS = 4.9;

export function buildGlassCondensation(frame) {
  const group = place(frame, new THREE.Group(), 0, 0.008, 0.095);
  const coverage = { value: 0 };
  const time = { value: 0 };
  const mist = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { coverage, time },
    vertexShader: `
      varying vec2 paneUV;
      varying vec3 paneNormal;
      varying vec3 paneEye;
      void main() {
        paneUV = uv;
        paneNormal = normalMatrix * vec3(0.0, 0.0, 1.0);
        vec4 atEye = modelViewMatrix * vec4(position, 1.0);
        paneEye = -atEye.xyz;
        gl_Position = projectionMatrix * atEye;
      }
    `,
    fragmentShader: `
      uniform float coverage;
      uniform float time;
      varying vec2 paneUV;
      varying vec3 paneNormal;
      varying vec3 paneEye;

      float hash(vec2 cell) {
        return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 point) {
        vec2 cell = floor(point);
        vec2 fraction = fract(point);
        vec2 weight = fraction * fraction * (3.0 - 2.0 * fraction);
        return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), weight.x),
          mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), weight.x), weight.y);
      }
      float zero(vec2 point, float offset) {
        vec2 shape = (point - vec2(offset, 0.04)) * vec2(1.0, 0.65);
        float oval = length(shape) + 0.009 * sin(13.0 * shape.y + 4.5 * shape.x);
        return 1.0 - smoothstep(0.030, 0.059, abs(oval - 0.231));
      }
      void main() {
        vec2 point = (paneUV - 0.5) * 2.0;
        float cloud = 0.77 * noise(point * 3.8) + 0.23 * noise(point * 12.5);
        float growth = smoothstep(0.04, 2.12, time);
        float reach = length((point + vec2(0.04, -0.09)) * vec2(0.97, 1.06));
        float edge = 1.0 - smoothstep(0.43 + 0.12 * growth, 0.61 + 0.40 * growth, reach + 0.16 * cloud);
        float writing = mix(-0.85, 0.88, smoothstep(1.26, 3.65, time));
        float ink = max(zero(point, -0.295), zero(point, 0.245));
        ink *= 1.0 - smoothstep(writing - 0.08, writing + 0.07, point.x);
        float pores = noise(point * 82.0);
        float incidence = abs(dot(normalize(paneNormal), normalize(paneEye)));
        float alpha = coverage * growth * edge * (0.49 + 0.36 * cloud + 0.065 * pores) * (1.0 - 0.93 * ink);
        vec3 moisture = mix(vec3(0.34, 0.48, 0.43), vec3(0.58, 0.66, 0.56), incidence * 0.56 + cloud * 0.31);
        gl_FragColor = vec4(moisture, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  plane(group, mist, 0.692, 0.697, 0, 0, 0);

  const dropMaterial = standard(0x9abbb2, {
    transparent: true, depthWrite: false, opacity: 0,
    roughness: 0.21, metalness: 0.16, emissive: 0x253530, emissiveIntensity: 0.35,
  });
  const random = seededRandom(5771);
  const beads = Array.from({ length: 42 }, () => ({
    x: (random() - 0.5) * 0.57,
    y: 0.035 + (random() - 0.5) * 0.53,
    width: 0.004 + 0.0052 * random(),
    delay: 0.81 + 2.20 * random(),
    drift: 0.031 + 0.047 * random(),
  }));
  const droplets = place(group, new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), dropMaterial, beads.length), 0, 0, 0);
  droplets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  droplets.frustumCulled = false;
  const beadPose = new THREE.Object3D();

  function setTime(seconds) {
    time.value = seconds;
    let count = 0;
    for (const bead of beads) {
      if (seconds <= bead.delay) continue;
      const age = seconds - bead.delay;
      const radius = bead.width * THREE.MathUtils.smoothstep(age, 0, 0.52);
      const y = bead.y - bead.drift * age * THREE.MathUtils.smoothstep(age, 0.20, 0.96);
      if (y < -0.30) continue;
      beadPose.position.set(bead.x, y, 0.002 + radius * 0.27);
      beadPose.scale.set(radius, radius * (1.4 + Math.min(1.05, age)), radius * 0.62);
      beadPose.updateMatrix();
      droplets.setMatrixAt(count++, beadPose.matrix);
    }
    droplets.count = count;
    droplets.instanceMatrix.needsUpdate = count > 0;
  }

  setTime(0);
  group.visible = false;
  return {
    group,
    setCoverage(amount) {
      coverage.value = amount;
      dropMaterial.opacity = 0.60 * amount;
      group.visible = amount > 0;
    },
    setTime,
  };
}
