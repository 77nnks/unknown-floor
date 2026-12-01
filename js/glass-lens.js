import * as THREE from '../vendor/three/three.module.js';
import { place } from './geometry.js';
import { renderToTarget } from './render-target.js';

export function buildGlassLens(hall) {
  const target = new THREE.WebGLRenderTarget(2, 2, { minFilter: THREE.LinearFilter });
  const size = new THREE.Vector2();
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      corridor: { value: target.texture },
      opening: { value: 0 },
      aspect: { value: 1 },
    },
    vertexShader: `
      varying vec4 projected;
      varying vec3 eyeRay;
      varying vec3 glassNormal;
      void main() {
        vec4 point = modelViewMatrix * vec4(position, 1.0);
        eyeRay = point.xyz;
        glassNormal = normalMatrix * normal;
        projected = projectionMatrix * point;
        gl_Position = projected;
      }
    `,
    fragmentShader: `
      uniform sampler2D corridor;
      uniform float opening;
      uniform float aspect;
      varying vec4 projected;
      varying vec3 eyeRay;
      varying vec3 glassNormal;
      void main() {
        vec3 incident = normalize(eyeRay);
        vec3 front = normalize(glassNormal);
        vec3 through = refract(incident, front, 1.0 / 1.42);
        vec3 back = normalize(front - 2.0 * dot(through, front) * through);
        vec3 leaving = refract(through, -back, 1.42);
        vec2 screen = projected.xy / projected.w * 0.5 + 0.5;
        vec2 shift = (leaving.xy - incident.xy) * vec2(0.19 / aspect, 0.19);
        vec2 sampleAt = clamp(screen + shift, 0.003, 0.997);
        vec3 light = texture2D(corridor, sampleAt).rgb;
        light.r = texture2D(corridor, clamp(sampleAt + shift * 0.017, 0.003, 0.997)).r;
        light.b = texture2D(corridor, clamp(sampleAt - shift * 0.019, 0.003, 0.997)).b;
        float edge = pow(1.0 - clamp(-dot(incident, front), 0.0, 1.0), 2.9);
        float highlight = pow(max(0.0, dot(reflect(incident, front), normalize(vec3(-0.38, 0.66, 0.79)))), 23.0);
        light = light * vec3(0.92, 0.99, 0.98) + vec3(0.57, 0.82, 0.76) * (0.48 * edge + 0.19 * highlight);
        gl_FragColor = vec4(light, opening * (0.74 + 0.25 * edge));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = place(hall, new THREE.Mesh(new THREE.SphereGeometry(0.59, 36, 24), material), 0.18, 1.49, -3.62);
  mesh.visible = false;

  return {
    mesh,
    setCoverage(amount) {
      mesh.visible = amount > 0;
      material.uniforms.opening.value = amount;
    },
    render(renderer, scene, camera) {
      renderer.getDrawingBufferSize(size);
      const scale = Math.min(1, 1040 / Math.max(1, size.x, size.y));
      const width = Math.max(2, Math.round(size.x * scale));
      const height = Math.max(2, Math.round(size.y * scale));
      if (target.width !== width || target.height !== height) target.setSize(width, height);
      material.uniforms.aspect.value = camera.aspect;
      mesh.visible = false;
      try {
        renderToTarget(renderer, target, scene, camera);
      } finally {
        mesh.visible = true;
      }
    },
  };
}
