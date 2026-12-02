import * as THREE from '../vendor/three/three.module.js';
import { beveledBox, box, place, plane, standard } from './geometry.js';
import { brushedMetal, brushedMetalNormal, cabinDiffuser, floorTexture, radialTexture, signTexture } from './textures.js';
import { buildThresholdGears } from './threshold-gears.js';

const APERTURE = 2.80;
const DOOR_HEIGHT = 2.65;

function makeControlPanel(cabin, metal, edge, dark) {
  const panel = place(cabin, new THREE.Group(), 1.73, 1.56, 0.371);
  beveledBox(panel, edge, 0.418, 0.967, 0.045, 0, 0, 0, 0.011);
  box(panel, metal, 0.387, 0.936, 0.025, 0, 0, 0.028);
  const label = signTexture('運転操作盤', 'LIFT CONTROL', '#c7c6ae', '#3b4039');
  plane(panel, standard(0xffffff, { map: label }), 0.286, 0.088, 0, 0.369, 0.043);

  const hitAreas = [];
  const lamps = {};
  const labels = [
    { direction: 'up', title: '▲', subtitle: '上 昇', y: 0.178 },
    { direction: 'down', title: '▼', subtitle: '下 降', y: -0.037 },
  ];
  for (const { direction, title, subtitle, y } of labels) {
    const background = box(panel, dark, 0.255, 0.159, 0.029, 0, y, 0.050);
    background.userData.direction = direction;
    const button = standard(0xc4c2a2, {
      map: signTexture(title, subtitle, '#e8d9b7', '#494b3e'),
      metalness: 0.08, emissive: 0xf2a464, emissiveIntensity: 0,
    });
    plane(panel, button, 0.225, 0.135, 0, y, 0.066);
    hitAreas.push(background);
    lamps[direction] = button;
  }

  const alarm = standard(0xa6492c, { roughness: 0.48 });
  place(panel, new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.026, 20), alarm), 0, -0.262, 0.057)
    .rotation.x = Math.PI * 0.5;
  const alarmLabel = signTexture('非常', 'ALARM', '#d0bd9f', '#4c3c2c');
  plane(panel, standard(0xffffff, { map: alarmLabel }), 0.135, 0.043, 0, -0.361, 0.043);
  return { hitAreas, lamps };
}

