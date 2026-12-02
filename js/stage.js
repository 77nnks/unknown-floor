import * as THREE from '../vendor/three/three.module.js';
import { buildCleaningCart } from './cart.js';
import { beveledBox, box, place, plane, standard } from './geometry.js';
import { buildExitPassages, EXIT_OPENING } from './passage.js';
import { buildServiceRoom, SERVICE_ROOM } from './service-room.js';
import { buildMaintenanceRoom, MAINTENANCE_ROOM } from './maintenance-room.js';
import { buildUpwardRain } from './upward-rain.js';
import { buildVines } from './vines.js';
import { buildPassingFigure } from './passing-figure.js';
import { buildWaterSurface } from './water.js';
import { buildRoof } from './roof.js';
import { buildUndergroundPlatform } from './underground-platform.js';
import { buildPaperDrift } from './papers.js';
import { buildTrackingLight } from './tracking-light.js';
import { buildTwistedHall } from './twisted-hall.js';
import { buildSurveillance } from './surveillance.js';
import { buildMirrorFloor } from './mirror-floor.js';
import { buildFloatingTiles } from './floating-tiles.js';
import { buildWallPhone } from './wall-phone.js';
import { buildClockPieces } from './clock-pieces.js';
import { buildClockGlass } from './clock-glass.js';
import { buildSplitWall } from './split-wall.js';
import { buildGlassPartition } from './glass-partition.js';
import { buildBreathingDoor } from './breathing-door.js';
import { buildUmbrella } from './umbrella.js';
import { buildAnglePoster } from './angle-poster.js';
import { buildWindowLight } from './window-light.js';
import { buildFloorGlints } from './floor-glints.js';
import { buildRollingShutter } from './rolling-shutter.js';
import { buildSlidingDrawers } from './sliding-drawers.js';
import { buildCorridorMist } from './corridor-mist.js';
import { leafBlade } from './leaf-blade.js';
import { buildGlassLens } from './glass-lens.js';
import { buildWallMarble } from './wall-marble.js';
import { buildCrossingLift } from './crossing-lift.js';
import { buildCorridorProjection } from './corridor-projection.js';
import { buildSplitTriangle } from './split-triangle.js';
import { buildPeelingWall } from './peeling-wall.js';
import { buildWalkingBoots } from './walking-boots.js';
import { buildHallAtrium } from './hall-atrium.js';
import { buildCeilingConduits } from './ceiling-conduits.js';
import { buildFloorCord } from './floor-cord.js';
import { buildLightVoid } from './light-void.js';
import { buildPaintedHall } from './painted-hall.js';
import { buildPhantomPlant } from './phantom-plant.js';
import { buildFoldingLadder } from './folding-ladder.js';
import { buildFloorAperture } from './floor-aperture.js';
import { buildFloodedStair } from './flooded-stair.js';
import {
  brushedMetal, canvasTexture, clockTexture, fixtureReflection, floorTexture, officePoster, plaster, radialTexture,
  seededRandom, signTexture, terrazzo, wallShadow,
} from './textures.js';

const HALL_WIDTH = 3.4;
const HALL_HEIGHT = 2.8;
const HALL_DEPTH = 18;
const HALL_EXTENSION = 10.25;
const HALF_PI = Math.PI * 0.5;
const ROOF_OPENING = { near: -2.14, far: -6.14, height: HALL_HEIGHT };
const FLUORESCENT_TUBE = new THREE.CylinderGeometry(0.027, 0.027, 1.198, 14);
const TUBE_END = new THREE.CylinderGeometry(0.032, 0.032, 0.042, 12);

function floorMark(parent, material, width, depth, x, z) {
  const mark = plane(parent, material, width, depth, x, 0.007, z);
  mark.rotation.x = -HALF_PI;
  return mark;
}

function wallSpan(parent, side, length, middle, material, trim, guard) {
  const wallX = side * HALL_WIDTH / 2;
  const surface = plane(parent, material, length, HALL_HEIGHT, wallX, 1.4, middle);
  surface.rotation.y = -side * HALF_PI;
  box(parent, trim, 0.040, 0.129, length, side * 1.682, 0.065, middle);
  box(parent, guard, 0.025, 0.039, length, side * 1.691, 0.88, middle);
  return surface;
}

function finishEdges(parent, side, length, middle, { lining, shadow, upperShadow }) {
  const angle = side === 1 ? Math.PI : 0;
  const floorShadow = floorMark(parent, shadow, 0.44, length, side * 1.48, middle);
  floorShadow.position.y = 0.004;
  floorShadow.rotateZ(angle);
  plane(parent, upperShadow, 0.46, length, side * 1.47, 2.788, middle).rotation.set(HALF_PI, 0, angle);
  box(parent, lining, 0.076, 0.044, length, side * 1.652, 2.767, middle);
  box(parent, lining, 0.017, 0.024, length, side * 0.873, 2.786, middle);
}

