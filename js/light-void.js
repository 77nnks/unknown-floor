import * as THREE from '../vendor/three/three.module.js';
import { place } from './geometry.js';

export const LIGHT_VOID_SECONDS = 5.2;
const { lerp, smoothstep } = THREE.MathUtils;
const SPACE = new THREE.Vector3(1.28, 1.33, 0.83);

const volumeVertex = `
  varying vec3 surface;
  void main() {
    surface = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const volumeFragment = `
  uniform vec3 origin;
  uniform vec3 extent;
  uniform vec2 figure;
  uniform float gait;
  uniform float strength;
  uniform float time;
  varying vec3 surface;

  float capsule(vec3 p, vec3 a, vec3 b, vec2 radius) {
    vec3 arm = b - a;
    float t = clamp(dot(p - a, arm) / dot(arm, arm), 0.0, 1.0);
    return length(p - a - t * arm) - mix(radius.x, radius.y, t);
  }

  float figureDistance(vec3 p) {
    p -= vec3(figure.x, 0.0, figure.y);
    p.z *= 0.57;
    float head = length((p - vec3(0.026, 1.032, 0.008)) * vec3(1.10, 0.86, 1.01)) - 0.113;
    float torso = length((p - vec3(-0.010, 0.677, 0.0)) * vec3(1.07, 0.55, 1.27)) - 0.182;
    float body = min(head, min(torso, capsule(p, vec3(0.016, 0.82, 0.0), vec3(0.024, 0.988, 0.006), vec2(0.070, 0.052))));
    for (int i = 0; i < 2; i += 1) {
      float side = i == 0 ? -1.0 : 1.0;
      float stride = gait * side;
      vec3 shoulder = vec3(side * 0.159, 0.828, 0.008);
      vec3 wrist = vec3(side * 0.229 - stride * 0.096, 0.438 + stride * 0.036, 0.015 - stride * 0.092);
      vec3 elbow = mix(shoulder, wrist, 0.52) + vec3(side * 0.031, 0.0, -0.017);
      body = min(body, capsule(p, shoulder, elbow, vec2(0.061, 0.049)));
      body = min(body, capsule(p, elbow, wrist, vec2(0.049, 0.035)));
      vec3 hip = vec3(side * 0.081, 0.548, 0.0);
      vec3 foot = vec3(side * 0.099 + stride * 0.147, 0.084 + max(0.0, stride) * 0.075, stride * 0.119);
      vec3 knee = mix(hip, foot, 0.53) + vec3(stride * 0.026, 0.004, 0.022);
      body = min(body, capsule(p, hip, knee, vec2(0.086, 0.062)));
      body = min(body, capsule(p, knee, foot, vec2(0.062, 0.044)));
    }
    return body;
  }

  void main() {
    vec3 eye = cameraPosition - origin;
    vec3 ray = normalize(surface - eye);
    vec3 reciprocal = sign(ray + vec3(0.0000001)) / max(abs(ray), vec3(0.000001));
    vec3 planesA = (-extent - eye) * reciprocal;
    vec3 planesB = (extent - eye) * reciprocal;
    vec3 near = min(planesA, planesB);
    vec3 far = max(planesA, planesB);
    float entry = max(0.0, max(near.x, max(near.y, near.z)));
    float end = min(far.x, min(far.y, far.z));
    float stepSize = max(0.0, end - entry) / 24.0;
    float column = 0.0;
    float blocker = 0.0;
    float standingHeight = origin.y - 0.035;
    for(int i = 0; i < 24; i += 1) {
      vec3 p = eye + ray * (entry + (float(i) + 0.5) * stepSize);
      float height = clamp((extent.y - p.y) / (2.0 * extent.y), 0.0, 1.0);
      vec2 radius = vec2(0.569, 0.102) + height * vec2(0.638, 0.659);
      float rim = length(p.xz / radius);
      float shaft = (1.0 - smoothstep(0.60, 1.0, rim)) * smoothstep(0.0, 0.12, height)
        * (1.0 - 0.22 * smoothstep(0.73, 1.0, height));
      if (shaft < 0.001) continue;
      float grain = 0.85 + 0.15 * sin(p.x * 23.3 + p.z * 29.2 + p.y * 11.1 + time * 0.8)
        * sin(p.z * 19.0 - p.x * 13.0 + p.y * 19.0 - time * 0.55);
      vec3 standing = vec3(p.x, (p.y + standingHeight) * 0.67, p.z);
      float gap = smoothstep(-0.012, 0.035, figureDistance(standing));
      column += shaft * grain * gap * stepSize;
      blocker += (1.0 - gap) * min(1.0, shaft * 1.37) * stepSize;
    }
    float opacity = (1.0 - exp(-column * 1.22)) * 0.76;
    float silhouette = smoothstep(0.017, 0.32, blocker);
    vec3 light = mix(vec3(0.75, 0.98, 0.76), vec3(0.017, 0.028, 0.019), silhouette);
    gl_FragColor = vec4(light, strength * max(opacity, 0.86 * silhouette));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function buildLightVoid(hall, fixtureZ) {
  const group = place(hall, new THREE.Group(), 0, 0, fixtureZ);
  const origin = new THREE.Vector3(0, 1.36, fixtureZ);
  const uniforms = {
    origin: { value: origin },
    extent: { value: SPACE },
    figure: { value: new THREE.Vector2() },
    gait: { value: 0 },
    strength: { value: 0 },
    time: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: volumeVertex,
    fragmentShader: volumeFragment,
    transparent: true,
    depthWrite: false,
  });
  place(group, new THREE.Mesh(new THREE.BoxGeometry(2 * SPACE.x, 2 * SPACE.y, 2 * SPACE.z), material), 0, origin.y, 0);
  const lamp = place(group, new THREE.PointLight(0x9bd3a1, 0, 4.0, 2), 0, 2.54, 0);

  function setTime(time) {
    const movement = smoothstep(time, 0.62, 4.52);
    const gait = Math.sin(movement * Math.PI * 6) * Math.sin(movement * Math.PI) * 0.84;
    uniforms.figure.value.set(lerp(-0.39, 0.37, movement), Math.sin(movement * Math.PI) * 0.18 - 0.049);
    uniforms.gait.value = gait;
    uniforms.strength.value = smoothstep(time, 0.04, 0.54);
    uniforms.time.value = time;
    lamp.intensity = 3.8 * uniforms.strength.value;
  }

  setTime(0);
  group.visible = false;
  return { group, setTime };
}
