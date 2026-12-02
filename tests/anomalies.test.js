import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Texture } from '../vendor/three/three.module.js';
import { createAnomalyController } from '../js/anomalies.js';
import { buildGlassPartition } from '../js/glass-partition.js';
import { buildBreathingDoor } from '../js/breathing-door.js';
import { box, standard } from '../js/geometry.js';
import { buildVentFasteners } from '../js/vent-fasteners.js';
import { buildThresholdGears } from '../js/threshold-gears.js';
import { createViewPlayback, VIEW_DELAY } from '../js/delayed-pane.js';
import { buildFloorCord } from '../js/floor-cord.js';
import { buildLightVoid } from '../js/light-void.js';
import { buildPaintedHall } from '../js/painted-hall.js';
import { LOOK_PRESETS, clueOpacity } from '../js/view.js';

function fixture() {
  const stage = {
    hall: new Group(),
    extended: false,
    extendHall(visible) { stage.extended = visible; },
    stretchHall(distance) { stage.endWall.position.z = stage.exitFacade.position.z = 0 - distance; },
    clock: new Group(),
    clockPieces: {
      spread: 0,
      setSpread(spread) { this.spread = spread; },
    },
    hands: [new Group(), new Group(), new Group()],
    extinguisher: new Group(),
    plant: new Group(),
    missingDoor: new Group(),
    movingDoor: new Group(),
    maintenanceOpen: false,
    showMaintenanceRoom(open) { stage.maintenanceOpen = open; },
    ajarDoor: new Group(),
    serviceRoom: new Group(),
    roof: new Group(),
    roofCover: new Group(),
    rightOpening: new Group(),
    wallSplit: {
      group: new Group(),
      gap: 0,
      setGap(gap) { this.gap = gap; },
    },
    undergroundPlatform: {
      group: new Group(),
      signal: 0,
      setSignal(amount) { this.signal = amount; },
    },
    floodedStair: {
      group: new Group(),
      time: 0,
      amount: 0,
      widen() {},
      setTime(time) { stage.floodedStair.time = time; },
      lookUp(amount) { stage.floodedStair.amount = amount; },
    },
    floorCord: buildFloorCord(new Group()),
    floorAperture: {
      enabled: false,
      setEnabled(enabled) { stage.floorAperture.enabled = enabled; },
    },
    lightVoid: buildLightVoid(new Group(), -1.66),
    poster: new Group(),
    anglePoster: {
      yaw: 0,
      aim({ yaw }) { stage.anglePoster.yaw = yaw; },
    },
    exitSign: { material: new MeshBasicMaterial({ map: new Texture() }) },
    abnormalExitSign: new Texture(),
    exitFacade: new Group(),
    endWall: new Group(),
    distantLift: new Group(),
    crossingLift: {
      bay: new Group(),
      time: 0,
      setTime(time) { this.time = time; },
    },
    figure: new Group(),
    walker: { arms: [new Group(), new Group()], legs: [new Group(), new Group()] },
    extraPlants: new Group(),
    clues: Object.fromEntries(['left', 'down'].map(direction => {
      const clue = new Mesh(undefined, new MeshBasicMaterial({ opacity: 0 }));
      clue.visible = false;
      return [direction, clue];
    })),
    glassFigure: {
      pose: [0, 0, 0],
      setPose(...pose) { this.pose = pose; },
    },
    observationPortal: {
      pane: new Group(),
      coverage: 0,
      setCoverage(amount) {
        this.coverage = amount;
        this.pane.visible = amount > 0;
      },
    },
    glassCondensation: {
      amount: 0,
      time: 0,
      setCoverage(amount) { this.amount = amount; },
      setTime(time) { this.time = time; },
    },
    delayedPane: {
      pane: new Group(),
      playback: createViewPlayback(),
      coverage: 0,
      setCoverage(amount) {
        this.coverage = amount;
        this.pane.visible = amount > 0;
      },
    },
    serviceHatch: {
      progress: 0,
      setOpen(progress) { this.progress = progress; },
    },
    escapeMap: {
      amount: 0,
      setReveal(amount) { this.amount = amount; },
    },
    frameGlove: {
      group: new Group(),
      time: 0,
      setTime(time) { this.time = time; },
    },
    ventEye: {
      pose: [0, 0, 0],
      setPose(...pose) { this.pose = pose; },
    },
    ventFasteners: buildVentFasteners(new Group()),
    climbingShadow: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.climbingShadow.time = time; },
    },
    water: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.water.time = time; },
    },
    shadow: new Group(),
    mist: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.mist.time = time; },
    },
    loopPassage: new Group(),
    cart: { frame: new Group(), wheels: Array.from({ length: 4 }, () => new Group()) },
    cabinFloor: new Group(),
    thresholdCover: new Group(),
    shaft: new Group(),
    cabinCeiling: new Group(),
    overheadStairs: new Group(),
    invertedCabin: {
      group: new Group(),
      yaw: 0,
      aim(yaw) { this.yaw = yaw; },
    },
    overlappingSign: new Group(),
    rain: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.rain.time = time; },
    },
    vines: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.vines.time = time; },
    },
    papers: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.papers.time = time; },
    },
    trackingLight: {
      group: new Group(),
      view: LOOK_PRESETS.front,
      aim(view) { stage.trackingLight.view = view; },
    },
    twistedHall: {
      group: new Group(),
      time: 0,
      curve: [0, 0],
      setTime(time) {
        stage.twistedHall.time = time;
        stage.twistedHall.curve = [0, 0];
      },
      bend(amount, direction) { stage.twistedHall.curve = [amount, direction]; },
    },
    surveillance: {
      group: new Group(),
      view: LOOK_PRESETS.front,
      setVisible(visible) { stage.surveillance.group.visible = visible; },
      aim(view) { stage.surveillance.view = view; },
    },
    mirrorFloor: {
      mesh: new Group(),
      coverage: 0,
      setCoverage(value) {
        this.coverage = value;
        this.mesh.visible = value > 0;
      },
    },
    floor: new Group(),
    hallAtrium: new Group(),
    ceilingConduits: {
      group: new Group(),
      yaw: 0,
      time: 0,
      aim(yaw) { this.yaw = yaw; },
      setTime(time) { this.time = time; },
    },
    floorGlints: {
      phantom: 0,
      setPhantom(amount) { this.phantom = amount; },
    },
    floatingTiles: {
      group: new Group(),
      view: LOOK_PRESETS.front,
      aim(view) { stage.floatingTiles.view = view; },
    },
    wallPhone: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.wallPhone.time = time; },
    },
    glassPartition: buildGlassPartition(new Group()),
    umbrella: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.umbrella.time = time; },
    },
    windowLight: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.windowLight.time = time; },
    },
    rollingShutter: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.rollingShutter.time = time; },
    },
    slidingDrawers: {
      group: new Group(),
      yaw: 0,
      aim({ yaw }) { stage.slidingDrawers.yaw = yaw; },
    },
    glassLens: {
      mesh: new Group(),
      coverage: 0,
      setCoverage(amount) {
        this.coverage = amount;
        this.mesh.visible = amount > 0;
      },
    },
    wallMarble: {
      group: new Group(),
      motion: [0, 1],
      setTime(...motion) { this.motion = motion; },
    },
    corridorProjection: {
      view: [0, 0],
      setView(...view) { this.view = view; },
    },
    splitTriangle: new Group(),
    peelingWall: {
      curl: 0,
      setCurl(amount) { this.curl = amount; },
    },
    walkingBoots: {
      group: new Group(),
      time: 0,
      setTime(time) { stage.walkingBoots.time = time; },
    },
    phantomPlant: {
      active: false,
      time: 0,
      setActive(enabled) { stage.phantomPlant.active = enabled; },
      setTime(time) { stage.phantomPlant.time = time; },
    },
    atticLadder: {
      group: new Group(),
      time: 0,
      setOpen(enabled) { stage.atticLadder.group.visible = enabled; },
      setTime(time) { stage.atticLadder.time = time; },
    },
    passing: {
      time: 0,
      apply() { stage.passing.time = 0; },
      reset() { stage.passing.time = 0; },
      setTime(time, previous, playCue) {
        stage.passing.time = time;
        if (previous < 0.62 && time >= 0.62) playCue?.('footstep', 1.48);
      },
    },
    hanging: { drop: 0.64, tilt: -0.36, wires: new Group() },
    height: 2.8,
    fixtureShadow: { shadow: { needsUpdate: false } },
    fixtures: Array.from({ length: 5 }, () => ({
      mount: new Group(),
      tube: new MeshStandardMaterial({ color: 0xe1e9d9, emissive: 0xd3e6ce, emissiveIntensity: 2.1 }),
      light: new PointLight(0xd3e6ce, 18),
      reflection: { material: new MeshBasicMaterial({ color: 0xb5cbac }), visible: true },
    })),
  };
  stage.paintedHall = buildPaintedHall(new Group(), stage.hall, 3.4, 2.8);
  stage.atticLadder.group.visible = false;
  stage.floodedStair.group.visible = false;
  stage.clock.position.set(-1.61, 2.2, -1.3);
  stage.thresholdGears = buildThresholdGears(new Group(), stage.thresholdCover, standard(0x45453b), standard(0x91907d));
  const doorMaterial = new MeshStandardMaterial();
  const doorPanel = box(stage.movingDoor, doorMaterial, 1.025, 2.134, 0.043, 0.512, 1.077, 0);
  const handle = box(stage.movingDoor, doorMaterial, 0.112, 0.027, 0.055, 0.817, 1.073, 0.057);
  stage.breathingDoor = buildBreathingDoor(doorPanel, [handle]);
  stage.extinguisher.position.set(-1.4, 0.1, -2);
  stage.extinguisher.rotation.y = 0.54;
  stage.plant.position.set(1.277, 0, -2.695);
  stage.poster.position.y = 1.737;
  stage.figure.position.z = -13.75;
  stage.figure.visible = false;
  stage.extraPlants.visible = false;
  stage.serviceRoom.visible = false;
  stage.roof.visible = false;
  stage.rightOpening.visible = false;
  stage.wallSplit.group.visible = false;
  stage.undergroundPlatform.group.visible = false;
  stage.distantLift.visible = false;
  stage.crossingLift.bay.visible = false;
  stage.water.group.visible = false;
  stage.shadow.visible = false;
  stage.mist.group.visible = false;
  stage.loopPassage.visible = false;
  stage.cart.frame.visible = false;
  stage.shaft.visible = false;
  stage.overheadStairs.visible = false;
  stage.invertedCabin.group.visible = false;
  stage.overlappingSign.visible = false;
  stage.rain.group.visible = false;
  stage.vines.group.visible = false;
  stage.papers.group.visible = false;
  stage.trackingLight.group.visible = false;
  stage.twistedHall.group.visible = false;
  stage.surveillance.group.visible = false;
  stage.mirrorFloor.mesh.visible = false;
  stage.hallAtrium.visible = false;
  stage.ceilingConduits.group.visible = false;
  stage.floatingTiles.group.visible = false;
  stage.wallPhone.group.visible = false;
  stage.observationPortal.pane.visible = false;
  stage.delayedPane.pane.visible = false;
  stage.climbingShadow.group.visible = false;
  stage.umbrella.group.visible = false;
  stage.windowLight.group.visible = false;
  stage.rollingShutter.group.visible = false;
  stage.slidingDrawers.group.visible = false;
  stage.glassLens.mesh.visible = false;
  stage.wallMarble.group.visible = false;
  stage.splitTriangle.visible = false;
  stage.walkingBoots.group.visible = false;
  stage.frameGlove.group.visible = false;
  stage.cart.frame.position.set(1.04, 0, -11.55);
  stage.hanging.wires.visible = false;
  return stage;
}

