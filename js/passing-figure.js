import * as THREE from '../vendor/three/three.module.js';
import { place, plane } from './geometry.js';
import { canvasTexture } from './textures.js';

const CROSSING_START = 0.38;
export const CROSSING_END = 3.35;
const RIGHT_EDGE = 1.93;
const CROSSING_DEPTH = -5.4;
const CROSSING_SLOPE = 0.16;
const CROSSING_ANGLE = Math.atan(CROSSING_SLOPE);
const STEP_SECONDS = 0.40;

function positionAt(time) {
  const ratio = THREE.MathUtils.clamp((time - CROSSING_START) / (CROSSING_END - CROSSING_START), 0, 1);
  return RIGHT_EDGE * (1 - 2 * ratio);
}

function depthOffset(x) {
  return (RIGHT_EDGE - x) * CROSSING_SLOPE;
}

export function setFigureStride({ arms, legs }, stride) {
  for (const [index, side] of [-1, 1].entries()) {
    legs[index].rotation.x = stride ? side * stride * 0.35 : 0;
    arms[index].rotation.x = stride ? -side * stride * 0.27 : 0;
  }
}

export function buildPassingFigure(hall, walker) {
  const { figure } = walker;
  const marks = place(hall, new THREE.Group(), 0, 0, CROSSING_DEPTH);
  const sole = canvasTexture(64, 128, ctx => {
    ctx.fillStyle = '#192521';
    ctx.beginPath();
    ctx.roundRect(12, 4, 40, 74, [18, 18, 10, 10]);
    ctx.roundRect(17, 84, 30, 37, [7, 7, 12, 12]);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    for (const y of [21, 37, 54, 101]) ctx.fillRect(10, y, 44, 3);
  }).texture;
  const track = new THREE.MeshBasicMaterial({ map: sole, transparent: true, opacity: 0.82, depthWrite: false });
  const steps = Array.from({ length: 7 }, (_, index) => {
    const at = 0.62 + STEP_SECONDS * index;
    const x = positionAt(at) - 0.13;
    const side = index % 2 ? 1 : -1;
    const mark = plane(marks, track, 0.178, 0.336, x, 0.012, depthOffset(x) + side * 0.111);
    mark.rotation.x = -Math.PI / 2;
    mark.rotateZ(Math.PI / 2 + CROSSING_ANGLE + side * 0.12);
    mark.renderOrder = 2;
    mark.visible = false;
    return { at, x, mark };
  });

  return {
    apply() { marks.visible = true; },
    reset() {
      marks.visible = false;
      steps.forEach(({ mark }) => { mark.visible = false; });
    },
    setTime(time, previous, playCue) {
      figure.visible = time >= CROSSING_START && time < CROSSING_END;
      if (figure.visible) {
        const phase = (time - steps[0].at) / STEP_SECONDS * Math.PI;
        const stride = Math.cos(phase);
        const x = positionAt(time);
        figure.position.set(x, (1 - Math.abs(stride)) * 0.05, CROSSING_DEPTH + depthOffset(x));
        figure.rotation.y = -Math.PI / 2 + CROSSING_ANGLE;
        setFigureStride(walker, stride);
      }
      for (const { at, mark } of steps) mark.visible = time >= at;
      if (playCue) {
        const step = steps.findLast(({ at }) => at > previous && at <= time);
        if (step && time - step.at < STEP_SECONDS * 0.75) playCue('footstep', step.x);
      }
    },
  };
}
