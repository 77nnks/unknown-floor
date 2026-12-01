import * as THREE from '../vendor/three/three.module.js';
import { plane } from './geometry.js';
import { renderToTarget } from './render-target.js';

const FLOOR_HEIGHT = 0.021;

export function buildMirrorFloor(hall, width, depth, { exitDoor, exitGlow, exitLight }) {
  const target = new THREE.WebGLRenderTarget(544, 304, { minFilter: THREE.LinearFilter });
  const camera = new THREE.PerspectiveCamera();
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const reflectedFocus = new THREE.Vector3();
  const clip = new THREE.Plane(up, -FLOOR_HEIGHT + 0.003);
  const textureTransform = new THREE.Matrix4();
  const normalToUV = new THREE.Matrix4().set(
    0.5, 0, 0, 0.5,
    0, 0.5, 0, 0.5,
    0, 0, 0.5, 0.5,
    0, 0, 0, 1,
  );
  const opacity = { value: 0 };
  const surface = new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, toneMapped: false,
    uniforms: {
      reflection: { value: target.texture }, reflectionTransform: { value: textureTransform }, coverage: opacity,
    },
    vertexShader: `
      uniform mat4 reflectionTransform;
      varying vec4 reflectionPoint;
      void main() {
        reflectionPoint = reflectionTransform * modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D reflection;
      uniform float coverage;
      varying vec4 reflectionPoint;
      void main() {
        vec2 uv = reflectionPoint.xy / reflectionPoint.w;
        vec3 mirrored = texture2D(reflection, clamp(uv, 0.0, 1.0)).rgb;
        gl_FragColor = vec4(mirrored * 0.74 + vec3(0.022, 0.035, 0.033), coverage * 0.91);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = plane(hall, surface, width - 0.021, depth - 0.018, 0, FLOOR_HEIGHT, -depth / 2);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 2;
  mesh.visible = false;

  return {
    mesh,
    setCoverage(value) {
      opacity.value = value;
      mesh.visible = value > 0;
    },
    render(renderer, scene, sourceCamera) {
      sourceCamera.getWorldDirection(direction).reflect(up);
      camera.position.copy(sourceCamera.position);
      camera.position.y = 2 * FLOOR_HEIGHT - camera.position.y;
      camera.up.copy(up).applyQuaternion(sourceCamera.quaternion).reflect(up);
      camera.lookAt(reflectedFocus.copy(camera.position).add(direction));
      camera.updateMatrixWorld();
      camera.projectionMatrix.copy(sourceCamera.projectionMatrix);
      camera.projectionMatrix.elements[8] *= -1;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      textureTransform.copy(normalToUV).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);

      const clippingPlanes = renderer.clippingPlanes;
      const door = exitDoor.visible;
      const landing = exitGlow.visible;
      const light = exitLight.intensity;
      mesh.visible = false;
      exitDoor.visible = false;
      exitGlow.visible = true;
      exitLight.intensity = 64;
      renderer.clippingPlanes = [clip];
      try {
        renderToTarget(renderer, target, scene, camera);
      } finally {
        renderer.clippingPlanes = clippingPlanes;
        exitLight.intensity = light;
        exitGlow.visible = landing;
        exitDoor.visible = door;
        mesh.visible = true;
      }
    },
  };
}