function buildHallExtension(hall, { trim, plasterMaterial, ceiling, floor, wallGuard, finish }) {
  const group = place(hall, new THREE.Group(), 0, 0, 0);
  const middle = -HALL_DEPTH - HALL_EXTENSION / 2;
  const fraction = HALL_EXTENSION / HALL_DEPTH;
  const floorSurface = floor.material.clone();
  const textureRepeats = [];
  for (const key of ['map', 'normalMap']) {
    const texture = floor.material[key].clone();
    texture.offset.y += texture.repeat.y;
    texture.repeat.y *= fraction;
    texture.needsUpdate = true;
    floorSurface[key] = texture;
    textureRepeats.push({ texture, axis: 'y', repeat: texture.repeat.y });
  }
  const tiles = floorMark(group, floorSurface, HALL_WIDTH, HALL_EXTENSION, 0, middle);
  tiles.position.y = 0;
  tiles.receiveShadow = true;
  box(group, ceiling, HALL_WIDTH + 0.02, 0.08, HALL_EXTENSION, 0, 2.84, middle);

  for (const side of [-1, 1]) {
    const plasterSection = plasterMaterial.clone();
    const repeat = plasterMaterial.map.repeat.x;
    plasterSection.map = plasterMaterial.map.clone();
    plasterSection.map.repeat.x = fraction * repeat;
    plasterSection.map.offset.x = side === 1 ? -fraction * repeat : repeat;
    plasterSection.map.needsUpdate = true;
    textureRepeats.push({
      texture: plasterSection.map,
      axis: 'x',
      repeat: plasterSection.map.repeat.x,
      reverse: side === 1,
    });
    wallSpan(group, side, HALL_EXTENSION, middle, plasterSection, trim, wallGuard);
    finishEdges(group, side, HALL_EXTENSION, middle, finish);
  }
  for (let z = -18.75; z > -HALL_DEPTH - HALL_EXTENSION; z -= 1.25) {
    box(group, finish.lining, HALL_WIDTH, 0.013, 0.012, 0, 2.799, z);
  }
  group.visible = false;
  return {
    group,
    setRatio(ratio) {
      group.visible = ratio > 0;
      if (!group.visible) return;
      // Keep the first edge at the end of the original hall in world coordinates.
      group.scale.z = ratio;
      group.position.z = HALL_DEPTH * (ratio - 1);
      for (const { texture, axis, repeat, reverse } of textureRepeats) {
        texture.repeat[axis] = repeat * ratio;
        if (reverse) texture.offset.x = -repeat * ratio;
      }
    },
  };
}

function putWalls(hall, trim) {
  const roofCover = place(hall, new THREE.Group(), 0, 0, 0);
  const rightOpening = place(hall, new THREE.Group(), 0, 0, 0);
  const rightNear = place(rightOpening, new THREE.Group(), 0, 0, 0);
  const leftCover = place(hall, new THREE.Group(), 0, 0, 0);
  const leftOpening = place(hall, new THREE.Group(), 0, 0, 0);
  rightOpening.visible = false;
  leftOpening.visible = false;
  const plasterMaterial = standard(0xffffff, { map: plaster() });
  const wallGuard = standard(0x66786c);
  const lining = standard(0x5b635a);
  const ceiling = standard(0x969d91);
  const floor = floorMark(hall, standard(0xffffff, { ...terrazzo(), roughness: 0.71 }), HALL_WIDTH, HALL_DEPTH, 0, -9);
  floor.position.y = 0;
  floor.receiveShadow = true;
  const hallCeiling = box(hall, ceiling, HALL_WIDTH + 0.02, 0.08, HALL_DEPTH + 0.04, 0, 2.84, -9);
  const sideWidth = (HALL_WIDTH - EXIT_OPENING.width) / 2;
  const lintelHeight = HALL_HEIGHT - EXIT_OPENING.height;
  const endWall = place(hall, new THREE.Group(), 0, 0, 0);
  box(endWall, plasterMaterial, EXIT_OPENING.width, lintelHeight, 0.13, 0, HALL_HEIGHT - lintelHeight / 2, -18.06);
  const shadow = new THREE.MeshBasicMaterial({ map: wallShadow(), transparent: true, depthWrite: false, opacity: 0.58 });
  const upperShadow = shadow.clone();
  upperShadow.opacity = 0.64;
  const finish = { lining, shadow, upperShadow };
  let nearRightWall;

  function wallSectionMaterial(side, start, end, bottom = 0) {
    const material = plasterMaterial.clone();
    const map = plasterMaterial.map.clone();
    const repeat = plasterMaterial.map.repeat.x;
    map.repeat.set(repeat * (end - start) / HALL_DEPTH, 1 - bottom / HALL_HEIGHT);
    map.offset.set(repeat * (side === 1 ? start + HALL_DEPTH : -end) / HALL_DEPTH, bottom / HALL_HEIGHT);
    map.needsUpdate = true;
    material.map = map;
    return material;
  }

  for (const side of [-1, 1]) {
    box(endWall, plasterMaterial, sideWidth, HALL_HEIGHT, 0.13,
      side * (HALL_WIDTH - sideWidth) / 2, HALL_HEIGHT / 2, -18.06);
    const wallX = side * HALL_WIDTH / 2;
    const { width: recessWidth, height: recessHeight, z: recessZ } = side === 1 ? SERVICE_ROOM : MAINTENANCE_ROOM;
    const nearEdge = recessZ + recessWidth / 2;
    const farEdge = recessZ - recessWidth / 2;
    const spans = side === 1 ? [
      [roofCover, -HALL_DEPTH, farEdge], [roofCover, nearEdge, 0],
      [rightOpening, -HALL_DEPTH, ROOF_OPENING.far], [rightNear, ROOF_OPENING.near, 0],
    ] : [[leftCover, -HALL_DEPTH, 0], [leftOpening, -HALL_DEPTH, farEdge], [leftOpening, nearEdge, 0]];
    for (const [parent, start, end] of spans) {
      const middle = (start + end) / 2;
      const length = end - start;
      const material = parent === leftCover ? plasterMaterial : wallSectionMaterial(side, start, end);
      const surface = wallSpan(parent, side, length, middle, material, trim, wallGuard);
      if (parent === roofCover && end === 0) nearRightWall = surface;
    }
    const top = HALL_HEIGHT - recessHeight;
    plane(side === 1 ? roofCover : leftOpening, wallSectionMaterial(side, farEdge, nearEdge, recessHeight),
      recessWidth, top, wallX, HALL_HEIGHT - top / 2, recessZ).rotation.y = -side * HALF_PI;
    box(hall, trim, 0.49, HALL_HEIGHT, 0.076, side * 1.943, 1.4, -0.041);
    finishEdges(hall, side, HALL_DEPTH, -9, finish);
  }
  for (let index = 1; index <= 14; index += 1) {
    box(hall, lining, HALL_WIDTH, 0.013, 0.012, 0, 2.799, -1.25 * index);
  }
  const extension = buildHallExtension(hall, { trim, plasterMaterial, ceiling, floor, wallGuard, finish });
  return {
    roofCover, rightOpening, rightNear, leftCover, leftOpening, floor, hallCeiling, plasterMaterial,
    endWall, extension, nearRightWall, shadowTexture: shadow.map,
  };
}