function snapshot(stage) {
  const thresholdParts = [];
  stage.thresholdGears.group.traverse(node => { if (node.isGroup) thresholdParts.push(node); });
  const nodes = [
    stage.hall, stage.clock, ...stage.hands, stage.extinguisher, stage.plant,
    stage.missingDoor, stage.movingDoor, ...stage.movingDoor.children, stage.ajarDoor, stage.serviceRoom, stage.roof, stage.roofCover,
    stage.rightOpening, stage.wallSplit.group, stage.undergroundPlatform.group, stage.floodedStair.group,
    stage.poster, stage.figure, ...stage.walker.arms, ...stage.walker.legs, stage.extraPlants,
    stage.exitFacade, stage.endWall, stage.distantLift, stage.crossingLift.bay,
    stage.water.group, stage.shadow, stage.mist.group, stage.loopPassage, stage.hanging.wires,
    stage.cart.frame, ...stage.cart.wheels, stage.cabinFloor, stage.shaft, stage.cabinCeiling, stage.overheadStairs, stage.invertedCabin.group,
    stage.rain.group, stage.overlappingSign,
    stage.vines.group, stage.papers.group, stage.trackingLight.group, stage.twistedHall.group, stage.surveillance.group,
    stage.mirrorFloor.mesh, stage.floor, stage.floatingTiles.group, stage.hallAtrium, stage.ceilingConduits.group,
    stage.floorCord.group, stage.lightVoid.group, stage.paintedHall.group, stage.atticLadder.group, stage.wallPhone.group,
    stage.glassPartition.group, ...stage.glassPartition.group.children, stage.umbrella.group, stage.windowLight.group,
    ...stage.ventFasteners.holder.children, stage.observationPortal.pane, stage.delayedPane.pane, stage.climbingShadow.group,
    stage.rollingShutter.group, stage.slidingDrawers.group, stage.glassLens.mesh,
    stage.thresholdCover, ...thresholdParts, stage.wallMarble.group, stage.splitTriangle, stage.walkingBoots.group, stage.frameGlove.group,
    ...stage.fixtures.map(fixture => fixture.mount),
  ];
  return {
    nodes: nodes.map(node => [node.position.toArray(), node.scale.toArray(), node.rotation.toArray(), node.visible]),
    sign: stage.exitSign.material.map,
    extended: stage.extended,
    maintenanceOpen: stage.maintenanceOpen,
    clockSpread: stage.clockPieces.spread,
    wallGap: stage.wallSplit.gap,
    platformSignal: stage.undergroundPlatform.signal,
    submergedStair: [stage.floodedStair.time, stage.floodedStair.amount],
    posterYaw: stage.anglePoster.yaw,
    waterTime: stage.water.time,
    mistTime: stage.mist.time,
    rainTime: stage.rain.time,
    vineTime: stage.vines.time,
    paperTime: stage.papers.time,
    trackingView: stage.trackingLight.view,
    twistTime: stage.twistedHall.time,
    curve: stage.twistedHall.curve,
    surveillanceView: stage.surveillance.view,
    mirrorCoverage: stage.mirrorFloor.coverage,
    phantomReflections: stage.floorGlints.phantom,
    tileView: stage.floatingTiles.view,
    phoneTime: stage.wallPhone.time,
    umbrellaTime: stage.umbrella.time,
    windowLightTime: stage.windowLight.time,
    shutterTime: stage.rollingShutter.time,
    drawerYaw: stage.slidingDrawers.yaw,
    lensCoverage: stage.glassLens.coverage,
    marbleMotion: stage.wallMarble.motion,
    projectedView: stage.corridorProjection.view,
    paperCurl: stage.peelingWall.curl,
    bootTime: stage.walkingBoots.time,
    ladderTime: stage.atticLadder.time,
    phantomPlant: [stage.phantomPlant.active, stage.phantomPlant.time],
    gloveTime: stage.frameGlove.time,
    conduits: [stage.ceilingConduits.yaw, stage.ceilingConduits.time],
    cordTip: stage.floorCord.tip.position.toArray(),
    floorAperture: stage.floorAperture.enabled,
    passingTime: stage.passing.time,
    crossingLiftTime: stage.crossingLift.time,
    glassFigure: stage.glassFigure.pose,
    observationCoverage: stage.observationPortal.coverage,
    condensation: [stage.glassCondensation.amount, stage.glassCondensation.time],
    delayedPane: [stage.delayedPane.coverage, stage.delayedPane.playback.capture()],
    climbingShadowTime: stage.climbingShadow.time,
    serviceHatch: stage.serviceHatch.progress,
    relief: stage.escapeMap.amount,
    invertedDoors: stage.invertedCabin.yaw,
    ventEye: stage.ventEye.pose,
    clues: Object.values(stage.clues).map(clue => [clue.visible, clue.material.opacity]),
    lamps: stage.fixtures.map(({ tube, light, reflection }) => [
      tube.color.getHex(), tube.emissive.getHex(), tube.emissiveIntensity,
      light.color.getHex(), light.intensity, reflection.material.color.getHex(), reflection.material.opacity,
      reflection.visible,
    ]),
  };
}

