import * as THREE from '../vendor/three/three.module.js';
import { plane } from './geometry.js';
import { renderToTarget } from './render-target.js';
import { LOOK_PRESETS, OBSERVER_LOOK, OBSERVER_POSITION } from './view.js';

export const VIEW_DELAY = 1.35;
const SAMPLE_INTERVAL = 0.025;

export function createViewPlayback() {
  let time = 0;
  let latest = LOOK_PRESETS.front;
  let displayed = LOOK_PRESETS.front;
  let samples = [];

  return {
    get displayed() { return displayed; },
    get pending() { return samples.length > 0; },
    reset() {
      time = 0;
      latest = displayed = LOOK_PRESETS.front;
      samples = [];
    },
    record({ yaw, pitch }) {
      if (yaw === latest.yaw && pitch === latest.pitch) return;
      latest = { yaw, pitch };
      const due = Math.floor(time / SAMPLE_INTERVAL) * SAMPLE_INTERVAL + VIEW_DELAY;
      const sample = { due, pose: latest };
      if (samples.at(-1)?.due === due) samples[samples.length - 1] = sample;
      else samples.push(sample);
    },
    advance(seconds) {
      time = seconds;
      const previous = displayed;
      while (samples[0]?.due <= time) displayed = samples.shift().pose;
      return displayed.yaw !== previous.yaw || displayed.pitch !== previous.pitch;
    },
    capture() {
      return { time, latest, displayed, samples: samples.slice() };
    },
    restore(saved) {
      ({ time, latest, displayed } = saved);
      samples = saved.samples.slice();
    },
  };
}

export function buildDelayedPane(frame) {
  const playback = createViewPlayback();
  const target = new THREE.WebGLRenderTarget(384, 384, { minFilter: THREE.LinearFilter });
  const camera = new THREE.PerspectiveCamera(59, 1, 0.055, 44);
  camera.rotation.order = 'YXZ';
  const material = new THREE.MeshBasicMaterial({
    map: target.texture, color: 0xb2dfca, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
  });
  const pane = plane(frame, material, 0.699, 0.700, 0, 0.008, 0.095);
  pane.visible = false;

  return {
    pane,
    playback,
    setCoverage(coverage) {
      pane.visible = coverage > 0;
      material.opacity = 0.94 * coverage;
    },
    render(renderer, scene) {
      const { yaw, pitch } = playback.displayed;
      camera.position.set(-yaw * OBSERVER_LOOK.lean / OBSERVER_LOOK.yaw, OBSERVER_POSITION.height, OBSERVER_POSITION.depth);
      camera.rotation.set(OBSERVER_LOOK.level + pitch, yaw, 0);
      pane.visible = false;
      try {
        renderToTarget(renderer, target, scene, camera);
      } finally {
        pane.visible = true;
      }
    },
  };
}