export function buildElevator(parent) {
  const cabin = place(parent, new THREE.Group(), 0, 0, 0);
  const steel = { map: brushedMetal(), normalMap: brushedMetalNormal() };
  const metal = standard(0xb3bbb1, { ...steel, metalness: 0.37, roughness: 0.43 });
  const doorMetal = standard(0xb7b7a9, { ...steel, metalness: 0.46, roughness: 0.37 });
  const edge = standard(0x3b433d, { metalness: 0.38, roughness: 0.42 });
  const highlight = standard(0x918e7a, { metalness: 0.28, roughness: 0.29 });
  const dark = standard(0x171b19, { roughness: 0.64 });
  const floor = standard(0x4d544c, { map: metal.map, roughness: 0.58, metalness: 0.26 });

  const floorPanel = box(cabin, floor, 4.48, 0.12, 3.43, 0, -0.065, 1.70);
  const ceiling = place(cabin, new THREE.Group(), 0, 0, 0);
  box(ceiling, edge, 4.48, 0.11, 3.42, 0, 3.175, 1.70);
  box(cabin, metal, 4.48, 3.22, 0.16, 0, 1.58, 3.40);
  for (const side of [-1, 1]) {
    box(cabin, dark, 0.16, 3.22, 3.44, side * 2.21, 1.58, 1.72);
    for (let index = 0; index < 3; index += 1) {
      box(cabin, metal, 0.027, 3.03, 1.119, side * 2.119, 1.59, 0.584 + index * 1.133);
    }
    box(cabin, edge, 0.082, 0.148, 3.36, side * 2.10, 0.082, 1.71);
    beveledBox(cabin, highlight, 0.060, 0.040, 2.30, side * 1.995, 0.99, 1.86, 0.008);
    for (const z of [0.76, 2.97]) {
      box(cabin, edge, 0.125, 0.061, 0.082, side * 2.034, 0.99, z);
    }

    box(cabin, metal, 0.78, 2.653, 0.30, side * 1.79, 1.322, 0.205);
    box(cabin, edge, 0.128, 2.738, 0.353, side * 1.464, 1.355, 0.221);
    box(cabin, highlight, 0.026, 2.694, 0.026, side * 1.408, 1.342, 0.408);
    box(cabin, dark, 0.012, 2.64, 0.016, side * 2.075, 1.324, 0.366);
    box(cabin, edge, 0.76, 0.113, 0.020, side * 1.79, 0.10, 0.366);
  }

  box(cabin, metal, 4.36, 0.548, 0.37, 0, 2.903, 0.191);
  beveledBox(cabin, edge, 2.961, 0.11, 0.39, 0, 2.714, 0.215, 0.014);
  box(cabin, highlight, 2.849, 0.025, 0.026, 0, 2.663, 0.412);
  box(cabin, dark, 2.986, 0.030, 0.238, 0, 0.006, 0.185);
  const thresholdCover = place(cabin, new THREE.Group(), 0, 0, 0.065);
  for (let index = 0; index < 5; index += 1) {
    box(thresholdCover, index % 2 ? edge : highlight, 2.87, 0.016, 0.012, 0, 0.021, 0.035 + index * 0.042);
  }
  const thresholdGears = buildThresholdGears(cabin, thresholdCover, edge, highlight);

  const doors = [];
  for (const side of [-1, 1]) {
    const door = place(cabin, new THREE.Group(), 0, 0, 0);
    box(door, doorMetal, APERTURE / 2, DOOR_HEIGHT - 0.041, 0.091, 0, 1.331, 0.096);
    box(door, highlight, 0.023, DOOR_HEIGHT - 0.073, 0.009, side * -0.686, 1.328, 0.145);
    doors.push(door);
  }
  const doorSeal = box(cabin, new THREE.MeshBasicMaterial({ color: 0x171a17, fog: false }),
    0.041, DOOR_HEIGHT - 0.039, 0.009, 0, 1.331, 0.043);

  const readout = floorTexture();
  beveledBox(cabin, edge, 0.747, 0.263, 0.047, 0, 2.876, 0.389, 0.012);
  box(cabin, dark, 0.696, 0.218, 0.024, 0, 2.876, 0.421);
  plane(cabin, new THREE.MeshBasicMaterial({ map: readout.texture, toneMapped: false }), 0.657, 0.192, 0, 2.876, 0.437);
  const { hitAreas, lamps } = makeControlPanel(cabin, metal, edge, dark);

  const maintenance = signTexture('定員  9名', '最大積載  600 KG', '#c3c5ad', '#454941');
  plane(cabin, standard(0xffffff, { map: maintenance }), 0.34, 0.107, -1.738, 1.83, 0.358);
  box(ceiling, edge, 1.63, 0.083, 0.91, 0, 3.092, 1.76);
  const lampRim = beveledBox(ceiling, highlight, 1.56, 0.827, 0.054, 0, 3.042, 1.76, 0.015);
  lampRim.rotation.x = Math.PI / 2;
  box(ceiling, dark, 1.45, 0.013, 0.733, 0, 3.010, 1.76);
  const diffuser = cabinDiffuser();
  const cabinTube = standard(0xe5d8b7, {
    map: diffuser, emissiveMap: diffuser, emissive: 0xf0dbac, emissiveIntensity: 1.6, roughness: 0.74,
  });
  plane(ceiling, cabinTube, 1.405, 0.679, 0, 3.002, 1.76).rotation.x = Math.PI / 2;
  const lampScrew = new THREE.CylinderGeometry(0.012, 0.013, 0.008, 9);
  for (const x of [-0.742, 0.742]) {
    for (const z of [1.398, 2.122]) {
      place(ceiling, new THREE.Mesh(lampScrew, edge), x, 3.016, z);
    }
  }
  const cabinLight = place(cabin, new THREE.PointLight(0xf6dfb2, 18, 6.2, 2), 0, 2.85, 1.54);
  const spillMaterial = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#dbeedeb0'], [0.35, '#c7e8d07f'], [1, '#b3d6c200']]),
    transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending,
  });
  const spill = plane(cabin, spillMaterial, 2.85, 1.88, 0, 0.001, 0.67);
  spill.rotation.x = -Math.PI / 2;

  let displayKey = '';
  let doorFraction = -1;
  return {
    hitAreas,
    floorPanel,
    ceiling,
    thresholdGears,
    setLighting(open, motion, corridorLight) {
      const spread = open * open * (3 - 2 * open);
      spill.scale.x = Math.max(0.08, spread);
      spill.visible = spread > 0.01 && floorPanel.visible && corridorLight.intensity > 0;
      spillMaterial.color.copy(corridorLight.color);
      spillMaterial.opacity = 0.39 * spread * Math.min(1, corridorLight.intensity / 19);
      cabinLight.intensity = 18 - motion * 4.8;
      cabinTube.emissiveIntensity = 1.6 - motion * 0.44;
    },
    setDoor(fraction) {
      if (doorFraction === fraction) return;
      doorFraction = fraction;
      const eased = fraction * fraction * (3 - 2 * fraction);
      const position = APERTURE / 4 + 0.006 + eased * 1.415;
      doors[0].position.x = -position;
      doors[1].position.x = position;
      doorSeal.visible = fraction < 0.034;
    },
    setDisplay(floorNumber, direction, fault) {
      const key = [floorNumber, direction, fault].join('/');
      if (key === displayKey) return;
      displayKey = key;
      readout.redraw(floorNumber, direction, fault);
      lamps.up.emissiveIntensity = direction === 'up' ? 0.35 : 0;
      lamps.down.emissiveIntensity = direction === 'down' ? 0.35 : 0;
    },
  };
}