test('each anomaly can be compared to the baseline and restored at the same moment', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const normal = snapshot(stage);
  assert.equal(new Set(controller.anomalies.map(({ id }) => id)).size, 86);
  for (const anomaly of controller.anomalies) {
    assert.ok([1, 2, 3].includes(anomaly.difficulty), anomaly.name);
    controller.load(anomaly);
    let view = LOOK_PRESETS[anomaly.lookDirection ?? (anomaly.gaze ? 'left' : 'front')];
    if (['a81', 'a85'].includes(anomaly.id)) view = { ...view, zoomed: true };
    controller.face(view);
    if (anomaly.gaze && !anomaly.lookDirection) {
      controller.face(LOOK_PRESETS.right);
      view = LOOK_PRESETS.front;
      controller.face(view);
    }
    controller.advance(1.25);
    const animated = snapshot(stage);
    assert.notDeepEqual(animated, normal, anomaly.name);
    const preview = controller.capturePreview();
    controller.load(null);
    assert.deepEqual(snapshot(stage), normal, anomaly.name);
    controller.restorePreview(preview);
    controller.face(view);
    assert.deepEqual(snapshot(stage), animated, anomaly.name);
    controller.load(null);
    assert.deepEqual(snapshot(stage), normal, anomaly.name);
    assert.equal(controller.advance(3), false);
  }
});