function makeOfficeDoor(hall, x, z, turn, number, materials, { backed = true, canBend = false } = {}) {
  const { trim, dark, door, handle, officeSign, trimShadow } = materials;
  const opening = place(hall, new THREE.Group(), x, 0, z);
  opening.rotation.y = turn;
  const backing = backed ? box(opening, dark, 1.113, 2.218, 0.018, 0, 1.105, 0.008) : null;
  for (const side of [-1, 1]) {
    beveledBox(opening, trim, 0.068, 2.215, 0.074, side * 0.555, 1.107, 0.041, 0.006);
    plane(opening, trimShadow, 0.155, 2.23, side * 0.648, 1.116, 0.017).rotation.z = side === 1 ? 0 : Math.PI;
  }
  plane(opening, trimShadow, 0.16, 1.191, 0, 2.296, 0.017).rotation.z = HALF_PI;
  beveledBox(opening, trim, 1.179, 0.066, 0.074, 0, 2.201, 0.042, 0.006);
  box(opening, handle, 1.059, 0.015, 0.092, 0, 0.008, 0.084);

  const hinge = place(opening, new THREE.Group(), -0.512, 0, 0.055);
  const panel = box(hinge, door, 1.025, 2.134, 0.043, 0.512, 1.077, 0);
  box(hinge, dark, 0.092, 0.235, 0.009, 0.866, 1.061, 0.024);
  box(hinge, handle, 0.112, 0.027, 0.055, 0.817, 1.073, 0.057);
  box(hinge, handle, 0.019, 0.022, 0.035, 0.864, 1.006, 0.046);
  plane(hinge, officeSign, 0.37, 0.108, 0.509, 1.746, 0.023);
  const roomNumber = signTexture(number, 'OFFICE', '#dedcc1', '#48564b');
  plane(opening, standard(0xffffff, { map: roomNumber }), 0.226, 0.067, -0.418, 2.365, 0.016);
  const bending = canBend ? buildBreathingDoor(panel, hinge.children.slice(1)) : null;
  return { opening, hinge, bending, backing };
}

