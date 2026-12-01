import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { radialTexture } from './textures.js';

const ANGLE = 0.244;
const LENS_Z = 0.284;

export function buildTrackingLight(hall) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const casing = standard(0x48534a, { metalness: 0.43, roughness: 0.46 });
  const ring = standard(0x7a7769, { metalness: 0.48, roughness: 0.38 });
  const lens = new THREE.MeshBasicMaterial({ color: 0xeebc87, toneMapped: false });
  box(group, casing, 0.54, 0.052, 0.34, 0, 2.772, -1.69);
  for (const side of [-1, 1]) box(group, casing, 0.046, 0.18, 0.091, side * 0.253, 2.663, -1.69);
  const head = place(group, new THREE.Group(), 0, 2.578, -1.69);
  const cylinder = place(head, new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.163, 0.43, 18), casing), 0, 0, 0.036);
  cylinder.rotation.x = Math.PI / 2;
  const bezel = place(head, new THREE.Mesh(new THREE.CylinderGeometry(0.204, 0.206, 0.056, 20), ring), 0, 0, 0.256);
  bezel.rotation.x = Math.PI / 2;
  place(head, new THREE.Mesh(new THREE.CircleGeometry(0.169, 22), lens), 0, 0, LENS_Z + 0.006);
  const target = place(group, new THREE.Object3D(), 0, 0.014, -3.9);
  const spotlight = place(head, new THREE.SpotLight(0xffd9a9, 59, 8.2, ANGLE, 0.62, 2), 0, 0, LENS_Z);
  spotlight.target = target;
  spotlight.castShadow = true;
  spotlight.shadow.mapSize.set(512, 512);
  spotlight.shadow.camera.near = 0.24;
  spotlight.shadow.normalBias = 0.018;

  const shape = new THREE.ConeGeometry(1, 1, 36, 1, true);
  shape.translate(0, -0.5, 0);
  shape.rotateX(-Math.PI / 2);
  const volume = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    vertexShader: `
      varying float beamDepth;
      varying vec3 surfaceNormal;
      varying vec3 toEye;
      #include <fog_pars_vertex>
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        beamDepth = position.z;
        surfaceNormal = normalMatrix * normal;
        toEye = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      varying float beamDepth;
      varying vec3 surfaceNormal;
      varying vec3 toEye;
      #include <fog_pars_fragment>
      void main() {
        float edge = abs(dot(normalize(surfaceNormal), normalize(toEye)));
        float body = smoothstep(0.0, 0.23, beamDepth) * (1.0 - smoothstep(0.55, 1.0, beamDepth));
        gl_FragColor = vec4(0.93, 0.65, 0.39, body * (0.019 + 0.094 * edge));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
  const beam = place(head, new THREE.Mesh(shape, volume), 0, 0, LENS_Z);
  const poolMaterial = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#f8c789bd'], [0.38, '#dfaa763d'], [1, '#dbab7400']]),
    opacity: 0.41, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pool = plane(group, poolMaterial, 1.45, 1.96, 0, 0.014, target.position.z);
  pool.rotation.x = -Math.PI / 2;

  function aim({ yaw, pitch }) {
    target.position.set(-yaw * 2.00, 0.014, -3.78 - pitch * 4.65);
    head.lookAt(target.position);
    const length = head.position.distanceTo(target.position) - LENS_Z;
    const radius = length * Math.tan(ANGLE);
    beam.scale.set(radius, radius, length);
    pool.position.copy(target.position);
    pool.scale.setScalar(0.90 + 0.18 * (length - 2.75));
  }

  aim({ yaw: 0, pitch: 0 });
  group.visible = false;
  return { group, aim };
}