test('the cord rests on the floor until the viewer follows it to the right', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  controller.load(controller.anomalies.find(({ id }) => id === 'a78'));
  controller.face(LOOK_PRESETS.right);
  assert.equal(stage.floorCord.group.visible, false);
  controller.face(LOOK_PRESETS.down);
  controller.advance(10);
  const flat = stage.floorCord.tip.position.clone();
  assert.ok(flat.x > 0.90 && flat.y < 0.06);
  assert.equal(controller.animating, false);
  controller.face(LOOK_PRESETS.left);
  assert.equal(controller.advance(1), false);
  controller.face(LOOK_PRESETS.right);
  controller.advance(0.8);
  const halfway = stage.floorCord.tip.position.clone();
  assert.ok(halfway.y > 0.2);
  const captured = controller.capturePreview();
  controller.load(null);
  controller.restorePreview(captured);
  assert.deepEqual(stage.floorCord.tip.position, halfway);
  controller.advance(3);
  assert.ok(stage.floorCord.tip.position.y > 0.7);
  assert.equal(controller.animating, false);
});

test('zoom moves the far exit continuously and zooming out reverses the movement', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  controller.load(controller.anomalies.find(({ id }) => id === 'a81'));
  controller.face(LOOK_PRESETS.right);
  assert.equal(controller.advance(5), false);
  controller.face({ ...LOOK_PRESETS.front, zoomed: true });
  controller.advance(0.6);
  const first = stage.endWall.position.z;
  assert.ok(first < -3 && first > -6);
  controller.face(LOOK_PRESETS.front);
  controller.advance(0.25);
  assert.ok(stage.endWall.position.z > first && stage.endWall.position.z < 0);
  controller.face({ ...LOOK_PRESETS.front, zoomed: true });
  controller.advance(10);
  assert.ok(stage.exitFacade.position.z < -16);
  assert.equal(controller.animating, false);
  controller.face(LOOK_PRESETS.front);
  controller.advance(10);
  assert.ok(stage.endWall.position.z === 0);
  assert.equal(controller.animating, false);
});