function makeClock(hall, trim, fixture) {
  const clock = place(hall, new THREE.Group(), -1.617, 2.236, -1.314);
  clock.rotation.y = 1.38;
  const assembled = place(clock, new THREE.Group(), 0, 0, 0);
  const frame = place(assembled, new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.265, 0.072, 40), trim), 0, 0, 0);
  frame.rotation.x = HALF_PI;
  const face = standard(0xffffff, { map: clockTexture(), roughness: 0.69 });
  place(assembled, new THREE.Mesh(new THREE.CircleGeometry(0.237, 48), face), 0, 0, 0.037);
  const darkHand = standard(0x242f27);
  const redHand = standard(0xa83f2a);
  function hand(angle, length, width, material, z) {
    const pivot = place(assembled, new THREE.Group(), 0, 0, z);
    pivot.rotation.z = angle;
    const outline = new THREE.Shape();
    outline.moveTo(-width / 2, -0.021);
    outline.lineTo(width / 2, -0.021);
    outline.lineTo(width / 2, length * 0.58);
    outline.lineTo(0, length);
    outline.lineTo(-width / 2, length * 0.58);
    outline.closePath();
    place(pivot, new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.006, bevelEnabled: false }), material), 0, 0, 0);
    return pivot;
  }
  const hands = [
    hand(0.93, 0.135, 0.023, darkHand, 0.047),
    hand(-1.04, 0.189, 0.016, darkHand, 0.059),
    hand(-2.48, 0.214, 0.016, redHand, 0.069),
  ];
  place(assembled, new THREE.Mesh(new THREE.CircleGeometry(0.021, 16), darkHand), 0, 0, 0.076);
  buildClockGlass(assembled, trim, fixture);
  return { clock, hands, clockPieces: buildClockPieces(clock, assembled, hands, trim) };
}

function makeExtinguisher(hall, dark, handle) {
  const mount = place(hall, new THREE.Group(), -1.487, 0, -1.92);
  beveledBox(mount, dark, 0.022, 0.315, 0.238, -0.189, 0.176, 0, 0.006);
  beveledBox(mount, dark, 0.319, 0.029, 0.267, -0.056, 0.093, 0, 0.007);
  for (const side of [-1, 1]) {
    box(mount, dark, 0.165, 0.071, 0.026, -0.106, 0.052, side * 0.095);
    box(mount, handle, 0.010, 0.017, 0.016, -0.174, 0.270, side * 0.079);
  }
  const contact = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#101b16a0'], [0.43, '#101b1660'], [1, '#101b1600']]),
    transparent: true, depthWrite: false,
  });
  floorMark(mount, contact, 0.43, 0.38, 0, 0);
  const extinguisher = place(hall, new THREE.Group(), -1.487, 0.08, -1.92);
  extinguisher.rotation.y = 0.54;
  const red = standard(0xaa3828, { metalness: 0.19, roughness: 0.3 });
  place(extinguisher, new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.117, 0.393, 20), red), 0, 0.220, 0);
  place(extinguisher, new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 10), red), 0, 0.405, 0).scale.y = 0.42;
  place(extinguisher, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.063, 12), handle), 0, 0.463, 0);
  box(extinguisher, dark, 0.035, 0.023, 0.138, 0, 0.497, -0.029).rotation.x = -0.15;
  box(extinguisher, red, 0.032, 0.020, 0.102, 0, 0.528, -0.026).rotation.x = -0.28;
  const hose = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.012, 0.464, 0.005),
    new THREE.Vector3(0.22, 0.453, 0.034),
    new THREE.Vector3(0.115, 0.137, 0.040),
  );
  place(extinguisher, new THREE.Mesh(new THREE.TubeGeometry(hose, 10, 0.012, 7, false), dark), 0, 0, 0);
  const label = signTexture('消火器', 'FIRE', '#343c30', '#ded8bf');
  plane(extinguisher, standard(0xffffff, { map: label }), 0.156, 0.098, 0, 0.261, 0.112);
  const wallLabel = signTexture('消火器', 'FIRE EQUIPMENT', '#efe3ca', '#973d32');
  plane(hall, standard(0xffffff, { map: wallLabel }), 0.20, 0.063, -1.697, 1.021, -1.92).rotation.y = HALF_PI;
  return { extinguisher, mount };
}

function makePlant(materials) {
  const { pot, soil, leaf, newLeaf, stem } = materials;
  const plant = new THREE.Group();
  place(plant, new THREE.Mesh(new THREE.CylinderGeometry(0.211, 0.148, 0.318, 10), pot), 0, 0.161, 0);
  place(plant, new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.216, 0.049, 10), pot), 0, 0.319, 0);
  place(plant, new THREE.Mesh(new THREE.CylinderGeometry(0.203, 0.203, 0.008, 10), soil), 0, 0.344, 0);

  const branchGeometry = new THREE.CylinderGeometry(0.009, 0.016, 1, 6);
  const up = new THREE.Vector3(0, 1, 0);
  const root = new THREE.Vector3(0, 0.344, 0);
  const random = seededRandom(372);
  for (let index = 0; index < 13; index += 1) {
    const angle = index * 2.4;
    const radius = 0.12 + random() * 0.28;
    const tip = new THREE.Vector3(Math.cos(angle) * radius, 0.59 + random() * 0.57, Math.sin(angle) * radius);
    const rise = tip.clone().sub(root);
    const branch = place(plant, new THREE.Mesh(branchGeometry, stem), tip.x / 2, (tip.y + root.y) / 2, tip.z / 2);
    branch.scale.y = rise.length();
    branch.quaternion.setFromUnitVectors(up, rise.normalize());
    const blade = place(plant, new THREE.Mesh(leafBlade, index % 3 ? leaf : newLeaf), tip.x, tip.y, tip.z);
    blade.scale.set(0.085 + random() * 0.043, 0.026, 0.188 + random() * 0.045);
    blade.rotation.set(0.27 + random() * 0.66, -angle + HALF_PI, -0.22 + random() * 0.43);
  }
  return plant;
}

