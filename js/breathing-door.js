import * as THREE from '../vendor/three/three.module.js';
import { place } from './geometry.js';

export const DOOR_PRESS_SECONDS = 5.45;

export function buildBreathingDoor(panel, attachments) {
  const { x: width, y: height, z: thickness } = panel.scale;
  const geometry = new THREE.BoxGeometry(width, height, thickness, 20, 28, 1);
  const positions = geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage);
  geometry.getAttribute('normal').setUsage(THREE.DynamicDrawUsage);
  const rest = positions.array.slice();
  const bent = place(panel.parent, new THREE.Mesh(geometry, panel.material), ...panel.position);
  bent.frustumCulled = false;
  bent.visible = false;

  const features = attachments.map(mesh => ({
    mesh, rest: mesh.position.clone(), rotation: mesh.rotation.clone(), orientation: mesh.quaternion.clone(),
  }));
  const delta = new THREE.Quaternion();
  const xAxis = new THREE.Vector3(1, 0, 0);
  const yAxis = new THREE.Vector3(0, 1, 0);
  const pulses = [
    { start: 0, duration: 1.74, center: 0.03, radius: 0.47, depth: 0.26 },
    { start: 1.68, duration: 1.40, center: -0.30, radius: 0.36, depth: 0.28 },
    { start: 2.93, duration: 2.84, center: 0.21, radius: 0.42, depth: 0.48 },
  ];
  const cueTimes = pulses.map(({ start, duration }) => start + duration * 0.19);

  function setTime(time, previous = time, playCue) {
    panel.visible = time === 0;
    bent.visible = time > 0;
    if (!bent.visible) {
      for (const { mesh, rest, rotation } of features) {
        mesh.position.copy(rest);
        mesh.rotation.copy(rotation);
      }
      return;
    }

    if (cueTimes.some(cue => previous < cue && cue <= time)) playCue?.('doorStrain', -1.5);
    const pressures = pulses.map(pulse => {
      const phase = THREE.MathUtils.clamp((time - pulse.start) / pulse.duration, 0, 1);
      return Math.sin(Math.PI * phase) ** 2 * pulse.depth;
    });
    const dent = 0.105 * THREE.MathUtils.smoothstep(time, 4.02, DOOR_PRESS_SECONDS);
    function offset(x, y) {
      const across = Math.max(0, Math.cos(Math.PI * x / width)) ** 1.65;
      const vertical = Math.max(0, Math.cos(Math.PI * y / height));
      let pressure = dent;
      for (const [index, pulse] of pulses.entries()) {
        pressure += pressures[index] * Math.exp(-((y - pulse.center) ** 2) / (pulse.radius ** 2));
      }
      return across * vertical * pressure;
    }

    for (let index = 0; index < positions.count; index += 1) {
      const start = index * 3;
      positions.setZ(index, rest[start + 2] + offset(rest[start], rest[start + 1]));
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();

    for (const { mesh, rest, orientation } of features) {
      const x = rest.x - panel.position.x;
      const y = rest.y - panel.position.y;
      const step = 0.003;
      const pitch = Math.atan2(offset(x, y + step) - offset(x, y - step), 2 * step);
      const yaw = -Math.atan2(offset(x + step, y) - offset(x - step, y), 2 * step);
      mesh.position.z = rest.z + offset(x, y);
      mesh.quaternion.setFromAxisAngle(yAxis, yaw).multiply(delta.setFromAxisAngle(xAxis, pitch)).multiply(orientation);
    }
  }

  return { setTime };
}