test('the reverse clock pauses between visible backward ticks and restores all three hands', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const reverseClock = controller.anomalies.find(({ id }) => id === 'a09');
  const original = stage.hands.map(hand => hand.rotation.z);
  controller.load(reverseClock);
  controller.advance(0.18);
  const firstTick = stage.hands[2].rotation.z;
  assert.ok(firstTick > original[2] + 0.6);
  controller.advance(0.16);
  assert.equal(stage.hands[2].rotation.z, firstTick);
  controller.advance(0.25);
  assert.ok(stage.hands[2].rotation.z > firstTick + 0.6);
  assert.ok(stage.hands[1].rotation.z > original[1]);
  controller.load(null);
  assert.deepEqual(stage.hands.map(hand => hand.rotation.z), original);
});

test('the recorded view only catches up after the delay and keeps pending turns across comparison', () => {
  const playback = createViewPlayback();
  const pose = { ...LOOK_PRESETS.right };
  playback.record(pose);
  pose.yaw = LOOK_PRESETS.left.yaw;
  playback.advance(0.25);
  playback.record(pose);
  playback.record(LOOK_PRESETS.up);
  assert.equal(playback.capture().samples.length, 2);
  assert.equal(playback.advance(VIEW_DELAY - 0.01), false);
  assert.deepEqual(playback.displayed, LOOK_PRESETS.front);
  assert.equal(playback.advance(VIEW_DELAY), true);
  assert.deepEqual(playback.displayed, LOOK_PRESETS.right);
  const compared = playback.capture();
  playback.reset();
  assert.equal(playback.pending, false);
  playback.restore(compared);
  assert.deepEqual(playback.displayed, LOOK_PRESETS.right);
  assert.equal(playback.advance(VIEW_DELAY + 0.24), false);
  assert.equal(playback.advance(VIEW_DELAY + 0.25), true);
  assert.deepEqual(playback.displayed, LOOK_PRESETS.up);
  assert.equal(playback.pending, false);
});

test('a returned glance moves the approaching figure once and resetting removes that progress', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const anomaly = controller.anomalies.find(({ id }) => id === 'a29');
  controller.load(anomaly);
  controller.face(LOOK_PRESETS.front);
  assert.equal(stage.figure.visible, false);
  controller.face(LOOK_PRESETS.left);
  controller.face(LOOK_PRESETS.right);
  assert.equal(stage.figure.visible, false);
  controller.face(LOOK_PRESETS.front);
  assert.equal(stage.figure.visible, true);
  assert.equal(stage.figure.position.z, -13.75);
  controller.face(LOOK_PRESETS.front);
  assert.equal(stage.figure.position.z, -13.75);
  controller.face(LOOK_PRESETS.up);
  controller.face(LOOK_PRESETS.front);
  assert.ok(stage.figure.position.z > -13.75);
  controller.load(null);
  controller.load(anomaly);
  controller.face(LOOK_PRESETS.front);
  assert.equal(stage.figure.visible, false);
  assert.equal(stage.figure.position.z, -13.75);
});

test('the floor shadow changes sides with opposite looks and clears on the next floor', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  controller.load(controller.anomalies.find(({ id }) => id === 'a30'));
  assert.equal(stage.shadow.visible, true);
  controller.face(LOOK_PRESETS.left);
  assert.ok(stage.shadow.position.x > 0);
  controller.face(LOOK_PRESETS.right);
  assert.ok(stage.shadow.position.x < 0);
  controller.load(null);
  assert.equal(stage.shadow.visible, false);
  assert.equal(stage.shadow.position.x, 0);
});

test('the cleaning cart rolls, comes to a stop, and returns to its starting pose', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const cart = controller.anomalies.find(({ id }) => id === 'a33');
  controller.load(cart);
  const { frame, wheels } = stage.cart;
  assert.equal(frame.visible, true);
  assert.equal(controller.animating, true);
  controller.advance(cart.duration / 2);
  assert.ok(frame.position.x < 1.04);
  assert.ok(frame.position.z > -11.55);
  assert.ok(wheels.every(wheel => wheel.rotation.x > 0));
  controller.advance(cart.duration);
  const end = frame.position.clone();
  assert.equal(controller.advance(1), false);
  assert.equal(controller.animating, false);
  assert.deepEqual(frame.position, end);
  controller.load(null);
  assert.equal(frame.visible, false);
  assert.deepEqual(frame.position.toArray(), [1.04, 0, -11.55]);
  assert.ok(wheels.every(wheel => wheel.rotation.x === 0));
});