function makeFigure(hall) {
  const figure = place(hall, new THREE.Group(), 0.11, 0, -13.75);
  const black = new THREE.MeshBasicMaterial({ color: 0x090b0a });
  function part(parent, geometry, x, y, z) {
    return place(parent, new THREE.Mesh(geometry, black), x, y, z);
  }
  part(figure, new THREE.SphereGeometry(0.122, 12, 8), 0.027, 1.749, 0).scale.y = 1.19;
  part(figure, new THREE.CylinderGeometry(0.052, 0.071, 0.151, 9), 0.017, 1.583, 0);
  part(figure, new THREE.CapsuleGeometry(0.144, 0.328, 5, 10), 0, 1.302, 0).scale.set(1.36, 1, 0.70);
  part(figure, new THREE.CylinderGeometry(0.113, 0.14, 0.36, 9), 0, 0.995, 0).scale.x = 1.30;
  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = place(figure, new THREE.Group(), side * 0.085, 0.80, 0);
    part(leg, new THREE.CapsuleGeometry(0.071, 0.644, 4, 8), 0, -0.355, 0).rotation.z = side * 0.037;
    part(leg, new THREE.CapsuleGeometry(0.058, 0.090, 3, 7), side * 0.015, -0.726, 0.04).rotation.x = HALF_PI;
    const arm = place(figure, new THREE.Group(), side * 0.185, 1.435, 0.019);
    part(arm, new THREE.CapsuleGeometry(0.053, 0.449, 4, 8), 0, -0.247, 0).rotation.z = side * 0.124;
    legs.push(leg);
    arms.push(arm);
  }
  figure.visible = false;
  return { figure, arms, legs };
}

function makeFixture(hall, housing, sockets, x, z, intensity, reflectionMap) {
  const color = 0xc5e4d5;
  const tube = standard(0xe1e9d9, { emissive: color, emissiveIntensity: 2.1, roughness: 0.45 });
  const mount = place(hall, new THREE.Group(), x, 2.771, z);
  box(mount, housing, 1.408, 0.038, 0.276, 0, 0, 0);
  box(mount, sockets, 1.323, 0.027, 0.226, 0, -0.025, 0);
  for (const zOffset of [-0.061, 0.061]) {
    place(mount, new THREE.Mesh(FLUORESCENT_TUBE, tube), 0, -0.061, zOffset).rotation.z = HALF_PI;
    for (const side of [-1, 1]) {
      place(mount, new THREE.Mesh(TUBE_END, sockets), side * 0.611, -0.061, zOffset).rotation.z = HALF_PI;
    }
  }
  for (const edge of [-1, 1]) {
    box(mount, housing, 1.363, 0.071, 0.025, 0, -0.027, edge * 0.122);
  }
  const light = place(mount, new THREE.PointLight(color, intensity, 6.9, 2), 0, -0.136, 0);
  const reflection = floorMark(hall, new THREE.MeshBasicMaterial({
    map: reflectionMap, color: 0xb1d0bc, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: Math.min(0.37, 0.19 + intensity / 115),
  }), 1.96, 1.85, x, z + 0.38);
  return { mount, tube, light, reflection };
}

function makeFixtureShadow(fixture) {
  const light = place(fixture.mount, new THREE.SpotLight(0xc5e4d5, 0, 5.8, 0.83, 0.48, 2), 0, -0.14, 0);
  light.target = place(fixture.mount, new THREE.Object3D(), 0, -2.77, -0.74);
  light.castShadow = true;
  light.shadow.mapSize.set(512, 512);
  light.shadow.camera.near = 0.24;
  light.shadow.intensity = 0.58;
  light.shadow.bias = -0.0003;
  light.shadow.normalBias = 0.023;
  light.shadow.autoUpdate = false;
  light.shadow.needsUpdate = true;
  return light;
}

function makeWanderingShadow(hall) {
  const map = canvasTexture(128, 256, (context, width, height) => {
    context.fillStyle = '#07100f';
    context.shadowColor = '#06100ee0';
    context.shadowBlur = 11;
    context.beginPath();
    context.ellipse(64, 57, 14, 24, -0.09, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(56, 73);
    context.quadraticCurveTo(43, 82, 37, 104);
    context.lineTo(27, 160);
    context.lineTo(40, 174);
    context.lineTo(50, 131);
    context.lineTo(53, 166);
    context.lineTo(48, 234);
    context.lineTo(60, 240);
    context.lineTo(66, 185);
    context.lineTo(73, 235);
    context.lineTo(82, 226);
    context.lineTo(75, 163);
    context.lineTo(78, 129);
    context.lineTo(90, 169);
    context.lineTo(101, 159);
    context.quadraticCurveTo(89, 77, 71, 74);
    context.closePath();
    context.fill();
    context.shadowBlur = 0;
    context.globalCompositeOperation = 'destination-in';
    const feather = context.createLinearGradient(0, 0, 0, height);
    feather.addColorStop(0, '#0003');
    feather.addColorStop(0.4, '#000d');
    feather.addColorStop(1, '#0008');
    context.fillStyle = feather;
    context.fillRect(0, 0, width, height);
  }).texture;
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.83 });
  const shadow = floorMark(hall, material, 1.08, 3.3, 0, -4.25);
  shadow.position.y = 0.018;
  shadow.renderOrder = 1;
  shadow.visible = false;
  return shadow;
}

