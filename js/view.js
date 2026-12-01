export const OBSERVER_POSITION = { height: 1.65, depth: 2.87 };
export const OBSERVER_LOOK = { yaw: 35 * (Math.PI / 180), pitch: 20 * (Math.PI / 180), lean: 0.40, level: -0.004 };

export const LOOK_PRESETS = {
  left: { yaw: 0.53, pitch: 0 },
  right: { yaw: -0.53, pitch: 0 },
  up: { yaw: 0, pitch: 0.31 },
  down: { yaw: 0, pitch: -0.31 },
  front: { yaw: 0, pitch: 0 },
};

export const LOOK_KEYS = {
  a: 'left', d: 'right', q: 'up', e: 'down',
  arrowleft: 'left', arrowright: 'right', r: 'front',
};

const VIEW_RANGE = { left: [0.30, 0.48], right: [0.30, 0.48], up: [0.18, 0.28], down: [0.18, 0.28] };

export function isViewAnomaly(anomaly) {
  return Boolean(anomaly?.lookDirection || anomaly?.gaze);
}

export function clueOpacity(view, direction) {
  const target = LOOK_PRESETS[direction];
  const angle = target.yaw ? view.yaw * Math.sign(target.yaw) : view.pitch * Math.sign(target.pitch);
  const [start, full] = VIEW_RANGE[direction];
  const t = Math.max(0, Math.min(1, (angle - start) / (full - start)));
  return t * t * (3 - 2 * t);
}