test('directional clues only appear in their own direction and clear when the player looks away', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const lookout = controller.anomalies.filter(({ lookDirection, gaze }) => !gaze && stage.clues[lookDirection]);
  assert.equal(lookout.length, 2);
  for (const anomaly of lookout) {
    controller.load(anomaly);
    const clue = stage.clues[anomaly.lookDirection];
    for (const [direction, view] of Object.entries(LOOK_PRESETS)) {
      controller.face(view);
      assert.equal(clue.visible, direction === anomaly.lookDirection, anomaly.name);
    }
    controller.face(LOOK_PRESETS[anomaly.lookDirection]);
    controller.load(null);
    assert.equal(clue.visible, false);
    assert.equal(clue.material.opacity, 0);
  }
});

test('the glass figure reacts to changes in yaw and pitch and disappears outside the right view', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  controller.load(controller.anomalies.find(({ id }) => id === 'a24'));
  controller.face(LOOK_PRESETS.front);
  assert.equal(stage.glassFigure.pose[0], 0);
  controller.face(LOOK_PRESETS.right);
  assert.deepEqual(stage.glassFigure.pose, [1, -0.53, 0]);
  controller.face({ yaw: -0.55, pitch: 0.12 });
  assert.deepEqual(stage.glassFigure.pose, [1, -0.55, 0.12]);
  controller.face(LOOK_PRESETS.left);
  assert.equal(stage.glassFigure.pose[0], 0);
  controller.load(null);
  assert.deepEqual(stage.glassFigure.pose, [0, 0, 0]);
});

test('the shaft replaces the cabin floor only while looking down and returns the regular floor on reset', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  controller.load(controller.anomalies.find(({ id }) => id === 'a34'));
  controller.face(LOOK_PRESETS.front);
  assert.equal(stage.cabinFloor.visible, true);
  assert.equal(stage.shaft.visible, false);
  const slightTilt = { yaw: 0, pitch: -0.213 };
  controller.face(slightTilt);
  assert.equal(stage.shaft.visible, false);
  controller.face(LOOK_PRESETS.down);
  assert.equal(stage.cabinFloor.visible, false);
  assert.equal(stage.shaft.visible, true);
  controller.face(slightTilt);
  assert.equal(stage.shaft.visible, true);
  controller.face(LOOK_PRESETS.up);
  assert.equal(stage.cabinFloor.visible, true);
  controller.face(LOOK_PRESETS.down);
  controller.load(null);
  assert.equal(stage.cabinFloor.visible, true);
  assert.equal(stage.shaft.visible, false);
});

test('the stairs replace the cabin ceiling only while looking up and reset when the floor changes', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  controller.load(controller.anomalies.find(({ id }) => id === 'a45'));
  controller.face(LOOK_PRESETS.front);
  assert.equal(stage.cabinCeiling.visible, true);
  assert.equal(stage.overheadStairs.visible, false);
  controller.face(LOOK_PRESETS.up);
  assert.equal(stage.cabinCeiling.visible, false);
  assert.equal(stage.overheadStairs.visible, true);
  controller.face(LOOK_PRESETS.down);
  assert.equal(stage.cabinCeiling.visible, true);
  assert.equal(stage.overheadStairs.visible, false);
  controller.face(LOOK_PRESETS.up);
  controller.load(null);
  assert.equal(stage.cabinCeiling.visible, true);
  assert.equal(stage.overheadStairs.visible, false);
});

test('a partially turned view reveals a partial clue', () => {
  const opacity = clueOpacity({ yaw: 0.38, pitch: 0.12 }, 'left');
  assert.ok(opacity > 0 && opacity < 1);
  assert.equal(clueOpacity({ yaw: -0.38, pitch: 0.12 }, 'left'), 0);
});

test('the two exit signs only separate when looking sideways', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  controller.load(controller.anomalies.find(({ id }) => id === 'a36'));
  for (const [direction, view] of Object.entries(LOOK_PRESETS)) {
    controller.face(view);
    assert.equal(stage.overlappingSign.visible, direction === 'left' || direction === 'right');
  }
  controller.face(LOOK_PRESETS.left);
  controller.load(null);
  assert.equal(stage.overlappingSign.visible, false);
});

test('a passing step is delivered only during the frame that crosses its cue time', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const passing = controller.anomalies.find(({ id }) => id === 'a38');
  const cues = [];
  const playCue = (effect, x) => cues.push([effect, x]);
  controller.load(passing);
  controller.advance(0.5, playCue);
  assert.deepEqual(cues, []);
  controller.advance(0.2, playCue);
  controller.advance(0.2, playCue);
  assert.deepEqual(cues, [['footstep', 1.48]]);
  controller.load(passing);
  controller.advance(1);
  controller.advance(1, playCue);
  assert.deepEqual(cues, [['footstep', 1.48]]);
});