function makeHangingWires(hall, mount, drop, tilt) {
  const wires = place(hall, new THREE.Group(), 0, 0, mount.position.z);
  const material = standard(0x1c2621);
  const geometry = new THREE.CylinderGeometry(0.009, 0.009, 1, 6);
  for (const x of [-0.49, 0.49]) {
    const ceiling = new THREE.Vector3(x, mount.position.y, 0);
    const casing = new THREE.Vector3(x * Math.cos(tilt), mount.position.y - drop + x * Math.sin(tilt), 0);
    const midpoint = ceiling.clone().lerp(casing, 0.5);
    const span = casing.sub(ceiling);
    const wire = place(wires, new THREE.Mesh(geometry, material), midpoint.x, midpoint.y, midpoint.z);
    wire.scale.y = span.length();
    wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), span.normalize());
  }
  wires.visible = false;
  return wires;
}

function makeDistantLift(hall, trim, dark, metal, handle) {
  const lift = place(hall, new THREE.Group(), 0, 0, -17.808);
  box(lift, trim, 1.91, 2.49, 0.14, 0, 1.243, 0);
  box(lift, dark, 1.59, 2.17, 0.15, 0, 1.079, 0.041);
  for (const side of [-1, 1]) {
    box(lift, metal, 0.759, 2.081, 0.047, side * 0.387, 1.068, 0.112);
    box(lift, handle, 0.037, 2.13, 0.042, side * 0.796, 1.08, 0.126);
  }
  box(lift, handle, 1.66, 0.041, 0.065, 0, 2.159, 0.112);
  box(lift, handle, 1.63, 0.031, 0.257, 0, 0.018, 0.151);
  const indicator = floorTexture();
  indicator.redraw(13, 'up');
  plane(lift, new THREE.MeshBasicMaterial({ map: indicator.texture, toneMapped: false, fog: false }),
    0.789, 0.219, 0, 2.44, 0.133);
  const button = new THREE.MeshBasicMaterial({ color: 0xea7049 });
  box(lift, button, 0.066, 0.116, 0.043, 0.868, 1.156, 0.118);
  lift.visible = false;
  return lift;
}

