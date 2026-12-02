import * as THREE from '../vendor/three/three.module.js';
import { plane } from './geometry.js';

export function buildDoorSpill(cabin, doorDepth, aperture) {
  const uniforms = {
    doorDepth: { value: doorDepth },
    halfOpening: { value: 0 },
    lamp: { value: new THREE.Vector3() },
    tint: { value: new THREE.Color() },
    brightness: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: `
      varying vec3 surface;
      void main() {
        surface = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(surface, 1.0);
      }
    `,
    fragmentShader: `
      uniform float doorDepth;
      uniform float halfOpening;
      uniform vec3 lamp;
      uniform vec3 tint;
      uniform float brightness;
      varying vec3 surface;
      void main() {
        // Project the fluorescent tube onto the plane of the door as seen from this point.
        float alongRay = clamp((surface.z - doorDepth) / max(0.01, surface.z - lamp.z), 0.0, 1.0);
        float center = mix(surface.x, lamp.x, alongRay);
        float radius = 0.020 + 0.60 * alongRay;
        float from = max(-halfOpening, center - radius);
        float to = min(halfOpening, center + radius);
        float visible = clamp((to - from) / (2.0 * radius), 0.0, 1.0);
        float fade = 1.0 - smoothstep(0.06, 2.0, surface.z - doorDepth);
        float falloff = 1.0 / (1.0 + 0.37 * dot(surface.xz - lamp.xz, surface.xz - lamp.xz));
        gl_FragColor = vec4(tint, brightness * visible * fade * fade * falloff);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = plane(cabin, material, 4.30, 2.02, 0, 0.001, doorDepth + 1.01);
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;

  return {
    update(halfOpening, floorVisible, light) {
      mesh.visible = halfOpening > 0.012 && floorVisible && light.intensity > 0;
      if (!mesh.visible) return;
      uniforms.halfOpening.value = Math.min(aperture / 2, halfOpening);
      light.getWorldPosition(uniforms.lamp.value);
      uniforms.tint.value.copy(light.color);
      uniforms.brightness.value = 0.68 * Math.min(1, light.intensity / 19);
    },
  };
}