test('the service hatch only opens after an uninterrupted look, completes when the player turns away, and resets', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const hatch = controller.anomalies.find(({ id }) => id === 'a40');
  controller.load(hatch);
  controller.face(LOOK_PRESETS.front);
  assert.equal(controller.animating, false);
  assert.equal(controller.advance(5), false);

  controller.face(LOOK_PRESETS.left);
  assert.equal(controller.animating, true);
  assert.equal(controller.advance(0.60), false);
  controller.face(LOOK_PRESETS.front);
  controller.face(LOOK_PRESETS.left);
  assert.equal(controller.advance(0.60), false);
  assert.equal(stage.serviceHatch.progress, 0);
  assert.equal(controller.advance(0.17), true);
  assert.ok(stage.serviceHatch.progress > 0 && stage.serviceHatch.progress < 1);
  controller.face(LOOK_PRESETS.front);
  assert.equal(controller.advance(1), true);
  assert.equal(stage.serviceHatch.progress, 1);
  assert.equal(controller.animating, false);
  assert.equal(controller.advance(1), false);
  controller.load(null);
  assert.equal(stage.serviceHatch.progress, 0);
});

test('papers drift when looking sideways and freeze in place whenever the player faces front', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const papers = controller.anomalies.find(({ id }) => id === 'a41');
  controller.load(papers);
  assert.equal(stage.papers.group.visible, true);
  controller.face(LOOK_PRESETS.front);
  assert.equal(controller.animating, false);
  assert.equal(controller.advance(2), false);
  assert.equal(stage.papers.time, 0);
  controller.face(LOOK_PRESETS.left);
  assert.equal(controller.advance(0.5), true);
  assert.equal(stage.papers.time, 0.5);
  controller.face(LOOK_PRESETS.front);
  assert.equal(controller.advance(30), false);
  assert.equal(stage.papers.time, 0.5);
  controller.face(LOOK_PRESETS.right);
  assert.equal(controller.advance(papers.duration), true);
  assert.equal(stage.papers.time, papers.duration);
  assert.equal(controller.animating, false);
  controller.load(null);
  assert.equal(stage.papers.time, 0);
  assert.equal(stage.papers.group.visible, false);
});

test('the tracking light replaces the near fixture and receives the latest view', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  controller.load(controller.anomalies.find(({ id }) => id === 'a42'));
  assert.equal(stage.fixtures[0].mount.visible, false);
  assert.equal(stage.fixtures[0].light.intensity, 0);
  assert.equal(stage.trackingLight.group.visible, true);
  controller.face(LOOK_PRESETS.left);
  assert.equal(stage.trackingLight.view, LOOK_PRESETS.left);
  controller.face(LOOK_PRESETS.right);
  assert.equal(stage.trackingLight.view, LOOK_PRESETS.right);
  controller.load(null);
  assert.equal(stage.trackingLight.group.visible, false);
  assert.equal(stage.fixtures[0].mount.visible, true);
  assert.equal(stage.fixtures[0].light.intensity, 18);
});

test('a horizontal sweep activates the wall opening once and leaves it visible from the front', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const split = controller.anomalies.find(({ id }) => id === 'a50');
  controller.load(split);
  controller.face(LOOK_PRESETS.left);
  controller.face(LOOK_PRESETS.front);
  controller.face(LOOK_PRESETS.left);
  assert.equal(controller.advance(5), false);
  assert.equal(stage.roofCover.visible, true);
  const withOneGlance = controller.capturePreview();
  controller.load(null);
  controller.restorePreview(withOneGlance);
  controller.face(LOOK_PRESETS.right);
  controller.face(LOOK_PRESETS.front);
  assert.equal(controller.advance(0.8), true);
  assert.equal(stage.roofCover.visible, false);
  assert.equal(stage.rightOpening.visible, true);
  assert.ok(stage.wallSplit.gap > 0 && stage.wallSplit.gap < 1);
  controller.advance(split.duration);
  assert.equal(stage.wallSplit.gap, 1);
  assert.equal(controller.animating, false);
  assert.equal(stage.roof.visible, false);
  controller.load(null);
  assert.equal(stage.wallSplit.group.visible, false);
  assert.equal(stage.rightOpening.visible, false);
  assert.equal(stage.roofCover.visible, true);
});

test('looking up assembles the glass shards in one plane and looking down scatters them into the corridor', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const glass = controller.anomalies.find(({ id }) => id === 'a51');
  const shards = stage.glassPartition.group.children.filter(child => child.isGroup);
  controller.load(glass);
  assert.equal(stage.glassPartition.group.visible, true);
  assert.equal(shards.length, 32);
  controller.face(LOOK_PRESETS.up);
  assert.ok(shards.every(shard => shard.position.z === 0 && shard.rotation.x === 0));
  controller.face(LOOK_PRESETS.down);
  assert.ok(shards.some(shard => shard.position.z > 0.8));
  assert.ok(shards.some(shard => shard.position.z < -0.8));
  controller.face(LOOK_PRESETS.up);
  assert.ok(shards.every(shard => shard.position.z === 0 && shard.rotation.x === 0));
  controller.load(null);
  assert.equal(stage.glassPartition.group.visible, false);
});

