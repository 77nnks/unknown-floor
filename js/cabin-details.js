import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { canvasTexture, radialTexture, signTexture } from './textures.js';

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

function reflectionTexture() {
  return silhouetteTexture(ctx => {
    const glow = ctx.createRadialGradient(50, 45, 3, 50, 45, 39);
    glow.addColorStop(0, '#c0e7cb80');
    glow.addColorStop(1, '#7cbca400');
    ctx.fillStyle = glow;
    ctx.fillRect(7, 4, 86, 86);
    ctx.fillStyle = '#0a1715';
    ctx.beginPath();
    ctx.ellipse(50, 43, 12.4, 17.6, -0.10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(50, 73, 26, 19, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c3e0ccae';
    ctx.fillRect(46.1, 41.9, 1.5, 1.15);
    ctx.fillRect(53.3, 41.7, 1.5, 1.15);
  });
}

function eyeTexture() {
  return silhouetteTexture(ctx => {
    ctx.fillStyle = '#c7b3a3';
    ctx.beginPath();
    ctx.moveTo(15, 50);
    ctx.quadraticCurveTo(50, 12, 85, 50);
    ctx.quadraticCurveTo(50, 84, 15, 50);
    ctx.fill();
    ctx.fillStyle = '#a15b3d';
    ctx.beginPath();
    ctx.ellipse(50, 49, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#180f0d';
    ctx.beginPath();
    ctx.ellipse(50, 49, 7, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5e4cc';
    ctx.fillRect(47, 43, 3, 3);
  });
}

function clue(parent, texture, width, height, x, y, z) {
  const image = plane(parent, new THREE.MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false, toneMapped: false, opacity: 0,
  }), width, height, x, y, z);
  image.visible = false;
  return image;
}

export function buildCabinDetails(scene) {
  const shell = standard(0x38433d, { metalness: 0.31, roughness: 0.46 });
  const glass = standard(0x162925, { metalness: 0.38, roughness: 0.19 });
  const inset = standard(0x111b17);
  const trim = standard(0x757d6b, { metalness: 0.34, roughness: 0.37 });
  const service = place(scene, new THREE.Group(), -2.096, 1.89, 1.39);
  service.rotation.y = Math.PI / 2;
  box(service, shell, 0.79, 0.76, 0.049, 0, 0, 0.021);
  box(service, trim, 0.67, 0.63, 0.022, 0, -0.041, 0.051);
  box(service, shell, 0.636, 0.596, 0.019, 0, -0.041, 0.064);
  const panelLabel = new THREE.MeshBasicMaterial({
    map: signTexture('点 検 口', 'SERVICE', '#b3bcaa', '#343e36'),
  });
  plane(service, panelLabel, 0.235, 0.062, 0, 0.292, 0.047);
  const left = clue(service, handTexture(), 0.61, 0.59, 0, -0.045, 0.078);

  const observation = place(scene, new THREE.Group(), 2.096, 1.88, 1.34);
  observation.rotation.y = -Math.PI / 2;
  box(observation, shell, 0.86, 0.93, 0.056, 0, 0, 0.021);
  box(observation, trim, 0.753, 0.758, 0.028, 0, 0.006, 0.058);
  box(observation, glass, 0.714, 0.717, 0.021, 0, 0.008, 0.08);
  const glassSheen = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#718c7c42'], [1, '#718c7c00']]),
    transparent: true, depthWrite: false,
  });
  plane(observation, glassSheen, 0.68, 0.64, 0, 0.057, 0.093);
  const right = clue(observation, reflectionTexture(), 0.70, 0.70, 0, 0.013, 0.096);

  const vent = place(scene, new THREE.Group(), 0, 3.08, 0.84);
  vent.rotation.x = Math.PI / 2;
  box(vent, shell, 0.99, 0.48, 0.067, 0, 0, 0.014);
  box(vent, inset, 0.89, 0.38, 0.016, 0, 0, 0.051);
  const up = clue(vent, eyeTexture(), 0.79, 0.45, 0, 0, 0.062);
  for (const position of [-0.155, -0.095, 0.095, 0.155]) {
    box(vent, trim, 0.888, 0.011, 0.014, 0, position, 0.073);
  }

  const down = clue(scene, printsTexture(), 1.22, 1.32, -0.91, 0.005, 0.98);
  down.rotation.x = -Math.PI / 2;
  return { left, right, up, down };
}
