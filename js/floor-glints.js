import * as THREE from '../vendor/three/three.module.js';
import { place } from './geometry.js';

export function buildFloorGlints(floor, hall, fixtures, floorCut) {
  const centers = fixtures.map(() => new THREE.Vector3());
  const tintAndPower = fixtures.map(() => new THREE.Vector4());
  const floorNormal = new THREE.Vector3();
  const floorAcross = new THREE.Vector3();
  const floorAlong = new THREE.Vector3();
  const lampCenter = new THREE.Vector3(0, -0.061, 0);
  const phantomStrength = { value: 0 };
  const sheen = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      lampCenters: { value: centers },
      lampTintAndPower: { value: tintAndPower },
      floorNormal: { value: floorNormal },
      floorAcross: { value: floorAcross },
      floorAlong: { value: floorAlong },
      phantomStrength,
      floorCut,
    },
    vertexShader: `
      varying vec3 floorPoint;
      void main() {
        floorPoint = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 lampCenters[${fixtures.length}];
      uniform vec4 lampTintAndPower[${fixtures.length}];
      uniform vec3 floorNormal;
      uniform vec3 floorAcross;
      uniform vec3 floorAlong;
      uniform float phantomStrength;
      uniform vec3 floorCut;
      varying vec3 floorPoint;
      void main() {
        if (distance(floorPoint.xz, floorCut.xy) < floorCut.z) discard;
        vec3 towardFloor = normalize(floorPoint - cameraPosition);
        vec3 path = reflect(towardFloor, floorNormal);
        float rise = max(0.085, dot(path, floorNormal));
        float haze = 0.8 + 0.2 * (1.0 - rise);
        vec3 shade = vec3(0.0);
        float strength = 0.0;
        for (int index = 0; index < ${fixtures.length}; index++) {
          vec3 fromFloor = lampCenters[index] - floorPoint;
          float pathLength = dot(fromFloor, floorNormal) / rise;
          vec3 error = path * pathLength - fromFloor;
          float across = dot(error, floorAcross);
          float along = dot(error, floorAlong);
          float softness = 0.54 + max(0.0, pathLength) * 0.085;
          float spread = 1.0 + 0.022 * pathLength * pathLength;
          float softDepth = abs(along) / softness;
          float footprint = (1.0 - smoothstep(0.38, 1.16, abs(across))) * exp(-softDepth * softDepth);
          vec4 lamp = lampTintAndPower[index];
          float intensity = footprint * lamp.a * haze / spread;
          shade += lamp.rgb * intensity;
          strength += intensity;
          if (phantomStrength > 0.0) {
            float side = mod(float(index), 2.0) * 2.0 - 1.0;
            float offset = abs(across - side * 1.74);
            float stripe = min(abs(along + 0.25), abs(along - 0.03));
            float ghost = (1.0 - smoothstep(0.35, 0.58, offset)) * (1.0 - smoothstep(0.067, 0.164, stripe));
            float glow = 0.53 * phantomStrength * ghost / spread;
            shade += vec3(0.19, 0.43, 0.91) * glow;
            strength += glow;
          }
        }
        gl_FragColor = vec4(shade / max(0.001, strength), min(strength, 0.20 + 0.13 * phantomStrength));
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = place(floor, new THREE.Mesh(floor.geometry, sheen), 0, 0, 0.006);

  return {
    setPhantom(amount) { phantomStrength.value = amount; },
    update(visible) {
      mesh.visible = visible;
      if (!visible) return;
      hall.updateWorldMatrix(true, false);
      const transform = hall.matrixWorld;
      floorNormal.set(0, 1, 0).transformDirection(transform);
      floorAcross.set(1, 0, 0).transformDirection(transform);
      floorAlong.set(0, 0, 1).transformDirection(transform);
      for (const [index, { mount, reflection }] of fixtures.entries()) {
        centers[index].copy(lampCenter);
        mount.localToWorld(centers[index]);
        const { color, opacity } = reflection.material;
        tintAndPower[index].set(color.r, color.g, color.b, reflection.visible ? 0.51 * opacity : 0);
      }
    },
  };
}