test('the door deforms only after a leftward glance, leaving its frame anchored and its handle attached', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const press = controller.anomalies.find(({ id }) => id === 'a52');
  const [flat, handle, bent] = stage.movingDoor.children;
  const rest = handle.position.clone();
  const positions = bent.geometry.getAttribute('position');
  const cues = [];
  const recordCue = (...cue) => cues.push(cue);
  controller.load(press);
  controller.face(LOOK_PRESETS.front);
  assert.equal(controller.advance(3, recordCue), false);
  assert.equal(flat.visible, true);
  assert.deepEqual(cues, []);
  controller.face(LOOK_PRESETS.left);
  controller.advance(0.8, recordCue);
  assert.equal(bent.visible, true);
  assert.equal(flat.visible, false);
  assert.ok(positions.array.some((value, index) => index % 3 === 2 && value > 0.27));
  assert.ok(positions.getZ(0) < 0.022);
  assert.ok(handle.position.z > rest.z + 0.017);
  controller.advance(0.1, recordCue);
  assert.deepEqual(cues, [['doorStrain', -1.5]]);
  controller.face(LOOK_PRESETS.front);
  controller.advance(press.duration);
  assert.equal(controller.animating, false);
  assert.ok(positions.array.some((value, index) => index % 3 === 2 && value > 0.12));
  controller.load(null);
  assert.equal(flat.visible, true);
  assert.equal(bent.visible, false);
  assert.ok(handle.position.equals(rest));
});

test('looking up unscrews two fasteners from the vent while their neighbors stay fixed', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const fasteners = controller.anomalies.find(({ id }) => id === 'a56');
  const screws = stage.ventFasteners.holder.children.filter(child => child.isGroup);
  const depth = screws.map(screw => screw.position.z);
  controller.load(fasteners);
  controller.face(LOOK_PRESETS.down);
  assert.equal(controller.advance(4), false);
  assert.deepEqual(screws.map(screw => screw.position.z), depth);
  controller.face(LOOK_PRESETS.up);
  controller.advance(1.2);
  assert.ok(screws[0].position.z > depth[0]);
  assert.ok(Math.abs(screws[0].rotation.z) > 2 * Math.PI);
  controller.advance(5);
  assert.ok(screws[0].position.z - depth[0] > 0.4 && screws[3].position.z - depth[3] > 0.4);
  assert.equal(screws[1].position.z, depth[1]);
  assert.equal(screws[2].position.z, depth[2]);
  controller.load(null);
  assert.deepEqual(screws.map(screw => screw.position.z), depth);
});

test('the exposed mechanism retracts before the doors close and pauses outside the downward view', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const gears = controller.anomalies.find(({ id }) => id === 'a63');
  const mechanism = stage.thresholdGears;
  const cues = [];
  controller.load(gears);
  controller.face(LOOK_PRESETS.down);
  assert.equal(mechanism.group.visible, true);
  assert.ok(stage.thresholdCover.rotation.x < -1.5);
  controller.advance(0.8, (...cue) => cues.push(cue));
  assert.deepEqual(cues, [['gearClack', 0]]);
  mechanism.setDoor(0.79);
  assert.ok(stage.thresholdCover.rotation.x > -1.1 && stage.thresholdCover.rotation.x < -0.6);
  mechanism.setDoor(0.60);
  assert.equal(mechanism.group.visible, false);
  assert.ok(Math.abs(stage.thresholdCover.rotation.x) < 1e-12);
  mechanism.setDoor(1);
  controller.face(LOOK_PRESETS.front);
  assert.equal(controller.advance(3), false);
  assert.equal(mechanism.group.visible, false);
  assert.equal(controller.capturePreview().time, 0.8);
});

test('replacing a dynamic anomaly resets its progress before the new one starts', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const moving = controller.anomalies.find(({ id }) => id === 'a12');
  const stationary = controller.anomalies.find(({ id }) => id === 'a07');
  controller.load(moving);
  controller.advance(1.25);
  assert.ok(stage.figure.position.z > -13.75);
  assert.notEqual(stage.walker.legs[0].rotation.x, 0);
  controller.load(stationary);
  assert.equal(stage.figure.visible, true);
  assert.equal(stage.figure.position.z, -13.75);
  assert.ok(stage.walker.legs.every(leg => leg.rotation.x === 0));
  assert.equal(controller.advance(3), false);
  controller.load(moving);
  controller.advance(0.1);
  assert.equal(stage.figure.position.z, -13.75 + 0.1 * 1.62);
});

test('the lights fade from far to near, then restore before a different lighting anomaly', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const sequence = controller.anomalies.find(({ id }) => id === 'a17');
  const red = controller.anomalies.find(({ id }) => id === 'a06');
  controller.load(sequence);
  controller.advance(0.55);
  assert.equal(stage.fixtures.at(-1).light.intensity, 0);
  assert.equal(stage.fixtures[0].light.intensity, 18);
  assert.equal(controller.advance(10), true);
  assert.equal(controller.advance(1), false);
  assert.ok(stage.fixtures.every(({ light }) => light.intensity === 0));
  controller.load(red);
  assert.ok(stage.fixtures.every(({ light }) => light.intensity === 18 && light.color.getHex() === 0xff3827));
});
