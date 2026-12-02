import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { signTexture } from './textures.js';

const RADIUS = 0.56;
const ROOM_LENGTH = 6.2;
const ROOM_WIDTH = 3.29;
const ROOM_FLOOR = -2.39;
const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function clippedMaterial(material, cut) {
  const clipped = material.clone();
  clipped.onBeforeCompile = shader => {
    shader.uniforms.floorCut = cut;
    shader.vertexShader = 'varying vec2 aperturePoint;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n aperturePoint = (modelMatrix * vec4(transformed, 1.0)).xz;',
    );
    shader.fragmentShader = 'uniform vec3 floorCut; varying vec2 aperturePoint;\n' + shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\n if (distance(aperturePoint, floorCut.xy) < floorCut.z) discard;',
    );
  };
  return clipped;
}

export function buildFloorAperture(hall, floor, fixtures) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const cut = { value: new THREE.Vector3() };
  const layers = [floor, ...fixtures.map(({ reflection }) => reflection)].map(mesh => ({
    mesh, regular: mesh.material, clipped: clippedMaterial(mesh.material, cut),
  }));
  const concrete = standard(0x505044, { roughness: 0.82, emissive: 0x29261e, emissiveIntensity: 0.36 });
  const beam = standard(0x484a3d, { metalness: 0.28, roughness: 0.67, emissive: 0x252419, emissiveIntensity: 0.34 });
  const green = standard(0x557065, { metalness: 0.42, roughness: 0.56, emissive: 0x263a32, emissiveIntensity: 0.32 });
  const bronze = standard(0x876745, { metalness: 0.40, roughness: 0.61, emissive: 0x442818, emissiveIntensity: 0.36 });
  const paint = standard(0xbb9256, { emissive: 0x6a461f, emissiveIntensity: 0.38 });
  const rimMaterial = standard(0x353a32, { side: THREE.DoubleSide, roughness: 0.84 });

  const middle = -ROOM_LENGTH / 2 - 0.085;
  box(group, concrete, ROOM_WIDTH, 0.072, ROOM_LENGTH, 0, ROOM_FLOOR, middle);
  for (const side of [-1, 1]) {
    box(group, concrete, 0.10, 2.41, ROOM_LENGTH, side * (ROOM_WIDTH / 2 - 0.045), -1.22, middle);
    box(group, beam, 0.13, 0.13, ROOM_LENGTH, side * (ROOM_WIDTH / 2 - 0.12), -0.31, middle);
    for (const z of [-0.72, -2.49, -4.44, -5.92]) {
      box(group, beam, 0.118, 2.32, 0.11, side * (ROOM_WIDTH / 2 - 0.125), -1.18, z);
    }
  }
  for (const z of [-0.101, -ROOM_LENGTH - 0.105]) {
    box(group, concrete, ROOM_WIDTH, 2.42, 0.055, 0, -1.21, z);
  }
  for (const [index, [x, y, radius]] of [[-0.79, -0.86, 0.099], [-0.43, -1.12, 0.074], [0.36, -1.43, 0.13]].entries()) {
    const pipe = place(group, new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, ROOM_LENGTH - 0.12, 15), index === 2 ? bronze : green), x, y, middle);
    pipe.rotation.x = Math.PI / 2;
    const coupling = new THREE.CylinderGeometry(radius * 1.24, radius * 1.24, 0.109, 14);
    for (const z of [-1.58, -3.65, -5.43]) {
      place(group, new THREE.Mesh(coupling, beam), x, y, z).rotation.x = Math.PI / 2;
      box(group, beam, 0.043, 0.72, 0.048, x, y + 0.28, z);
    }
  }
  for (const [z, material] of [[-2.74, bronze], [-3.74, green], [-4.84, bronze]]) {
    const route = new THREE.CatmullRomCurve3([
      [-1.53, -0.35, z], [-0.92, -0.35, z], [-0.43, -0.45, z],
      [0.68, -0.45, z], [0.98, -0.53, z], [1.03, -0.84, z],
    ].map(([x, y, depth]) => new THREE.Vector3(x, y, depth)));
    place(group, new THREE.Mesh(new THREE.TubeGeometry(route, 24, 0.076, 12), material), 0, 0, 0);
    for (const x of [-0.22, 0.55]) {
      place(group, new THREE.Mesh(new THREE.CylinderGeometry(0.103, 0.103, 0.092, 15), beam), x, -0.45, z)
        .rotation.z = Math.PI / 2;
    }
  }
  const valve = place(group, new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.026, 7, 20), paint), 0.36, -1.19, -3.12);
  valve.rotation.x = Math.PI / 2;
  box(group, paint, 0.28, 0.019, 0.018, 0.36, -1.19, -3.12);
  box(group, paint, 0.019, 0.019, 0.28, 0.36, -1.19, -3.12);
  box(group, beam, 0.040, 0.26, 0.041, 0.36, -1.32, -3.12);
  box(group, beam, 0.72, 0.052, 3.59, -0.14, ROOM_FLOOR + 0.043, -3.38);
  for (let index = 0; index < 15; index += 1) {
    box(group, index % 5 === 0 ? paint : bronze, 0.70, 0.025, 0.019, -0.14, ROOM_FLOOR + 0.080, -1.73 - index * 0.233);
  }
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfac784, toneMapped: false });
  for (const z of [-1.21, -3.43, -5.56]) {
    box(group, beam, 0.13, 0.116, 0.61, 1.55, -1.08, z);
    box(group, lamp, 0.013, 0.064, 0.51, 1.479, -1.097, z);
    place(group, new THREE.PointLight(0xf6ba7e, 9.2, 2.7, 2), 1.30, -1.34, z);
  }
  const roomLabel = signTexture('配管室', 'PIPE SERVICE', '#e0cba8', '#4d503d');
  plane(group, standard(0xffffff, { map: roomLabel, emissive: 0x3f3322, emissiveIntensity: 0.3 }),
    0.54, 0.19, -1.55, -0.86, -2.94).rotation.y = Math.PI / 2;

  const lip = place(group, new THREE.Group(), 0, 0, 0);
  place(lip, new THREE.Mesh(new THREE.CylinderGeometry(RADIUS, RADIUS - 0.035, 0.105, 48, 1, true), rimMaterial),
    0, -0.0475, 0);
  place(lip, new THREE.Mesh(new THREE.TorusGeometry(RADIUS - 0.006, 0.013, 7, 48), beam), 0, 0.003, 0).rotation.x = Math.PI / 2;
  const raycast = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  const hit = new THREE.Vector3();
  let enabled = false;
  group.visible = false;

  function reveal(visible) {
    if (visible === group.visible) return;
    group.visible = visible;
    if (!visible) cut.value.set(0, 0, 0);
    for (const { mesh, clipped, regular } of layers) mesh.material = visible ? clipped : regular;
  }

  return {
    cut,
    get enabled() { return enabled; },
    setEnabled(active) {
      enabled = active;
      if (!active) reveal(false);
    },
    track(camera, anchor) {
      camera.updateMatrixWorld();
      cursor.set(anchor?.x ?? 0, anchor?.y ?? 0);
      raycast.setFromCamera(cursor, camera);
      if (!raycast.ray.intersectPlane(FLOOR_PLANE, hit) || Math.abs(hit.x) > ROOM_WIDTH / 2
        || hit.z > -0.12 || hit.z < -ROOM_LENGTH) {
        reveal(false);
        return;
      }
      lip.position.set(
        THREE.MathUtils.clamp(hit.x, -0.97, 0.97), 0,
        THREE.MathUtils.clamp(hit.z, -5.65, -0.70),
      );
      cut.value.set(lip.position.x, lip.position.z, RADIUS);
      reveal(true);
    },
  };
}
