import * as THREE from '../vendor/three/three.module.js';
import { place } from './geometry.js';
import { canvasTexture, seededRandom } from './textures.js';

function noiseTexture() {
  const random = seededRandom(278);
  const lattices = [[5, 0.57], [11, 0.29], [23, 0.14]].map(([size, weight]) => ({
    size, weight, values: Array.from({ length: size * size }, random),
  }));
  const { texture } = canvasTexture(128, 128, (ctx, width, height) => {
    const image = ctx.createImageData(width, height);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        let shade = 0;
        for (const { size, weight, values } of lattices) {
          const u = x * size / width;
          const v = y * size / height;
          const u0 = Math.floor(u);
          const v0 = Math.floor(v);
          const u1 = (u0 + 1) % size;
          const v1 = (v0 + 1) % size;
          const mixU = THREE.MathUtils.smoothstep(u - u0, 0, 1);
          const mixV = THREE.MathUtils.smoothstep(v - v0, 0, 1);
          const a = THREE.MathUtils.lerp(values[v0 * size + u0], values[v0 * size + u1], mixU);
          const b = THREE.MathUtils.lerp(values[v1 * size + u0], values[v1 * size + u1], mixU);
          shade += weight * THREE.MathUtils.lerp(a, b, mixV);
        }
        const pixel = (y * width + x) * 4;
        image.data[pixel] = image.data[pixel + 1] = image.data[pixel + 2] = 255 * shade;
        image.data[pixel + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }, 2, 2);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

export function buildCorridorMist(hall) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const time = { value: 0 };
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      drift: time,
      densityPattern: { value: noiseTexture() },
      tint: { value: new THREE.Color(0xa6b9ae) },
    },
    vertexShader: `
      uniform float drift;
      varying vec3 mistPoint;
      varying vec3 worldPoint;
      void main() {
        vec4 layer = instanceMatrix * vec4(position, 1.0);
        layer.y += 0.011 * sin(layer.z * 0.49 + drift * 0.44 + layer.y * 12.0);
        mistPoint = layer.xyz;
        worldPoint = (modelMatrix * layer).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * layer;
      }
    `,
    fragmentShader: `
      uniform sampler2D densityPattern;
      uniform float drift;
      uniform vec3 tint;
      varying vec3 mistPoint;
      varying vec3 worldPoint;
      void main() {
        float side = 1.0 - smoothstep(1.31, 1.70, abs(mistPoint.x));
        float depth = smoothstep(-16.5, -14.2, mistPoint.z) * (1.0 - smoothstep(-4.2, -0.85, mistPoint.z));
        float height = 1.0 - smoothstep(0.14, 0.86, mistPoint.y);
        vec2 path = vec2(mistPoint.x * 0.27, mistPoint.z * 0.15) + vec2(0.148, 0.117) * mistPoint.y;
        float bank = texture2D(densityPattern, path - vec2(0.009, 0.055) * drift).r;
        float detail = texture2D(densityPattern, path * 2.25 - vec2(0.031, 0.067) * drift).r;
        float density = 0.24 + 0.78 * smoothstep(0.31, 0.72, bank * 0.80 + detail * 0.20);
        float angle = max(0.31, abs(normalize(cameraPosition - worldPoint).y));
        float fade = mix(1.0, 0.65, smoothstep(3.5, 15.5, -mistPoint.z));
        gl_FragColor = vec4(tint * fade, side * depth * height * density * 0.061 / angle);
        #include <colorspace_fragment>
      }
    `,
  });
  const geometry = new THREE.PlaneGeometry(3.4, 15.9, 1, 14);
  geometry.rotateX(-Math.PI / 2);
  const slices = 18;
  const layers = new THREE.InstancedMesh(geometry, material, slices);
  const transform = new THREE.Matrix4();
  for (let index = 0; index < slices; index += 1) {
    const height = 0.031 + 0.80 * (index / (slices - 1)) ** 1.18;
    layers.setMatrixAt(index, transform.makeTranslation(0, height, -8.59));
  }
  layers.instanceMatrix.needsUpdate = true;
  group.add(layers);
  group.visible = false;
  return { group, setTime(seconds) { time.value = seconds; } };
}
