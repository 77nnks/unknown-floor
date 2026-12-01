import * as THREE from '../vendor/three/three.module.js';
import { box, place } from './geometry.js';

const WATER_HEIGHT = 0.126;

export function buildWaterSurface(hall, width, depth, fixtures) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const waterTime = { value: 0 };
  const lamps = fixtures.map(({ mount }) => new THREE.Vector2(mount.position.x, mount.position.z));
  const ripples = `
    uniform float waterTime;
    varying vec3 waterPoint;
    float shoreMask(vec2 point) {
      float edge = min(${(width / 2).toFixed(4)} - abs(point.x), min(-point.y, ${depth.toFixed(4)} + point.y));
      return smoothstep(0.0, 0.25, edge);
    }
    vec3 ripplePhase(vec2 point) {
      return vec3(
        dot(point, vec2(5.1, 3.8)) - waterTime * 1.26,
        dot(point, vec2(2.4, -6.2)) + waterTime * 1.64,
        dot(point, vec2(8.7, 3.1)) - waterTime * 1.38
      );
    }
  `;
  const material = new THREE.MeshBasicMaterial({
    color: 0x467868, transparent: true, depthWrite: false, opacity: 0.36,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.waterTime = waterTime;
    shader.uniforms.lampCenters = { value: lamps };
    shader.uniforms.lampHeight = { value: fixtures[0].mount.position.y - 0.061 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${ripples}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 stillWater = (modelMatrix * vec4(position, 1.0)).xz;
        vec3 phase = ripplePhase(stillWater);
        float height = 0.0052 * sin(phase.x) + 0.0031 * sin(phase.y) + 0.0016 * cos(phase.z);
        transformed.z += shoreMask(stillWater) * height;
        waterPoint = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        ${ripples}
        uniform float lampHeight;
        uniform vec2 lampCenters[${lamps.length}];`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 point = waterPoint.xz;
        vec3 phase = ripplePhase(point);
        float waveX = sin(phase.x);
        float waveZ = sin(phase.y);
        float rippleX = cos(phase.z);
        float rippleZ = cos(dot(point, vec2(4.7, 3.1)) - waterTime * 1.14);
        vec2 slope = shoreMask(point) * (
          0.0052 * cos(phase.x) * vec2(5.1, 3.8)
          + 0.0031 * cos(phase.y) * vec2(2.4, -6.2)
          - 0.0016 * sin(phase.z) * vec2(8.7, 3.1)
        );
        vec3 surfaceNormal = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 incoming = normalize(waterPoint - cameraPosition);
        vec3 reflected = reflect(incoming, surfaceNormal);
        vec2 ceiling = point + reflected.xz * ((lampHeight - waterPoint.y) / max(reflected.y, 0.025));

        float gleam = 0.0;
        for (int i = 0; i < ${lamps.length}; i++) {
          vec2 offset = abs(ceiling - lampCenters[i]);
          float lengthMask = 1.0 - smoothstep(0.51, 0.69, offset.x);
          float tubeMask = 1.0 - smoothstep(0.026, 0.109, abs(offset.y - 0.061));
          gleam += lengthMask * tubeMask;
        }
        gleam = min(gleam, 1.0) * smoothstep(0.018, 0.11, reflected.y);
        float wave = 0.5 + 0.5 * sin(waveX + 1.37 * waveZ + 0.71 * rippleX + rippleZ);
        float flecks = pow(wave, 7.0);
        float grazing = 1.0 - max(0.0, dot(-incoming, surfaceNormal));
        diffuseColor.rgb += vec3(0.49, 0.76, 0.70) * (gleam * 0.77 + flecks * 0.067);
        diffuseColor.a = min(0.86, opacity + 0.16 * grazing + 0.33 * gleam);
      `);
  };

  const shape = new THREE.PlaneGeometry(width, depth, 32, 124);
  const surface = place(group, new THREE.Mesh(shape, material), 0, WATER_HEIGHT, -depth / 2);
  surface.rotation.x = -Math.PI / 2;
  const edge = new THREE.MeshBasicMaterial({ color: 0x68a8a1, transparent: true, depthWrite: false, opacity: 0.48 });
  box(group, edge, width, WATER_HEIGHT, 0.009, 0, WATER_HEIGHT / 2, -0.045);
  group.visible = false;
  return { group, setTime(seconds) { waterTime.value = seconds; } };
}
