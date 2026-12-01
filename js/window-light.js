import * as THREE from '../vendor/three/three.module.js';
import { place } from './geometry.js';
import { canvasTexture } from './textures.js';

export const WINDOW_LIGHT_SECONDS = 4.1;

const ANGLE = 0.265;
const SPANS = [[-0.61, -0.078], [0.078, 0.61]];
const SOURCE = new THREE.Vector3(1.685, 2.28, -4.83);

function apertureMap() {
  return canvasTexture(192, 192, (ctx, width, height) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#fff';
    ctx.filter = 'blur(1.5px)';
    for (const [left, right] of SPANS) {
      for (const [bottom, top] of SPANS) {
        ctx.fillRect(width * (1 + left) / 2, height * (1 - top) / 2,
          width * (right - left) / 2, height * (top - bottom) / 2);
      }
    }
  }).texture;
}

function apertureRays() {
  const vertices = [];
  const indices = [];
  for (const [left, right] of SPANS) {
    for (const [bottom, top] of SPANS) {
      const corners = [[left, bottom], [right, bottom], [right, top], [left, top]];
      const first = vertices.length / 3;
      for (const z of [0.043, 1]) {
        for (const [x, y] of corners) vertices.push(x * z, y * z, z);
      }
      for (let i = 0; i < corners.length; i += 1) {
        const a = first + i;
        const b = first + (i + 1) % corners.length;
        indices.push(a, b, a + 4, b, b + 4, a + 4);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  return geometry.toNonIndexed(); // each face uses its own scattering normal
}

export function buildWindowLight(hall) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const light = place(group, new THREE.SpotLight(0xffc382, 118, 7.8, ANGLE, 0.37, 2), ...SOURCE);
  const target = place(group, new THREE.Object3D(), 0, 0, 0);
  light.target = target;
  light.map = apertureMap();
  light.castShadow = true;
  light.shadow.mapSize.set(512, 512);
  light.shadow.camera.near = 0.11;
  light.shadow.normalBias = 0.012;

  const glow = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { lantern: { value: 0.8 } },
    vertexShader: `
      varying float distanceInRay;
      varying vec3 normalInView;
      varying vec3 eye;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        distanceInRay = position.z;
        normalInView = normalMatrix * normal;
        eye = -viewPosition.xyz;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform float lantern;
      varying float distanceInRay;
      varying vec3 normalInView;
      varying vec3 eye;
      void main() {
        float viewAngle = abs(dot(normalize(normalInView), normalize(eye)));
        float along = smoothstep(0.03, 0.31, distanceInRay) * (1.0 - smoothstep(0.71, 1.0, distanceInRay));
        gl_FragColor = vec4(vec3(0.85, 0.61, 0.33), lantern * along * (0.024 + 0.052 * viewAngle));
        #include <colorspace_fragment>
      }
    `,
  });
  const beamGeometry = apertureRays();
  beamGeometry.computeVertexNormals();
  const rays = place(group, new THREE.Mesh(beamGeometry, glow), ...SOURCE);

  function setTime(time) {
    const motion = THREE.MathUtils.smoothstep(time, 0.13, WINDOW_LIGHT_SECONDS);
    target.position.set(-1.57, 0.40 - motion * 0.47, -4.99 + motion * 1.05);
    light.intensity = 119 + 39 * motion;
    glow.uniforms.lantern.value = 0.72 + motion * 0.18;
    rays.lookAt(target.position);
    const length = 1.04 * SOURCE.distanceTo(target.position);
    const spread = length * Math.tan(ANGLE);
    rays.scale.set(spread, spread, length);
  }

  setTime(0);
  group.visible = false;
  return { group, setTime };
}