export function buildHall(parent) {
  const floorScene = place(parent, new THREE.Group(), 0, 0, 0);
  const hall = place(floorScene, new THREE.Group(), 0, 0, 0);
  const trim = standard(0x3c4a40, { metalness: 0.29, roughness: 0.58 });
  const dark = standard(0x202923);
  const handle = standard(0xa5a990, { metalness: 0.44, roughness: 0.40 });
  const door = standard(0x8b9b8c, { map: brushedMetal(), metalness: 0.21, roughness: 0.59 });
  const officeSign = standard(0xffffff, { map: signTexture('事務室', 'STAFF ONLY', '#383e32', '#bebca5') });
  const {
    roofCover, rightOpening, rightNear, leftCover, leftOpening, floor, hallCeiling,
    plasterMaterial, endWall, extension, nearRightWall, shadowTexture,
  } = putWalls(hall, trim);
  const trimShadow = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, opacity: 0.56 });
  const materials = { trim, dark, door, handle, officeSign, trimShadow };
  const { opening: missingDoor, hinge: movingDoor, bending: breathingDoor, backing: movingDoorBacking } =
    makeOfficeDoor(hall, -1.693, MAINTENANCE_ROOM.z, HALF_PI, 'A-01', materials, { canBend: true });
  buildMaintenanceRoom(leftOpening, -HALL_WIDTH / 2);
  function showMaintenanceRoom(visible) {
    leftCover.visible = movingDoorBacking.visible = !visible;
    leftOpening.visible = visible;
  }
  const ajarDoor = makeOfficeDoor(roofCover, 1.693, SERVICE_ROOM.z, -HALF_PI, 'B-01', materials, { backed: false }).hinge;
  const serviceRoom = buildServiceRoom(hall, HALL_WIDTH / 2);
  const roof = buildRoof(rightOpening, HALL_WIDTH / 2, SERVICE_ROOM.z, ROOF_OPENING);
  const wallSplit = buildSplitWall(rightOpening, HALL_WIDTH / 2, ROOF_OPENING, plasterMaterial);
  const undergroundPlatform = buildUndergroundPlatform(rightOpening, HALL_WIDTH / 2, ROOF_OPENING);
  const floodedStair = buildFloodedStair(rightOpening, HALL_WIDTH / 2, { ...ROOF_OPENING, near: -0.72 }, plasterMaterial, rightNear);
  makeOfficeDoor(hall, -1.693, -7.917, HALF_PI, 'A-02', materials);
  makeOfficeDoor(hall, 1.693, -8.538, -HALF_PI, 'B-02', materials);
  makeOfficeDoor(hall, -1.693, -12.528, HALF_PI, 'A-03', materials);
  makeOfficeDoor(hall, 1.693, -13.138, -HALF_PI, 'B-03', materials);
  const exitFacade = place(hall, new THREE.Group(), 0, 0, 0);
  const exitDoor = makeOfficeDoor(exitFacade, 0, -17.974, 0, '非常口', { ...materials, officeSign: dark });

  const sign = new THREE.MeshBasicMaterial({
    map: signTexture('非常口', 'EXIT', '#ecffe2', '#3b9165'), toneMapped: false, fog: false,
  });
  const abnormalExitSign = signTexture('戻るな', 'NO EXIT', '#ffe0c1', '#bd4732');
  box(exitFacade, trim, 0.984, 0.284, 0.061, 0, 2.556, -17.873);
  const exitSign = plane(exitFacade, sign, 0.946, 0.250, 0, 2.556, -17.839);
  const exitAmbient = place(hall, new THREE.PointLight(0x82c7ac, 3.8, 4.8, 2), 0, 2.52, -17.44);
  const distantLift = makeDistantLift(hall, trim, dark, door, handle);
  const { exitGlow, loopPassage } = buildExitPassages(hall, -18.0);
  const exitLight = place(hall, new THREE.PointLight(0xffdeaa, 0, 12, 2), 0, 1.372, -18.39);
  const brightFloor = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#ffdfafab'], [0.27, '#f2cf8f66'], [1, '#d8bc8000']]),
    transparent: true, depthWrite: false,
  });
  floorMark(exitGlow, brightFloor, 2.92, 6.14, 0, 1.965).position.y = 0.011;
  let opening = 0;
  const exit = {
    get opening() { return opening; },
    setOpening(amount) {
      if (opening === amount) return;
      opening = amount;
      exitDoor.backing.visible = amount === 0;
      exitDoor.hinge.rotation.y = 1.54 * amount;
      exitGlow.visible = amount > 0;
      exitLight.intensity = 64 * amount * amount;
      brightFloor.opacity = amount * amount;
    },
  };

  const poster = place(hall, new THREE.Group(), 1.665, 1.737, -1.758);
  poster.rotation.y = -HALF_PI;
  box(poster, trim, 0.645, 0.907, 0.039, 0, 0, 0);
  const posterFace = plane(poster, standard(0xffffff, { map: officePoster() }), 0.599, 0.861, 0, 0, 0.021);

  const { extinguisher, mount: extinguisherStand } = makeExtinguisher(hall, dark, handle);
  const plantModel = makePlant({
    pot: standard(0x817762), soil: standard(0x363326),
    leaf: standard(0x38573b, { side: THREE.DoubleSide, vertexColors: true, roughness: 0.57 }),
    newLeaf: standard(0x527450, { side: THREE.DoubleSide, vertexColors: true, roughness: 0.53 }),
    stem: standard(0x494f31),
  });
  const contact = new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#07100ab8'], [0.43, '#07100a72'], [1, '#07100a00']]),
    transparent: true, depthWrite: false,
  });
  const plantContact = floorMark(plantModel, contact, 0.87, 0.77, 0, 0.025);
  const plant = place(hall, plantModel, 1.277, 0, -2.695);
  for (const prop of [plant, extinguisher]) {
    prop.traverse(object => {
      if (object.isMesh && !object.material.transparent) object.castShadow = true;
    });
  }
  const extraPlants = place(hall, new THREE.Group(), 0, 0, 0);
  for (let index = 0; index < 8; index += 1) {
    const side = index % 2 ? 1 : -1;
    const copy = place(extraPlants, plantModel.clone(), side * 1.115, 0, -4.18 - 0.95 * index);
    copy.rotation.y = 1.3 * index;
  }
  extraPlants.visible = false;

  const reflectionMap = fixtureReflection();
  const sockets = standard(0x92988a, { metalness: 0.23, roughness: 0.51 });
  const fixtures = [-1.66, -5.22, -8.67, -12.04, -15.48].map((z, index) =>
    makeFixture(hall, trim, sockets, 0, z, 19 - index * 2.6, reflectionMap),
  );
  const fixtureShadow = makeFixtureShadow(fixtures[0]);
  const { clock, hands, clockPieces } = makeClock(hall, trim, fixtures[0]);
  const extraLightPower = 9.2;
  const extraFixtures = [-18.94, -22.48, -25.96].map(z =>
    makeFixture(extension.group, trim, sockets, 0, z, extraLightPower, reflectionMap),
  );
  makeOfficeDoor(extension.group, -1.693, -19.26, HALF_PI, 'A-04', materials);
  makeOfficeDoor(extension.group, 1.693, -20.19, -HALF_PI, 'B-04', materials);
  makeOfficeDoor(extension.group, -1.693, -23.88, HALF_PI, 'A-05', materials);
  makeOfficeDoor(extension.group, 1.693, -24.76, -HALF_PI, 'B-05', materials);
  const normalExitLightZ = exitAmbient.position.z;
  function stretchHall(distance) {
    const ratio = distance / HALL_EXTENSION;
    extension.setRatio(ratio);
    for (const { light } of extraFixtures) light.intensity = extraLightPower * Math.min(1, ratio);
    const shift = 0 - distance;
    endWall.position.z = exitFacade.position.z = shift;
    exitAmbient.position.z = normalExitLightZ + shift;
  }
  function extendHall(visible) {
    stretchHall(visible ? HALL_EXTENSION : 0);
  }
  const water = buildWaterSurface(hall, HALL_WIDTH, HALL_DEPTH, fixtures);
  const hanging = { drop: 0.64, tilt: -0.36 };
  hanging.wires = makeHangingWires(hall, fixtures[0].mount, hanging.drop, hanging.tilt);
  const walker = makeFigure(hall);
  const figureContact = floorMark(hall, new THREE.MeshBasicMaterial({
    map: radialTexture([[0, '#10201abd'], [0.39, '#10201a72'], [1, '#10201a00']]),
    transparent: true, depthWrite: false, opacity: 0.72,
  }), 0.69, 0.84, 0, 0);
  figureContact.position.y = 0.010;
  figureContact.visible = false;
  const floorAperture = buildFloorAperture(hall, floor, fixtures);
  return {
    floorScene, hall, clock, hands, clockPieces, extinguisher, plant, missingDoor, movingDoor, breathingDoor, ajarDoor, serviceRoom, showMaintenanceRoom,
    roof, roofCover, rightOpening, wallSplit, undergroundPlatform, floodedStair, poster, anglePoster: buildAnglePoster(posterFace),
    exitSign, abnormalExitSign, exitFacade, exit, endWall, distantLift, loopPassage, fixtures, fixtureShadow, extendHall, stretchHall,
    figure: walker.figure, figureContact, walker, passing: buildPassingFigure(hall, walker), extraPlants,
    water, hanging, shadow: makeWanderingShadow(hall), mist: buildCorridorMist(hall),
    cart: buildCleaningCart(hall), rain: buildUpwardRain(hall), vines: buildVines(hall, plant), papers: buildPaperDrift(hall),
    trackingLight: buildTrackingLight(hall),
    twistedHall: buildTwistedHall(floorScene, HALL_WIDTH, HALL_HEIGHT, HALL_DEPTH,
      { trim, door, wall: plasterMaterial, floor: floor.material, foreground: [clock, poster, plant, extinguisher, extinguisherStand] }),
    surveillance: buildSurveillance(hall, walker.figure),
    mirrorFloor: buildMirrorFloor(hall, HALL_WIDTH, HALL_DEPTH, exit),
    floor, floatingTiles: buildFloatingTiles(hall, HALL_WIDTH, HALL_DEPTH, floor.material),
    wallPhone: buildWallPhone(hall),
    glassPartition: buildGlassPartition(hall),
    umbrella: buildUmbrella(hall),
    windowLight: buildWindowLight(hall),
    floorAperture,
    floorGlints: buildFloorGlints(floor, hall, fixtures, floorAperture.cut),
    rollingShutter: buildRollingShutter(hall),
    slidingDrawers: buildSlidingDrawers(hall),
    glassLens: buildGlassLens(hall),
    wallMarble: buildWallMarble(hall, HALL_WIDTH, HALL_HEIGHT),
    crossingLift: buildCrossingLift(hall, -HALL_DEPTH, HALL_WIDTH, HALL_HEIGHT, door.map),
    corridorProjection: buildCorridorProjection(hall),
    splitTriangle: buildSplitTriangle(hall),
    peelingWall: buildPeelingWall(hall, HALL_WIDTH, HALL_HEIGHT, HALL_DEPTH, plasterMaterial),
    phantomPlant: buildPhantomPlant(plant, plantContact, nearRightWall, fixtureShadow),
    atticLadder: buildFoldingLadder(hall, HALL_WIDTH, HALL_DEPTH, hallCeiling, fixtureShadow),
    walkingBoots: buildWalkingBoots(hall),
    hallAtrium: buildHallAtrium(hall, HALL_WIDTH, HALL_DEPTH, door.map),
    ceilingConduits: buildCeilingConduits(hall),
    floorCord: buildFloorCord(hall),
    lightVoid: buildLightVoid(hall, fixtures[0].mount.position.z),
    paintedHall: buildPaintedHall(floorScene, hall, HALL_WIDTH, HALL_HEIGHT),
    height: HALL_HEIGHT,
  };
}
