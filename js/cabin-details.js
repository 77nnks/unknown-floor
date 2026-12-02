import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, plane, standard } from './geometry.js';
import { canvasTexture, floorTexture, radialTexture, signTexture } from './textures.js';
import { buildVentFasteners } from './vent-fasteners.js';
import { buildObservationPortal } from './observation-portal.js';
import { buildEscapeMap } from './escape-map.js';
import { buildGlassCondensation } from './glass-condensation.js';
import { buildDelayedPane } from './delayed-pane.js';
import { buildFrameGlove } from './frame-glove.js';
import { buildClimbingShadow } from './climbing-shadow.js';

function silhouetteTexture(draw) {
  return canvasTexture(256, 256, ctx => {
    ctx.save();
    ctx.scale(2.56, 2.56);
    draw(ctx);
    ctx.restore();
  }).texture;
}

function printsTexture() {
  return silhouetteTexture(ctx => {
    for (const [x, y, turn] of [[36, 78, -0.19], [65, 58, 0.18], [42, 27, -0.12]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.fillStyle = '#b4c8b590';
      ctx.beginPath();
      ctx.roundRect(-6.7, -14, 13.4, 18.8, [6, 6, 3, 3]);
      ctx.roundRect(-4.3, 7, 8.6, 7.2, [2, 2, 3, 3]);
      ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      for (const offset of [-8, -3, 2]) ctx.fillRect(-5.1, offset, 10.2, 1.35);
      ctx.restore();
      ctx.restore();
    }
  });
}

function handTexture() {
  return silhouetteTexture(ctx => {
    ctx.fillStyle = '#c0d2b6be';
    ctx.shadowColor = '#b9cbb7b0';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(51, 61, 15, 16, 0.17, 0, Math.PI * 2);
    ctx.fill();
    for (const [x, y, length, angle] of [[36, 59, 14, -0.83], [42, 47, 20, -0.23], [50, 46, 25, -0.08],
      [57, 47, 23, 0.07], [63, 49, 17, 0.2]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.roundRect(-2.2, -length, 4.4, length, 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillRect(46, 75, 2.2, 12);
    ctx.fillRect(54, 74, 1.5, 20);
  });
}

function buildGlassFigure(observation) {
  const group = place(observation, new THREE.Group(), 0.045, -0.015, 0.103);
  const glow = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#a3cabcbe'], [0.43, '#6d9488a0'], [1, '#57867800']]),
    transparent: true, depthWrite: false, toneMapped: false,
  });
  plane(group, glow, 0.56, 0.59, 0, 0.007, 0);

  const skin = standard(0x131c1b, { transparent: true, roughness: 0.83 });
  const coat = standard(0x0a1412, { transparent: true, roughness: 0.93 });
  const eyes = new THREE.MeshBasicMaterial({ color: 0xc7e0cf, transparent: true, toneMapped: false });
  const shape = new THREE.SphereGeometry(1, 14, 10);
  function oval(parent, material, x, y, z, width, height, depth) {
    const part = place(parent, new THREE.Mesh(shape, material), x, y, z);
    part.scale.set(width, height, depth);
    part.renderOrder = 2;
  }

  const shoulders = new THREE.LatheGeometry([
    [0, -0.235], [0.128, -0.235], [0.147, -0.18], [0.16, -0.108],
    [0.149, -0.077], [0.102, -0.056], [0.045, -0.031], [0.035, 0], [0, 0],
  ].map(([radius, height]) => new THREE.Vector2(radius, height)), 18);
  const body = place(group, new THREE.Mesh(shoulders, coat), 0, -0.035, 0.052);
  body.scale.z = 0.43;
  body.renderOrder = 2;
  const head = place(group, new THREE.Group(), 0, 0.045, 0.06);
  oval(head, skin, 0, 0, 0, 0.066, 0.10, 0.057);
  oval(head, skin, 0, -0.006, 0.047, 0.011, 0.019, 0.016);
  for (const side of [-1, 1]) {
    oval(head, eyes, side * 0.024, 0.015, 0.054, 0.007, 0.0038, 0.004);
  }
  group.visible = false;

  return {
    setPose(opacity, yaw, pitch) {
      group.visible = opacity > 0;
      glow.opacity = skin.opacity = coat.opacity = opacity;
      eyes.opacity = opacity * 0.79;
      head.rotation.set(pitch * 1.03, 0.73 + (yaw + 0.53) * 2.2, 0.07);
    },
  };
}

function buildVentEye(vent) {
  const eye = place(vent, new THREE.Group(), 0, 0, 0.060);
  const shape = new THREE.SphereGeometry(1, 24, 14);
  const sclera = standard(0xa19986, { roughness: 0.45, transparent: true });
  const lid = standard(0x624334, { roughness: 0.74, transparent: true });
  const iris = standard(0x9f5134, { roughness: 0.41, transparent: true });
  const rim = standard(0x51322b, { roughness: 0.64, transparent: true });
  const pupil = new THREE.MeshBasicMaterial({ color: 0x1c1411, transparent: true });
  const glint = new THREE.MeshBasicMaterial({ color: 0xe8cdb3, transparent: true, toneMapped: false });
  function oval(parent, material, x, y, z, width, height, depth) {
    const mesh = place(parent, new THREE.Mesh(shape, material), x, y, z);
    mesh.scale.set(width, height, depth);
  }
  oval(eye, sclera, 0, 0, 0.005, 0.24, 0.075, 0.031);
  for (const side of [-1, 1]) {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.241, 0, 0.011),
      new THREE.Vector3(0, side * 0.145, 0.043), new THREE.Vector3(0.241, 0, 0.011));
    place(eye, new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.007, 5), lid), 0, 0, 0);
  }
  const inner = place(eye, new THREE.Group(), 0, 0.003, 0.036);
  oval(inner, rim, 0, 0, 0, 0.074, 0.061, 0.008);
  oval(inner, iris, 0, 0, 0.004, 0.065, 0.054, 0.008);
  oval(inner, pupil, 0, 0, 0.010, 0.031, 0.043, 0.006);
  oval(inner, glint, -0.019, -0.014, 0.015, 0.010, 0.007, 0.004);
  eye.visible = false;

  return {
    setPose(opacity, yaw, pitch) {
      eye.visible = opacity > 0;
      sclera.opacity = lid.opacity = iris.opacity = rim.opacity = pupil.opacity = opacity;
      glint.opacity = opacity * 0.74;
      inner.position.x = -yaw * 0.19;
      inner.position.y = 0.019 + (pitch - 0.31) * 0.13;
      inner.rotation.y = -yaw * 0.42;
    },
  };
}

