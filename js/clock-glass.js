import * as THREE from '../vendor/three/three.module.js';
import { place } from './geometry.js';

export function buildClockGlass(clock, rimMaterial, fixture) {
  place(clock, new THREE.Mesh(new THREE.TorusGeometry(0.247, 0.011, 9, 48), rimMaterial), 0, 0, 0.061);
  const shape = new THREE.SphereGeometry(0.238, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  shape.rotateX(Math.PI / 2).scale(1, 1, 0.15).translate(0, 0, 0.079);
  const lampLocation = new THREE.Vector3();
  const lampDirection = new THREE.Vector3();
  const lampGlow = { value: 1 };
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      lampLocation: { value: lampLocation },
      lampDirection: { value: lampDirection },
      lampColor: { value: fixture.tube.emissive },
      lampGlow,
    },
    vertexShader: `
      varying vec3 eyePoint;
      varying vec3 lensNormal;
      void main() {
        eyePoint = (modelViewMatrix * vec4(position, 1.0)).xyz;
        lensNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * vec4(eyePoint, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 lampLocation;
      uniform vec3 lampDirection;
      uniform vec3 lampColor;
      uniform float lampGlow;
      varying vec3 eyePoint;
      varying vec3 lensNormal;
      void main() {
        vec3 eyeRay = normalize(eyePoint);
        vec3 normal = normalize(lensNormal);
        vec3 reflected = reflect(eyeRay, normal);
        vec3 lampAxis = mat3(viewMatrix) * lampDirection;
        vec3 lamp = (viewMatrix * vec4(lampLocation, 1.0)).xyz - eyePoint;
        vec3 perpendicularRay = reflected - dot(reflected, lampAxis) * lampAxis;
        vec3 perpendicularLamp = lamp - dot(lamp, lampAxis) * lampAxis;
        float distance = max(0.0, dot(perpendicularRay, perpendicularLamp) / max(0.0001, dot(perpendicularRay, perpendicularRay)));
        float onTube = clamp(dot(reflected * distance - lamp, lampAxis), -0.62, 0.62);
        float glint = pow(max(0.0, dot(reflected, normalize(lamp + onTube * lampAxis))), 170.0);
        float edge = pow(1.0 - max(0.0, -dot(eyeRay, normal)), 4.0);
        vec3 glassTint = mix(vec3(0.50, 0.66, 0.58), lampColor, glint * lampGlow);
        gl_FragColor = vec4(glassTint, 0.24 * glint * lampGlow + 0.055 * edge);
        #include <colorspace_fragment>
      }
    `,
  });
  const lens = place(clock, new THREE.Mesh(shape, material), 0, 0, 0);
  lens.onBeforeRender = () => {
    fixture.mount.localToWorld(lampLocation.set(0, -0.061, 0));
    lampDirection.set(1, 0, 0).transformDirection(fixture.mount.matrixWorld);
    lampGlow.value = fixture.tube.emissiveIntensity / 2.1;
  };
}
