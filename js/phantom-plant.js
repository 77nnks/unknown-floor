import * as THREE from '../vendor/three/three.module.js';
import { leafBlade } from './leaf-blade.js';

export const PHANTOM_PLANT_SECONDS = 4.85;

export function buildPhantomPlant(plant, contact, wall, light) {
  const shadow = light.shadow;
  const regular = {
    light: light.position.clone(),
    target: light.target.position.clone(),
    intensity: shadow.intensity,
    bias: shadow.normalBias,
  };
  const lowLight = new THREE.Vector3(0.28, -2.11, -0.24);
  const wallTarget = new THREE.Vector3(1.72, -1.66, -1.39);
  const ghostFaces = new Map();
  const parts = plant.children.filter(part => part.isMesh && part !== contact).map(part => {
    const material = part.material;
    if (!ghostFaces.has(material.side)) {
      ghostFaces.set(material.side, new THREE.MeshBasicMaterial({
        side: material.side, colorWrite: false, depthWrite: false,
      }));
    }
    return { part, material, ghost: ghostFaces.get(material.side) };
  });
  const leaves = parts.filter(({ part }) => part.geometry === leafBlade).map(({ part }) => ({
    part, pitch: part.rotation.x, roll: part.rotation.z,
  }));
  let active = false;

  return {
    get active() { return active; },
    setActive(enabled) {
      if (active === enabled) return;
      active = enabled;
      // Keep the original meshes in the light's depth pass.
      for (const { part, material, ghost } of parts) part.material = enabled ? ghost : material;
      contact.visible = !enabled;
      wall.receiveShadow = enabled;
      light.position.copy(enabled ? lowLight : regular.light);
      light.target.position.copy(enabled ? wallTarget : regular.target);
      shadow.intensity = enabled ? 0.98 : regular.intensity;
      shadow.normalBias = enabled ? 0.011 : regular.bias;
      shadow.needsUpdate = true;
    },
    setTime(time) {
      const sway = THREE.MathUtils.smoothstep(time, 0, 0.36)
        * (1 - THREE.MathUtils.smoothstep(time, 3.45, PHANTOM_PLANT_SECONDS));
      for (const [index, { part, pitch, roll }] of leaves.entries()) {
        const phase = 3.9 * time - index * 0.71;
        part.rotation.x = pitch + sway * 0.54 * Math.sin(phase);
        part.rotation.z = roll + sway * 0.36 * Math.sin(phase * 0.82 + 0.57);
      }
      shadow.needsUpdate = true;
    },
  };
}