function clue(parent, texture, width, height, x, y, z) {
  const image = plane(parent, new THREE.MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false, toneMapped: false, opacity: 0,
  }), width, height, x, y, z);
  image.visible = false;
  return image;
}

function buildServiceHatch(service, shell) {
  const hinge = place(service, new THREE.Group(), 0.318, -0.041, 0.064);
  box(hinge, shell, 0.636, 0.596, 0.019, -0.318, 0, 0);
  const compartment = place(service, new THREE.Group(), 0, -0.041, 0.067);
  const back = standard(0x181a17, { roughness: 0.76 });
  const housing = standard(0x646456, { metalness: 0.43, roughness: 0.39 });
  const cable = standard(0x8a5843, { roughness: 0.84 });
  box(compartment, back, 0.631, 0.591, 0.023, 0, 0, 0.004);
  box(compartment, housing, 0.537, 0.249, 0.043, 0.003, 0.082, 0.027);
  box(compartment, back, 0.487, 0.187, 0.026, 0.003, 0.088, 0.047);
  const display = floorTexture();
  display.redraw(0, 'down', true);
  plane(compartment, new THREE.MeshBasicMaterial({ map: display.texture, toneMapped: false }),
    0.459, 0.163, 0.003, 0.088, 0.061);
  for (const x of [-0.214, 0.205]) {
    box(compartment, housing, 0.094, 0.093, 0.034, x, -0.202, 0.027);
    const wire = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x * 0.55, -0.045, 0.039),
      new THREE.Vector3(x * 1.52, -0.082, 0.069), new THREE.Vector3(x, -0.175, 0.047));
    place(compartment, new THREE.Mesh(new THREE.TubeGeometry(wire, 10, 0.009, 6), cable), 0, 0, 0);
  }
  const warningGlow = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#d8714c38'], [0.52, '#d8714c1f'], [1, '#d8714c00']]),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  plane(compartment, warningGlow, 0.54, 0.54, 0, -0.016, 0.063);
  compartment.visible = false;
  return {
    setOpen(progress) {
      hinge.rotation.y = progress * 1.52;
      compartment.visible = progress > 0.04;
    },
  };
}

