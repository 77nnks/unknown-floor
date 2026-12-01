import * as THREE from '../vendor/three/three.module.js';
import { place, plane, standard } from './geometry.js';
import { radialTexture, seededRandom } from './textures.js';

export function buildUpwardRain(hall) {
  const group = place(hall, new THREE.Group(), 0.25, 0, -4.49);
  const random = seededRandom(3541);
  const droplets = Array.from({ length: 38 }, () => ({
    x: (random() - 0.5) * 1.83,
    z: (random() - 0.5) * 2.25,
    offset: random(),
    pace: 0.43 + random() * 0.31,
    length: 0.74 + random() * 0.58,
  }));
  const geometry = new THREE.SphereGeometry(1, 7, 5);
  const material = standard(0x9adecf, { metalness: 0.28, roughness: 0.28, emissive: 0x76c5b5, emissiveIntensity: 0.38 });
  const instances = new THREE.InstancedMesh(geometry, material, droplets.length);
  instances.frustumCulled = false;
  instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  place(group, instances, 0, 0, 0);
  const marker = new THREE.Object3D();
  const damp = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#51848492'], [0.62, '#558e8057'], [1, '#4b7a6a00']]),
    transparent: true, depthWrite: false,
  });
  plane(group, damp, 2.51, 3.26, 0, 0.015, 0).rotation.x = -Math.PI / 2;
  group.visible = false;

  function setTime(time) {
    for (const [index, drop] of droplets.entries()) {
      const progress = (drop.offset + time * drop.pace) % 1;
      const fade = Math.min(1, progress * 8, (1 - progress) * 8);
      const size = Math.max(0.001, fade);
      marker.position.set(drop.x, 0.04 + 2.56 * progress, drop.z);
      marker.scale.set(0.023 * size, 0.096 * drop.length * size, 0.023 * size);
      marker.updateMatrix();
      instances.setMatrixAt(index, marker.matrix);
    }
    instances.instanceMatrix.needsUpdate = true;
  }

  setTime(0);
  return { group, setTime };
}