export function buildCabinDetails(scene, ceiling) {
  const shell = standard(0x38433d, { metalness: 0.31, roughness: 0.46 });
  const glass = standard(0x162925, { metalness: 0.38, roughness: 0.19 });
  const inset = standard(0x111b17);
  const trim = standard(0x757d6b, { metalness: 0.34, roughness: 0.37 });
  const service = place(scene, new THREE.Group(), -2.096, 1.89, 1.39);
  service.rotation.y = Math.PI / 2;
  beveledBox(service, shell, 0.79, 0.76, 0.049, 0, 0, 0.021, 0.010);
  box(service, trim, 0.67, 0.63, 0.022, 0, -0.041, 0.051);
  const serviceHatch = buildServiceHatch(service, shell);
  const panelLabel = new THREE.MeshBasicMaterial({
    map: signTexture('点 検 口', 'SERVICE', '#b3bcaa', '#343e36'),
  });
  plane(service, panelLabel, 0.235, 0.062, 0, 0.292, 0.047);
  const left = clue(service, handTexture(), 0.61, 0.59, 0, -0.045, 0.078);

  const observation = place(scene, new THREE.Group(), 2.096, 1.88, 1.34);
  observation.rotation.y = -Math.PI / 2;
  beveledBox(observation, shell, 0.86, 0.93, 0.056, 0, 0, 0.021, 0.010);
  beveledBox(observation, trim, 0.753, 0.758, 0.028, 0, 0.006, 0.058, 0.007);
  box(observation, glass, 0.714, 0.717, 0.021, 0, 0.008, 0.08);
  const glassSheen = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#718c7c42'], [1, '#718c7c00']]),
    transparent: true, depthWrite: false,
  });
  plane(observation, glassSheen, 0.68, 0.64, 0, 0.057, 0.093);
  const glassFigure = buildGlassFigure(observation);
  const observationPortal = buildObservationPortal(observation);
  const glassCondensation = buildGlassCondensation(observation);
  const delayedPane = buildDelayedPane(observation);

  const vent = place(ceiling, new THREE.Group(), 0, 3.08, 0.84);
  vent.rotation.x = Math.PI / 2;
  beveledBox(vent, shell, 0.99, 0.48, 0.067, 0, 0, 0.014, 0.009);
  box(vent, inset, 0.89, 0.38, 0.016, 0, 0, 0.051);
  const ventEye = buildVentEye(vent);
  for (const position of [-0.155, -0.095, 0.095, 0.155]) {
    box(vent, trim, 0.888, 0.011, 0.014, 0, position, 0.073);
  }
  const ventFasteners = buildVentFasteners(vent);

  const down = clue(scene, printsTexture(), 1.22, 1.32, -0.91, 0.005, 0.98);
  down.rotation.x = -Math.PI / 2;
  return {
    clues: { left, down }, glassFigure, observationPortal, glassCondensation, delayedPane, serviceHatch, ventEye, ventFasteners,
    escapeMap: buildEscapeMap(service), frameGlove: buildFrameGlove(scene),
    climbingShadow: buildClimbingShadow(scene),
  };
}

export function buildShaft(scene) {
  const shaft = place(scene, new THREE.Group(), 0, 0, 1.70);
  const wall = standard(0x2a3a36, { emissive: 0x172723, emissiveIntensity: 0.62 });
  const beam = standard(0x595c50, { metalness: 0.49, roughness: 0.45, emissive: 0x404339, emissiveIntensity: 0.25 });
  const cable = standard(0x192521, { roughness: 0.66 });
  const upperLamp = new THREE.MeshBasicMaterial({ color: 0xe6a866, toneMapped: false });
  const lowerLamp = new THREE.MeshBasicMaterial({ color: 0x7fa99a, toneMapped: false });
  box(shaft, wall, 4.40, 4.5, 0.11, 0, -2.26, -1.68);
  box(shaft, wall, 4.40, 4.5, 0.11, 0, -2.26, 1.68);
  box(shaft, wall, 4.40, 0.14, 3.48, 0, -4.46, 0);
  for (const side of [-1, 1]) {
    box(shaft, wall, 0.11, 4.5, 3.43, side * 2.18, -2.26, 0);
    box(shaft, beam, 0.135, 0.061, 3.40, side * 2.075, -0.025, 0);
    box(shaft, beam, 0.10, 4.3, 0.085, side * 1.87, -2.19, -1.54);
    for (const x of [0.62, 0.70]) box(shaft, cable, 0.023, 4.32, 0.027, side * x, -2.19, -0.71);
  }
  box(shaft, beam, 4.21, 0.071, 0.124, 0, -0.027, -1.62);
  box(shaft, beam, 4.21, 0.071, 0.124, 0, -0.027, 1.62);
  for (let level = 0; level < 4; level += 1) {
    const y = -0.30 - 0.63 * level;
    const z = -1.52 + level * 0.08;
    box(shaft, beam, 3.55, 0.046, 0.104, 0, y, z);
    for (const side of [-1, 1]) {
      box(shaft, level === 0 ? upperLamp : lowerLamp, 0.42, 0.038, 0.026, side * 1.21, y - 0.074, z + 0.056);
    }
  }
  const pane = new THREE.MeshBasicMaterial({ color: 0x3c655a, opacity: 0.19, transparent: true, depthWrite: false });
  plane(shaft, pane, 4.14, 3.18, 0, 0.002, 0).rotation.x = -Math.PI / 2;
  shaft.visible = false;
  return shaft;
}
