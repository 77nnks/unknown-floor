import { clueOpacity } from './view.js';
import { WHEEL_RADIUS } from './cart.js';
import { GROWTH_SECONDS } from './vines.js';
import { CROSSING_END, setFigureStride } from './passing-figure.js';
import { PAPER_DRIFT_SECONDS } from './papers.js';
import { TWIST_SECONDS } from './twisted-hall.js';
import { PHONE_SECONDS } from './wall-phone.js';
import { WALL_OPEN_SECONDS } from './split-wall.js';
import { DOOR_PRESS_SECONDS } from './breathing-door.js';
import { UMBRELLA_SECONDS } from './umbrella.js';
import { WINDOW_LIGHT_SECONDS } from './window-light.js';
import { FASTENER_SECONDS } from './vent-fasteners.js';
import { SHADOW_CLIMB_SECONDS } from './climbing-shadow.js';
import { SHUTTER_SECONDS } from './rolling-shutter.js';
import { GEAR_SECONDS } from './threshold-gears.js';
import { MARBLE_SECONDS } from './wall-marble.js';
import { CROSSING_LIFT_SECONDS } from './crossing-lift.js';
import { CONDENSATION_SECONDS } from './glass-condensation.js';
import { BOOTS_SECONDS } from './walking-boots.js';
import { GLOVE_SECONDS } from './frame-glove.js';
import { CONDUIT_SECONDS } from './ceiling-conduits.js';
import { CORD_FLOOR_SECONDS, CORD_SECONDS } from './floor-cord.js';
import { LIGHT_VOID_SECONDS } from './light-void.js';
import { PHANTOM_PLANT_SECONDS } from './phantom-plant.js';
import { LADDER_SECONDS } from './folding-ladder.js';
import { FLOODED_SECONDS } from './flooded-stair.js';

const EXIT_RETREAT = 16.4;
const EXIT_RETREAT_SECONDS = 1.75;

function ease(time, duration) {
  const t = Math.max(0, Math.min(1, time / duration));
  return t * t * (3 - 2 * t);
}

function revealBehindPanel(view, direction, panel, space) {
  const threshold = space.visible ? 0.16 : 0.43;
  const exposed = clueOpacity(view, direction) > threshold;
  panel.visible = !exposed;
  space.visible = exposed;
}
export function createAnomalyController(stage) {
  const {
    hall, clock, hands, clockPieces, extinguisher, plant, missingDoor, movingDoor, ajarDoor, serviceRoom, showMaintenanceRoom, roof, roofCover, poster,
    rightOpening, wallSplit, undergroundPlatform, floodedStair, anglePoster,
    exitSign, abnormalExitSign, exitFacade, endWall, distantLift, crossingLift, fixtures, extendHall, stretchHall, figure, walker, extraPlants, height,
    clues, glassFigure, observationPortal, glassCondensation, delayedPane, serviceHatch, escapeMap,
    frameGlove, ventEye, ventFasteners, climbingShadow,
    water, hanging, shadow, mist, loopPassage, cart, cabinFloor, shaft, rain,
    overlappingSign, vines, passing, papers, trackingLight, twistedHall, surveillance, cabinCeiling, overheadStairs, invertedCabin,
    mirrorFloor, floor, floorGlints, floatingTiles, floorAperture, hallAtrium, ceilingConduits, floorCord, lightVoid, paintedHall,
    atticLadder, wallPhone, glassPartition, breathingDoor, umbrella,
    windowLight, rollingShutter, slidingDrawers, glassLens, thresholdGears, wallMarble, corridorProjection, splitTriangle, peelingWall, walkingBoots, phantomPlant,
  } = stage;
  const clockPosition = clock.position.clone();
  const clockScale = clock.scale.clone();
  const handAngles = hands.map(hand => hand.rotation.z);
  const extinguisherPosition = extinguisher.position.clone();
  const extinguisherRotation = extinguisher.rotation.clone();
  const plantPosition = plant.position.clone();
  const posterPosition = poster.position.clone();
  const posterScale = poster.scale.clone();
  const figurePosition = figure.position.clone();
  const figureRotation = figure.rotation.clone();
  const hallScale = hall.scale.clone();
  const hallY = hall.position.y;
  const doorAngle = ajarDoor.rotation.y;
  const movingDoorAngle = movingDoor.rotation.y;
  const normalExitSign = exitSign.material.map;
  const lampStates = fixtures.map(({ tube, light, reflection }) => ({
    tubeColor: tube.color.clone(),
    emissive: tube.emissive.clone(),
    emission: tube.emissiveIntensity,
    lightColor: light.color.clone(),
    intensity: light.intensity,
    reflectionColor: reflection.material.color.clone(),
    reflectionOpacity: reflection.material.opacity,
  }));
  const unlitTube = lampStates[0].tubeColor.clone().setHex(0x35463d);
  const approachSpeed = 1.62;
  const approachEnd = -4.3;
  const approachSeconds = (approachEnd - figurePosition.z) / approachSpeed;
  const doorSeconds = 3.1;
  const lampDelay = 0.56;
  const lampFade = 0.55;
  const squeezeSeconds = 3.9;
  const nearestFixture = fixtures[0].mount;
  const lampHeight = nearestFixture.position.y;
  const lampTilt = nearestFixture.rotation.z;
  const shadowX = shadow.position.x;
  const shadowRotation = shadow.rotation.z;
  const cartStart = cart.frame.position.clone();
  const cartAngle = cart.frame.rotation.y;
  const cartTravel = { x: -1.91, z: 6.96 };
  const cartDistance = Math.hypot(cartTravel.x, cartTravel.z);
  const cartSeconds = 5.4;
  const serviceHold = 0.74;
  const serviceOpen = 0.83;
  let lookedAway = false;
  let glanceCount = 0;
  let watchingHatch = false;
  let hatchTime = 0;
  let papersDrifting = false;
  let lastWallLook = 0;
  let wallOpening = false;
  let doorPressing = false;
  let unscrewing = false;
  let shadowClimbing = false;
  let thresholdOpen = 0;
  let marbleSide = 0;
  let fogCoverage = 0;
  let bootsStarted = false;
  let gloveStarted = false;
  let cordTime = 0;
  let cordLifting = false;
  let exitShift = 0;
  let exitZoomed = false;
  const closestGlance = Math.ceil((-4.8 - figurePosition.z) / 2.9) + 1;

  function showRightOpening(section, visible) {
    roofCover.visible = !visible;
    rightOpening.visible = visible;
    section.visible = visible;
  }

  function dimFixture(index, amount) {
    const { tube, light, reflection } = fixtures[index];
    const baseline = lampStates[index];
    tube.color.copy(baseline.tubeColor).lerp(unlitTube, amount);
    tube.emissiveIntensity = baseline.emission * (1 - amount);
    light.intensity = baseline.intensity * (1 - amount);
    reflection.material.opacity = baseline.reflectionOpacity * (1 - amount);
    reflection.visible = amount < 1;
  }

  function resetFixtures() {
    for (const [index, { tube, light, reflection }] of fixtures.entries()) {
      const baseline = lampStates[index];
      dimFixture(index, 0);
      tube.emissive.copy(baseline.emissive);
      light.color.copy(baseline.lightColor);
      reflection.material.color.copy(baseline.reflectionColor);
    }
  }

  function resetFigure() {
    figure.visible = false;
    figure.position.copy(figurePosition);
    figure.rotation.copy(figureRotation);
    setFigureStride(walker, 0);
  }

  function poseGlancingFigure() {
    if (glanceCount === 0) return;
    const step = glanceCount - 1;
    figure.visible = true;
    figure.position.z = Math.min(-4.8, figurePosition.z + step * 2.9);
    const stride = step % 2 ? -0.54 : 0.64;
    figure.rotation.z = figureRotation.z + stride * 0.046;
    setFigureStride(walker, stride);
  }

  const anomalies = [
    {
      id: 'a01', name: '巨大な時計', description: '壁時計の直径が大きくなる。', category: 'subtle', difficulty: 1,
      apply() {
        clock.scale.setScalar(1.88);
        clock.position.x += 0.089;
        clock.position.y -= 0.105;
      },
      reset() {
        clock.scale.copy(clockScale);
        clock.position.copy(clockPosition);
      },
    },
    {
      id: 'a02', name: '消えた消火器', description: '赤い消火器がなくなる。', category: 'subtle', difficulty: 3,
      apply() { extinguisher.visible = false; },
      reset() { extinguisher.visible = true; },
    },
    {
      id: 'a03', name: '移動した観葉植物', description: '観葉植物が廊下の中央に置かれる。', category: 'subtle', difficulty: 1,
      apply() { plant.position.set(-0.05, 0, -3.31); },
      reset() { plant.position.copy(plantPosition); },
    },
    {
      id: 'a04', name: '消えたドア', description: '左手前の事務室の扉がなくなる。', category: 'subtle', difficulty: 2,
      apply() { missingDoor.visible = false; },
      reset() { missingDoor.visible = true; },
    },
    {
      id: 'a05', name: '消えた蛍光灯', description: '手前から2基目の蛍光灯が消灯する。', category: 'subtle', difficulty: 3,
      apply() { dimFixture(1, 1); },
      reset: resetFixtures,
    },
    {
      id: 'a06', name: '赤い廊下', description: '廊下の照明がすべて赤色に変わる。', category: 'paranormal', difficulty: 1,
      apply() {
        for (const { tube, light, reflection } of fixtures) {
          tube.color.setHex(0xff5640);
          tube.emissive.setHex(0xff392b);
          light.color.setHex(0xff3827);
          reflection.material.color.setHex(0xea5328);
        }
      },
      reset: resetFixtures,
    },
    {
      id: 'a07', name: '廊下の人影', description: '廊下の奥に人影が立つ。', category: 'paranormal', difficulty: 2,
      apply() { figure.visible = true; },
      reset() { figure.visible = false; },
    },
    {
      id: 'a08', name: '巨大なポスター', description: '右の案内ポスターが壁一面に広がる。', category: 'subtle', difficulty: 1,
      apply() {
        poster.scale.setScalar(2.14);
        poster.position.y = 1.45;
      },
      reset() {
        poster.scale.copy(posterScale);
        poster.position.copy(posterPosition);
      },
    },
    {
      id: 'a09', name: '逆回転する時計', description: '時計の針が反時計回りに進む。', category: 'subtle', difficulty: 3,
      reset() { hands.forEach((hand, index) => { hand.rotation.z = handAngles[index]; }); },
      update(time) {
        const ticks = time / 0.43;
        const step = Math.floor(ticks);
        hands[0].rotation.z = handAngles[0] + 0.13 * time;
        hands[1].rotation.z = handAngles[1] + 0.46 * time;
        hands[2].rotation.z = handAngles[2] + 0.82 * (step + ease(ticks - step, 0.24));
      },
    },
    {
      id: 'a10', name: '開いているドア', description: '右手前の事務室の扉が少し開く。', category: 'subtle', difficulty: 3,
      apply() {
        ajarDoor.rotation.y = doorAngle - 0.43;
        serviceRoom.visible = true;
      },
      reset() {
        ajarDoor.rotation.y = doorAngle;
        serviceRoom.visible = false;
      },
    },
    {
      id: 'a11', name: '天井の消火器', description: '消火器が天井から逆さまに下がる。', category: 'paranormal', difficulty: 2,
      apply() {
        extinguisher.position.set(-0.91, 2.765, -2.97);
        extinguisher.rotation.z = Math.PI;
      },
      reset() {
        extinguisher.position.copy(extinguisherPosition);
        extinguisher.rotation.copy(extinguisherRotation);
      },
    },
    {
      id: 'a12', name: '近づく人影', description: '廊下の奥の人影が、手足を振りながらゆっくり歩いて近づく。', category: 'paranormal', difficulty: 2,
      duration: approachSeconds,
      apply() { figure.visible = true; },
      reset: resetFigure,
      update(time) {
        const strength = ease(time, 0.37) * ease(approachSeconds - time, 0.60);
        const stride = Math.sin(Math.PI * time / 0.42) * strength;
        figure.position.z = Math.min(approachEnd, figurePosition.z + time * approachSpeed);
        figure.position.y = figurePosition.y - 0.74 * (1 - Math.cos(stride * 0.35));
        figure.rotation.z = figureRotation.z + stride * 0.036;
        setFigureStride(walker, stride);
      },
    },
    {
      id: 'a13', name: '長すぎる廊下', description: '手前は普段と同じなのに、奥に事務室と蛍光灯が増え、非常口が遠くに見える。', category: 'spatial', difficulty: 2,
      apply() { extendHall(true); },
      reset() { extendHall(false); },
    },
    {
      id: 'a14', name: '異常な案内表示', description: '突き当たりの非常口が赤い「戻るな」の表示に変わる。', category: 'subtle', difficulty: 3,
      apply() { exitSign.material.map = abnormalExitSign; },
      reset() { exitSign.material.map = normalExitSign; },
    },
    {
      id: 'a15', name: '増殖する植物', description: '廊下に多数の観葉植物が並ぶ。', category: 'spatial', difficulty: 1,
      apply() { extraPlants.visible = true; },
      reset() { extraPlants.visible = false; },
    },
    {
      id: 'a16', name: 'ひとりでに開くドア', description: '左手前の扉が、誰もいないのにゆっくり開く。隙間から照明のついた配電室が見える。',
      category: 'subtle', difficulty: 3, duration: doorSeconds,
      apply() { showMaintenanceRoom(true); },
      reset() {
        showMaintenanceRoom(false);
        movingDoor.rotation.y = movingDoorAngle;
      },
      update(time) { movingDoor.rotation.y = movingDoorAngle + 1.37 * ease(time, doorSeconds); },
    },
    {
      id: 'a17', name: '消えていく蛍光灯', description: '突き当たりから手前に向かって、蛍光灯が一基ずつ暗くなる。',
      category: 'paranormal', difficulty: 3, hardOnly: true, duration: (fixtures.length - 1) * lampDelay + lampFade,
      reset: resetFixtures,
      update(time) {
        for (let index = 0; index < fixtures.length; index += 1) {
          const delay = (fixtures.length - 1 - index) * lampDelay;
          dimFixture(index, ease(time - delay, lampFade));
        }
      },
    },
    {
      id: 'a18', name: '鏡写しの廊下', description: '時計もポスターも、廊下の左右がすべて逆になっている。',
      category: 'spatial', difficulty: 1,
      apply() { hall.scale.x = -hallScale.x; },
      reset() { hall.scale.x = hallScale.x; },
    },
    {
      id: 'a19', name: '天井の人影', description: '少し奥の天井に、逆さの人影が張り付いている。',
      category: 'paranormal', difficulty: 2,
      apply() {
        figure.position.set(-0.32, height - 0.022, -7.28);
        figure.rotation.z = Math.PI;
        figure.visible = true;
      },
      reset: resetFigure,
    },
    {
      id: 'a20', name: '突き当たりのエレベーター', description: '非常口の場所に、赤い階数表示のエレベーターがある。',
      category: 'spatial', difficulty: 2,
      apply() {
        exitFacade.visible = false;
        distantLift.visible = true;
      },
      reset() {
        exitFacade.visible = true;
        distantLift.visible = false;
      },
    },
    {
      id: 'a21', name: '迫る壁', description: '廊下の両側の壁が内側に寄り、通路の幅がゆっくり狭くなる。',
      category: 'spatial', difficulty: 3, hardOnly: true, duration: squeezeSeconds,
      reset() { hall.scale.x = hallScale.x; },
      update(time) { hall.scale.x = hallScale.x * (1 - 0.29 * ease(time, squeezeSeconds)); },
    },
    {
      id: 'a22', name: '上下逆さの廊下', description: '廊下の床と天井が逆転し、蛍光灯が足元に並ぶ。',
      category: 'spatial', difficulty: 1,
      apply() {
        hall.scale.y = -hallScale.y;
        hall.position.y = hallY + height * hallScale.y;
      },
      reset() {
        hall.scale.y = hallScale.y;
        hall.position.y = hallY;
      },
    },
    {
      id: 'a23', name: '湿った手形', description: '左を向くと、エレベーターの点検口に濡れた手形が浮かぶ。',
      category: 'subtle', difficulty: 2, lookDirection: 'left',
    },
    {
      id: 'a24', name: '映り込む同乗者', description: '右のガラスに人の姿が映り込み、視点をずらすと顔の向きが変わる。',
      category: 'paranormal', difficulty: 3, hardOnly: true, lookDirection: 'right',
      reset() { glassFigure.setPose(0, 0, 0); },
      gaze(view) { glassFigure.setPose(clueOpacity(view, 'right'), view.yaw, view.pitch); },
    },
    {
      id: 'a25', name: '通気口の目', description: '天井の通気口に立体の目が現れ、見上げたまま左右に視点を動かすと瞳が追ってくる。',
      category: 'paranormal', difficulty: 3, hardOnly: true, lookDirection: 'up',
      reset() { ventEye.setPose(0, 0, 0); },
      gaze(view) { ventEye.setPose(clueOpacity(view, 'up'), view.yaw, view.pitch); },
    },
    {
      id: 'a26', name: '床に残る足跡', description: '足元を見下ろすと、エレベーターの中に白い靴跡が現れる。',
      category: 'subtle', difficulty: 2, lookDirection: 'down',
    },
    {
      id: 'a27', name: '水没した廊下', description: '廊下の床が浅い水に覆われ、蛍光灯の反射が波に合わせて揺れる。',
      category: 'spatial', difficulty: 1,
      apply() { water.group.visible = true; },
      reset() {
        water.group.visible = false;
        water.setTime(0);
      },
      update: water.setTime,
    },
    {
      id: 'a28', name: '外れた蛍光灯', description: '一番手前の蛍光灯が天井から外れ、傾いたままケーブルにぶら下がっている。',
      category: 'subtle', difficulty: 1,
      apply() {
        nearestFixture.position.y = lampHeight - hanging.drop;
        nearestFixture.rotation.z = hanging.tilt;
        hanging.wires.visible = true;
      },
      reset() {
        nearestFixture.position.y = lampHeight;
        nearestFixture.rotation.z = lampTilt;
        hanging.wires.visible = false;
      },
    },
    {
      id: 'a29', name: '目をそらすたびに近づく人影', description: '廊下から目をそらして正面に戻すたび、人影が少し近くに現れる。',
      category: 'paranormal', difficulty: 3, hardOnly: true,
      reset() {
        lookedAway = false;
        glanceCount = 0;
        resetFigure();
      },
      snapshot() { return { lookedAway, glanceCount }; },
      restore(state) {
        ({ lookedAway, glanceCount } = state);
        poseGlancingFigure();
      },
      gaze({ yaw, pitch }) {
        if (Math.abs(yaw) >= 0.35 || Math.abs(pitch) >= 0.24) lookedAway = true;
        if (!lookedAway || Math.abs(yaw) > 0.13 || Math.abs(pitch) > 0.13) return;
        lookedAway = false;
        glanceCount = Math.min(glanceCount + 1, closestGlance);
        poseGlancingFigure();
      },
    },
    {
      id: 'a30', name: '視線から逃げる影', description: '人はいないのに影だけが床に落ち、左右の視点移動と逆向きに滑る。',
      category: 'paranormal', difficulty: 2,
      apply() { shadow.visible = true; },
      reset() {
        shadow.visible = false;
        shadow.position.x = shadowX;
        shadow.rotation.z = shadowRotation;
      },
      gaze({ yaw }) {
        shadow.position.x = shadowX + yaw * 1.55;
        shadow.rotation.z = shadowRotation - yaw * 0.19;
      },
    },
    {
      id: 'a31', name: '廊下を漂う霧', description: '床を覆う低い霧が、家具の足元を包みながら廊下の奥から手前へ流れる。',
      category: 'spatial', difficulty: 1,
      apply() { mist.group.visible = true; },
      reset() {
        mist.group.visible = false;
        mist.setTime(0);
      },
      update: mist.setTime,
    },
    {
      id: 'a32', name: '出口の奥にも続く廊下', description: '非常口が消え、その先に同じ枠を何度もくぐる通路が続いている。',
      category: 'spatial', difficulty: 2,
      apply() {
        exitFacade.visible = false;
        loopPassage.visible = true;
      },
      reset() {
        exitFacade.visible = true;
        loopPassage.visible = false;
      },
    },
    {
      id: 'a33', name: '勝手に動く清掃台車', description: '誰も押していない台車が、廊下を斜めに横切りながら近づいてくる。',
      category: 'paranormal', difficulty: 2, duration: cartSeconds,
      apply() {
        cart.frame.rotation.y = Math.atan2(cartTravel.x, cartTravel.z);
        cart.frame.visible = true;
      },
      reset() {
        cart.frame.visible = false;
        cart.frame.position.copy(cartStart);
        cart.frame.rotation.y = cartAngle;
        for (const wheel of cart.wheels) wheel.rotation.x = 0;
      },
      update(time) {
        const progress = ease(time, cartSeconds);
        cart.frame.position.x = cartStart.x + cartTravel.x * progress;
        cart.frame.position.z = cartStart.z + cartTravel.z * progress;
        const roll = progress * cartDistance / WHEEL_RADIUS;
        for (const wheel of cart.wheels) wheel.rotation.x = roll;
      },
    },
    {
      id: 'a34', name: '足元の昇降路', description: '足元を見下ろすと床が透け、ケーブルと灯りが下の階へ続いている。',
      category: 'spatial', difficulty: 3, hardOnly: true, lookDirection: 'down',
      reset() {
        cabinFloor.visible = true;
        shaft.visible = false;
      },
      snapshot() { return shaft.visible; },
      restore(visible) {
        cabinFloor.visible = !visible;
        shaft.visible = visible;
      },
      gaze(view) {
        revealBehindPanel(view, 'down', cabinFloor, shaft);
      },
    },
    {
      id: 'a35', name: '床から昇る雨', description: '小さな水滴が、廊下の水たまりから天井へ向かって昇っていく。',
      category: 'paranormal', difficulty: 2,
      apply() { rain.group.visible = true; },
      reset() {
        rain.group.visible = false;
        rain.setTime(0);
      },
      update: rain.setTime,
    },
    {
      id: 'a36', name: '重なった非常口の標識', description: '正面では一枚に見える非常口の標識が、左右に視点を振ると手前と奥の二枚に分かれる。',
      category: 'spatial', difficulty: 3, lookDirection: 'left',
      reset() { overlappingSign.visible = false; },
      gaze({ yaw }) { overlappingSign.visible = Math.abs(yaw) > 0.07; },
    },
    {
      id: 'a37', name: '床を這うつる', description: '観葉植物から伸びたつるが、葉を広げながら廊下を横切ってくる。',
      category: 'paranormal', difficulty: 2, duration: GROWTH_SECONDS,
      apply() { vines.group.visible = true; },
      reset() {
        vines.group.visible = false;
        vines.setTime(0);
      },
      update: vines.setTime,
    },
    {
      id: 'a38', name: '廊下を横切る足音', description: '右から左へ人影が通り過ぎる。足音が止んだあとも、廊下に靴跡が残る。',
      category: 'paranormal', difficulty: 2, duration: CROSSING_END,
      apply: passing.apply,
      reset() {
        passing.reset();
        resetFigure();
      },
      update: passing.setTime,
    },
    {
      id: 'a39', name: '壁の向こうの屋上', description: '廊下の右側の壁が途切れ、その先に夜の屋上と遠くのビルが広がる。',
      category: 'spatial', difficulty: 2,
      apply() { showRightOpening(roof, true); },
      reset() { showRightOpening(roof, false); },
    },
    {
      id: 'a40', name: '点検口の0階表示', description: '左の点検口をしばらく見ていると蓋が開き、存在しない0階の表示が現れる。',
      category: 'paranormal', difficulty: 3, hardOnly: true, lookDirection: 'left',
      reset() {
        watchingHatch = false;
        hatchTime = 0;
        serviceHatch.setOpen(0);
      },
      snapshot() { return { watchingHatch, hatchTime }; },
      restore(state) { ({ watchingHatch, hatchTime } = state); },
      gaze(view) {
        watchingHatch = clueOpacity(view, 'left') >= (watchingHatch ? 0.29 : 0.65);
        if (!watchingHatch && hatchTime < serviceHold) hatchTime = 0;
      },
      shouldAnimate() {
        return hatchTime < serviceHold + serviceOpen && (watchingHatch || hatchTime >= serviceHold);
      },
      update(time, previous) {
        hatchTime = Math.min(serviceHold + serviceOpen, hatchTime + time - previous);
        if (hatchTime <= serviceHold) return false;
        serviceHatch.setOpen(ease(hatchTime - serviceHold, serviceOpen));
        return true;
      },
    },
    {
      id: 'a41', name: '正面に戻すと止まる書類', description: '廊下の書類が空中で止まっている。視点を左右に振ると舞い落ち、正面に戻すと再び動きを止める。',
      category: 'paranormal', difficulty: 2, duration: PAPER_DRIFT_SECONDS,
      apply() { papers.group.visible = true; },
      reset() {
        papersDrifting = false;
        papers.group.visible = false;
        papers.setTime(0);
      },
      snapshot() { return papersDrifting; },
      restore(drifting) { papersDrifting = drifting; },
      gaze({ yaw }) { papersDrifting = Math.abs(yaw) > (papersDrifting ? 0.13 : 0.23); },
      shouldAnimate() { return papersDrifting; },
      update: papers.setTime,
    },
    {
      id: 'a42', name: '視線を追う投光器', description: '手前の蛍光灯が投光器に変わり、視点を動かすと光の向きも変わる。',
      category: 'paranormal', difficulty: 1,
      apply() {
        dimFixture(0, 1);
        nearestFixture.visible = false;
        trackingLight.group.visible = true;
      },
      reset() {
        trackingLight.group.visible = false;
        trackingLight.aim({ yaw: 0, pitch: 0 });
        nearestFixture.visible = true;
        resetFixtures();
      },
      gaze: trackingLight.aim,
    },
    {
      id: 'a43', name: 'ねじれていく廊下', description: '廊下の床も壁も照明も、奥へ行くほど一緒にねじれていく。',
      category: 'spatial', difficulty: 1, duration: TWIST_SECONDS,
      apply() {
        hall.visible = false;
        twistedHall.group.visible = true;
      },
      reset() {
        hall.visible = true;
        twistedHall.group.visible = false;
        twistedHall.setTime(0);
      },
      update: twistedHall.setTime,
    },
    {
      id: 'a44', name: '監視画面だけの人影', description: '廊下に監視モニターが置かれ、映像にだけ人影が立っている。視点を動かすと映像の向きも変わる。',
      category: 'paranormal', difficulty: 2,
      apply() { surveillance.setVisible(true); },
      reset() {
        surveillance.setVisible(false);
        surveillance.aim({ yaw: 0, pitch: 0 });
      },
      gaze: surveillance.aim,
    },
    {
      id: 'a45', name: '天井の非常階段', description: '見上げるとエレベーターの天井が消え、暗い非常階段が上の階へ続いている。',
      category: 'spatial', difficulty: 2, lookDirection: 'up',
      reset() {
        cabinCeiling.visible = true;
        overheadStairs.visible = false;
      },
      snapshot() { return overheadStairs.visible; },
      restore(visible) {
        cabinCeiling.visible = !visible;
        overheadStairs.visible = visible;
      },
      gaze(view) { revealBehindPanel(view, 'up', cabinCeiling, overheadStairs); },
    },
    {
      id: 'a46', name: '鏡の床に開く非常口', description: '見下ろすと廊下の床が鏡になり、正面では閉じている非常口が、反射の中では開いている。',
      category: 'spatial', difficulty: 3, hardOnly: true, lookDirection: 'down',
      reset() { mirrorFloor.setCoverage(0); },
      gaze(view) { mirrorFloor.setCoverage(clueOpacity(view, 'down')); },
    },
    {
      id: 'a47', name: '視点で浮き上がる床タイル', description: '廊下のタイルが床下の格子から離れ、視点を動かすと高く浮くタイルも変わる。',
      category: 'spatial', difficulty: 1,
      apply() {
        floor.visible = false;
        floatingTiles.group.visible = true;
      },
      reset() {
        floor.visible = true;
        floatingTiles.group.visible = false;
        floatingTiles.aim({ yaw: 0, pitch: 0 });
      },
      gaze: floatingTiles.aim,
    },
    {
      id: 'a48', name: 'ひとりでに鳴る内線電話', description: '左の壁に内線電話が現れる。呼び出しランプが点滅し、受話器が誰も触れないまま浮き上がる。',
      category: 'paranormal', difficulty: 2, duration: PHONE_SECONDS,
      apply() { wallPhone.group.visible = true; },
      reset() {
        wallPhone.group.visible = false;
        wallPhone.setTime(0);
      },
      update: wallPhone.setTime,
    },
    {
      id: 'a49', name: 'ほどける時計', description: '左を向くと、壁時計の数字と針が文字盤から外れて空中に広がる。',
      category: 'subtle', difficulty: 2, lookDirection: 'left',
      reset() { clockPieces.setSpread(0); },
      gaze(view) { clockPieces.setSpread(clueOpacity(view, 'left')); },
    },
    {
      id: 'a50', name: '見比べると割れる壁', description: '左右の両方へ視点を振ると、廊下の右壁が割れて配管と灯りが見える。',
      category: 'spatial', difficulty: 3, hardOnly: true, duration: WALL_OPEN_SECONDS,
      reset() {
        lastWallLook = 0;
        wallOpening = false;
        showRightOpening(wallSplit.group, false);
        wallSplit.setGap(0);
      },
      snapshot() { return { lastWallLook, wallOpening }; },
      restore(state) { ({ lastWallLook, wallOpening } = state); },
      gaze({ yaw }) {
        if (wallOpening || Math.abs(yaw) < 0.37) return;
        const side = Math.sign(yaw);
        if (lastWallLook && side !== lastWallLook) wallOpening = true;
        lastWallLook = side;
      },
      shouldAnimate() { return wallOpening; },
      update(time) {
        showRightOpening(wallSplit.group, true);
        wallSplit.setGap(ease(time, WALL_OPEN_SECONDS));
      },
    },
    {
      id: 'a51', name: '見上げると元に戻るガラス', description: '廊下に浮いたガラス片が、見上げると元の一枚に集まり、見下ろすとまた散らばる。',
      category: 'spatial', difficulty: 1,
      apply() { glassPartition.group.visible = true; },
      reset() {
        glassPartition.group.visible = false;
        glassPartition.aim({ pitch: 0 });
      },
      gaze: glassPartition.aim,
    },
    {
      id: 'a52', name: '内側から押される扉', description: '左の事務室を向くと、閉じた扉の中央が何度も手前に膨らみ、たわみが残る。',
      category: 'paranormal', difficulty: 2, lookDirection: 'left', duration: DOOR_PRESS_SECONDS,
      reset() {
        doorPressing = false;
        breathingDoor.setTime(0);
      },
      snapshot() { return doorPressing; },
      restore(pressing) { doorPressing = pressing; },
      gaze(view) { doorPressing ||= clueOpacity(view, 'left') > 0.37; },
      shouldAnimate() { return doorPressing; },
      update: breathingDoor.setTime,
    },
    {
      id: 'a53', name: 'ひとりでに開く傘', description: '誰もいない廊下の傘がひとりでに開き、ゆっくり回りながら床から浮く。',
      category: 'paranormal', difficulty: 1, duration: UMBRELLA_SECONDS,
      apply() { umbrella.group.visible = true; },
      reset() {
        umbrella.group.visible = false;
        umbrella.setTime(0);
      },
      update: umbrella.setTime,
    },
    {
      id: 'a54', name: '角度で変わる案内ポスター', description: '右を向いて見る角度を変えると、案内ポスターの絵と文字が入れ替わる。',
      category: 'subtle', difficulty: 2, lookDirection: 'right',
      gaze: anglePoster.aim,
      reset() { anglePoster.aim({ yaw: 0 }); },
    },
    {
      id: 'a55', name: '窓のない壁から差す光', description: '廊下の左壁と床に、四つの窓ガラスを通ったような光が差し込む。光が来る右の壁に窓はない。',
      category: 'paranormal', difficulty: 2, duration: WINDOW_LIGHT_SECONDS,
      apply() { windowLight.group.visible = true; },
      reset() {
        windowLight.group.visible = false;
        windowLight.setTime(0);
      },
      update: windowLight.setTime,
    },
    {
      id: 'a56', name: '抜け落ちる通気口のネジ', description: '見上げると、天井の通気口のネジがひとりでに回り、外れて宙に浮く。',
      category: 'subtle', difficulty: 3, hardOnly: true, lookDirection: 'up', duration: FASTENER_SECONDS,
      reset() {
        unscrewing = false;
        ventFasteners.setTime(0);
      },
      snapshot() { return unscrewing; },
      restore(turning) { unscrewing = turning; },
      gaze(view) { unscrewing ||= clueOpacity(view, 'up') > 0.58; },
      shouldAnimate() { return unscrewing; },
      update: ventFasteners.setTime,
    },
    {
      id: 'a57', name: 'ガラスの向こうの宿直室', description: '右のガラスをのぞくと、壁の向こうに机と明かりのついた宿直室が見える。横へ視点をずらすと、見える範囲も変わる。',
      category: 'spatial', difficulty: 2, lookDirection: 'right',
      reset() { observationPortal.setCoverage(0); },
      gaze(view) { observationPortal.setCoverage(clueOpacity(view, 'right')); },
    },
    {
      id: 'a58', name: '壁を登る鍵の影', description: '足元を見ると古い鍵が落ちている。鍵は床に残ったまま、影だけが左の壁に沿って上へ動く。',
      category: 'paranormal', difficulty: 2, lookDirection: 'down', duration: SHADOW_CLIMB_SECONDS,
      reset() {
        shadowClimbing = false;
        climbingShadow.group.visible = false;
        climbingShadow.setTime(0);
      },
      snapshot() { return shadowClimbing; },
      restore(climbing) {
        shadowClimbing = climbing;
        climbingShadow.group.visible = climbing;
      },
      gaze(view) {
        shadowClimbing ||= clueOpacity(view, 'down') > 0.46;
        climbingShadow.group.visible = shadowClimbing;
      },
      shouldAnimate() { return shadowClimbing; },
      update: climbingShadow.setTime,
    },
    {
      id: 'a59', name: '途中で止まる防火シャッター', description: '廊下の途中で、天井に巻かれた防火シャッターが降りてくる。床まで来る手前で止まり、下に隙間が残る。',
      category: 'spatial', difficulty: 1, duration: SHUTTER_SECONDS,
      apply() { rollingShutter.group.visible = true; },
      reset() {
        rollingShutter.group.visible = false;
        rollingShutter.setTime(0);
      },
      update: rollingShutter.setTime,
    },
    {
      id: 'a60', name: '横に滑る引き出し', description: '廊下の書類棚を左右から見ると、それぞれ別の引き出しが横へ滑り出す。正面に戻すと全部閉じる。',
      category: 'paranormal', difficulty: 1,
      apply() { slidingDrawers.group.visible = true; },
      reset() {
        slidingDrawers.group.visible = false;
        slidingDrawers.aim({ yaw: 0 });
      },
      gaze: slidingDrawers.aim,
    },
    {
      id: 'a61', name: '床にだけ映る青い蛍光灯', description: '見下ろすと、廊下の床の左右に青い蛍光灯が映る。天井にある照明の色と位置は普段のまま。',
      category: 'subtle', difficulty: 3, hardOnly: true, lookDirection: 'down',
      reset() { floorGlints.setPhantom(0); },
      gaze(view) { floorGlints.setPhantom(clueOpacity(view, 'down')); },
    },
    {
      id: 'a62', name: '向こう側がゆがむ透明な球', description: '右を向くと廊下に透明な球が浮かぶ。球越しに見ると、床や枠の線が曲がって見える。',
      category: 'spatial', difficulty: 2, lookDirection: 'right',
      reset() { glassLens.setCoverage(0); },
      gaze(view) { glassLens.setCoverage(clueOpacity(view, 'right')); },
    },
    {
      id: 'a63', name: '敷居からせり上がる歯車', description: '扉の足元に視点を下げると、敷居が開いて噛み合った歯車がせり上がる。正面に戻ると敷居は閉じる。',
      category: 'paranormal', difficulty: 2, lookDirection: 'down', duration: GEAR_SECONDS,
      reset() {
        thresholdOpen = 0;
        thresholdGears.setOpen(0);
        thresholdGears.setTime(0);
      },
      gaze(view) {
        thresholdOpen = clueOpacity(view, 'down');
        thresholdGears.setOpen(thresholdOpen);
      },
      shouldAnimate() { return thresholdOpen > 0.60; },
      update: thresholdGears.setTime,
    },
    {
      id: 'a64', name: '天井を転がる赤い玉', description: '廊下の床に赤い玉がある。左右どちらかを向くと、向いた側の壁を登り、そのまま天井を転がる。',
      category: 'paranormal', difficulty: 2, duration: MARBLE_SECONDS,
      apply() { wallMarble.group.visible = true; },
      reset() {
        marbleSide = 0;
        wallMarble.group.visible = false;
        wallMarble.setTime(0, 1);
      },
      snapshot() { return marbleSide; },
      restore(side) { marbleSide = side; },
      gaze({ yaw }) {
        if (!marbleSide && Math.abs(yaw) > 0.37) marbleSide = -Math.sign(yaw);
      },
      shouldAnimate() { return marbleSide !== 0; },
      update(time) { wallMarble.setTime(time, marbleSide); },
    },
    {
      id: 'a65', name: '横切るエレベーター', description: '非常口があった場所に横向きのレールが現れ、明かりのついた別のエレベーターが左から右へ通り過ぎる。',
      category: 'spatial', difficulty: 1, duration: CROSSING_LIFT_SECONDS,
      apply() {
        endWall.visible = exitFacade.visible = false;
        crossingLift.bay.visible = true;
      },
      reset() {
        endWall.visible = exitFacade.visible = true;
        crossingLift.bay.visible = false;
        crossingLift.setTime(0);
      },
      update: crossingLift.setTime,
    },
    {
      id: 'a66', name: '壁からせり出す避難経路図', description: '左の点検口を斜めから見ると、避難経路図がせり出す。地図の廊下の奥には、実際の廊下にはない上り階段がある。',
      category: 'spatial', difficulty: 3, hardOnly: true, lookDirection: 'left',
      reset() { escapeMap.setReveal(0); },
      gaze(view) { escapeMap.setReveal(clueOpacity(view, 'left')); },
    },
    {
      id: 'a67', name: '投影された逆さの廊下', description: '見下ろすと、床から左の壁にかけて廊下の像が逆さに映る。見下ろしたまま左右に視点をずらすと、投影の中の見え方も変わる。',
      category: 'spatial', difficulty: 2, lookDirection: 'down',
      reset() { corridorProjection.setView(0, 0); },
      gaze(view) {
        const amount = clueOpacity(view, 'down');
        corridorProjection.setView(amount, amount > 0 ? view.yaw : 0);
      },
    },
    {
      id: 'a68', name: '天井の向こうの逆さのかご', description: '見上げると天井の向こうに、上下が逆のエレベーターが見える。そのまま左右に視点を動かすと、向いた側と反対の扉が開く。',
      category: 'spatial', difficulty: 3, hardOnly: true, lookDirection: 'up',
      reset() {
        cabinCeiling.visible = true;
        invertedCabin.group.visible = false;
        invertedCabin.aim(0);
      },
      gaze(view) {
        revealBehindPanel(view, 'up', cabinCeiling, invertedCabin.group);
        invertedCabin.aim(invertedCabin.group.visible ? view.yaw : 0);
      },
    },
    {
      id: 'a69', name: 'つながらない三角形', description: '正面では三角形に見える金属の枠が、横から見ると奥行きの違う三本に分かれている。',
      category: 'spatial', difficulty: 1, lookDirection: 'right',
      apply() { splitTriangle.visible = true; },
      reset() { splitTriangle.visible = false; },
    },
    {
      id: 'a70', name: '曇りガラスに残る「00」', description: '右のガラスを見ていると、内側から曇り始める。水滴が流れ、指でなぞったような「00」が残る。',
      category: 'subtle', difficulty: 2, lookDirection: 'right', duration: CONDENSATION_SECONDS,
      reset() {
        fogCoverage = 0;
        glassCondensation.setCoverage(0);
        glassCondensation.setTime(0);
      },
      gaze(view) {
        fogCoverage = clueOpacity(view, 'right');
        glassCondensation.setCoverage(fogCoverage);
      },
      shouldAnimate() { return fogCoverage > 0.55; },
      update: glassCondensation.setTime,
    },
    {
      id: 'a71', name: 'めくれる壁紙', description: '左の壁へ視点を向けるほど、壁紙が手前に巻き上がる。下から古い「閉鎖区画」の表示が現れる。',
      category: 'paranormal', difficulty: 2, lookDirection: 'left',
      reset() { peelingWall.setCurl(0); },
      gaze(view) { peelingWall.setCurl(clueOpacity(view, 'left')); },
    },
    {
      id: 'a72', name: 'ひとりでに歩く作業靴', description: '見下ろすと足元に空の作業靴が現れる。靴は片方ずつ浮き上がり、かかとから廊下の奥へ歩いていく。',
      category: 'paranormal', difficulty: 2, lookDirection: 'down', duration: BOOTS_SECONDS,
      reset() {
        bootsStarted = false;
        walkingBoots.group.visible = false;
        walkingBoots.setTime(0);
      },
      snapshot() { return bootsStarted; },
      restore(started) {
        bootsStarted = started;
        walkingBoots.group.visible = started;
      },
      gaze(view) {
        bootsStarted ||= clueOpacity(view, 'down') > 0.50;
        walkingBoots.group.visible = bootsStarted;
      },
      shouldAnimate() { return bootsStarted; },
      update: walkingBoots.setTime,
    },
    {
      id: 'a73', name: '壁の向こうの０番線', description: '右を向くと、壁の向こうに地下のホームが見える。右を向いたまま見下ろすと、線路が見え、信号が赤に変わる。',
      category: 'spatial', difficulty: 3, hardOnly: true, lookDirection: 'right',
      reset() {
        showRightOpening(undergroundPlatform.group, false);
        undergroundPlatform.setSignal(0);
      },
      gaze(view) {
        const threshold = undergroundPlatform.group.visible ? 0.18 : 0.44;
        const revealed = clueOpacity(view, 'right') > threshold;
        showRightOpening(undergroundPlatform.group, revealed);
        undergroundPlatform.setSignal(revealed ? clueOpacity(view, 'down') : 0);
      },
    },
    {
      id: 'a74', name: '少し前の視点を映すガラス', description: '右のガラスに、少し前に自分が向いていた方向の景色が映る。視点を動かすと、映像はあとから追いつく。',
      category: 'paranormal', difficulty: 2, lookDirection: 'right',
      reset() {
        delayedPane.playback.reset();
        delayedPane.setCoverage(0);
      },
      snapshot: delayedPane.playback.capture,
      restore: delayedPane.playback.restore,
      gaze(view) {
        delayedPane.setCoverage(clueOpacity(view, 'right'));
        delayedPane.playback.record(view);
      },
      shouldAnimate() { return delayedPane.playback.pending; },
      update(time) {
        const changed = delayedPane.playback.advance(time);
        return changed && delayedPane.pane.visible;
      },
    },
    {
      id: 'a75', name: '廊下の下に続く吹き抜け', description: '見下ろすと廊下が細い渡り廊下になり、手すりの向こうに何層も下のフロアが見える。',
      category: 'spatial', difficulty: 2, lookDirection: 'down',
      reset() {
        floor.visible = true;
        hallAtrium.visible = false;
      },
      gaze(view) { revealBehindPanel(view, 'down', floor, hallAtrium); },
    },
    {
      id: 'a76', name: '枠をつかむ白い手袋', description: '左の扉の枠を見ていると、白い手袋だけが伸びてくる。指が曲がり、枠をつかむ。',
      category: 'paranormal', difficulty: 3, hardOnly: true, lookDirection: 'left', duration: GLOVE_SECONDS,
      reset() {
        gloveStarted = false;
        frameGlove.group.visible = false;
        frameGlove.setTime(0);
      },
      snapshot() { return gloveStarted; },
      restore(started) {
        gloveStarted = started;
        frameGlove.group.visible = started;
      },
      gaze(view) {
        gloveStarted ||= clueOpacity(view, 'left') > 0.45;
        frameGlove.group.visible = gloveStarted;
      },
      shouldAnimate() { return gloveStarted; },
      update: frameGlove.setTime,
    },
    {
      id: 'a77', name: '天井の配管を走る光', description: '見上げると天井の管の中を光が手前へ走る。そのまま左右を向くと、分かれた管のうち向いた側が強く光る。',
      category: 'paranormal', difficulty: 2, lookDirection: 'up', duration: CONDUIT_SECONDS,
      reset() {
        ceilingConduits.group.visible = false;
        ceilingConduits.aim(0);
        ceilingConduits.setTime(0);
      },
      gaze(view) {
        ceilingConduits.group.visible = clueOpacity(view, 'up') > 0.43;
        ceilingConduits.aim(ceilingConduits.group.visible ? view.yaw : 0);
      },
      shouldAnimate() { return ceilingConduits.group.visible; },
      update: ceilingConduits.setTime,
    },
    {
      id: 'a78', name: '敷居の下から這う赤いひも', description: '足元を見ると、左の扉の下から赤いひもが伸びてくる。右へたどると、ひもの先が支えもなく持ち上がる。',
      category: 'paranormal', difficulty: 2, lookDirection: 'down',
      reset() {
        cordTime = 0;
        cordLifting = false;
        floorCord.group.visible = false;
        floorCord.setTime(0);
      },
      snapshot() { return { cordTime, cordLifting, visible: floorCord.group.visible }; },
      restore(state) {
        ({ cordTime, cordLifting } = state);
        floorCord.group.visible = state.visible;
        floorCord.setTime(cordTime);
      },
      gaze(view) {
        floorCord.group.visible ||= clueOpacity(view, 'down') > 0.42;
        cordLifting ||= cordTime >= CORD_FLOOR_SECONDS && clueOpacity(view, 'right') > 0.46;
      },
      shouldAnimate() {
        return floorCord.group.visible && cordTime < (cordLifting ? CORD_SECONDS : CORD_FLOOR_SECONDS);
      },
      update(time, previous) {
        if (time === previous) return false;
        const limit = cordLifting ? CORD_SECONDS : CORD_FLOOR_SECONDS;
        cordTime = Math.min(limit, cordTime + time - previous);
        floorCord.setTime(cordTime);
      },
    },
    {
      id: 'a79', name: '光の中を横切る人型の空白', description: '手前の蛍光灯を見上げると、光が床まで差す。視点を廊下へ戻すと、光の中を人型の暗がりが横切る。',
      category: 'paranormal', difficulty: 2, lookDirection: 'up', duration: LIGHT_VOID_SECONDS,
      reset() {
        lightVoid.group.visible = false;
        lightVoid.setTime(0);
      },
      snapshot() { return lightVoid.group.visible; },
      restore(visible) { lightVoid.group.visible = visible; },
      gaze(view) { lightVoid.group.visible ||= clueOpacity(view, 'up') > 0.46; },
      shouldAnimate() { return lightVoid.group.visible; },
      update: lightVoid.setTime,
    },
    {
      id: 'a80', name: '書き割りの廊下', description: '廊下を横から見ると、床も扉も描かれた板に分かれる。ずれた板の縁から、裏側の木組みが見える。',
      category: 'spatial', difficulty: 3, hardOnly: true, lookDirection: 'right',
      reset() { paintedHall.aim(0, 0); },
      gaze(view) {
        paintedHall.aim(Math.max(clueOpacity(view, 'left'), clueOpacity(view, 'right')), view.yaw);
      },
    },
    {
      id: 'a81', name: '拡大すると遠ざかる非常口', description: '廊下の奥をホイールか Z で拡大すると、手前は大きくなるのに、非常口だけが奥へ遠ざかる。',
      category: 'spatial', difficulty: 3, hardOnly: true, lookDirection: 'front',
      reset() {
        exitShift = 0;
        exitZoomed = false;
        stretchHall(0);
      },
      snapshot() { return { exitShift, exitZoomed }; },
      restore(state) {
        ({ exitShift, exitZoomed } = state);
        stretchHall(EXIT_RETREAT * ease(exitShift, EXIT_RETREAT_SECONDS));
      },
      gaze(view) { exitZoomed = Boolean(view.zoomed); },
      shouldAnimate() { return exitZoomed ? exitShift < EXIT_RETREAT_SECONDS : exitShift > 0; },
      update(time, previous) {
        if (time === previous) return false;
        const elapsed = time - previous;
        exitShift = Math.max(0, Math.min(EXIT_RETREAT_SECONDS, exitShift + (exitZoomed ? elapsed : -elapsed)));
        stretchHall(EXIT_RETREAT * ease(exitShift, EXIT_RETREAT_SECONDS));
      },
    },
    {
      id: 'a82', name: '葉の影だけが残る', description: '右を向くと観葉植物が消える。壁と床の境に目を向けると、葉の形をした影だけが揺れている。',
      category: 'paranormal', difficulty: 2, lookDirection: 'right', duration: PHANTOM_PLANT_SECONDS,
      reset() {
        phantomPlant.setActive(false);
        phantomPlant.setTime(0);
      },
      snapshot() { return phantomPlant.active; },
      restore: phantomPlant.setActive,
      gaze(view) {
        if (clueOpacity(view, 'right') > 0.50) phantomPlant.setActive(true);
      },
      shouldAnimate() { return phantomPlant.active; },
      update: phantomPlant.setTime,
    },
    {
      id: 'a83', name: '天井から降りる三つ折りのはしご', description: '廊下を見上げると点検口が開く。折りたたまれたはしごが順に伸び、床まで降りてくる。',
      category: 'spatial', difficulty: 2, lookDirection: 'up', duration: LADDER_SECONDS,
      reset() {
        atticLadder.setOpen(false);
        atticLadder.setTime(0);
      },
      snapshot() { return atticLadder.group.visible; },
      restore: atticLadder.setOpen,
      gaze(view) {
        if (clueOpacity(view, 'up') > 0.47) atticLadder.setOpen(true);
      },
      shouldAnimate() { return atticLadder.group.visible; },
      update: atticLadder.setTime,
    },
    {
      id: 'a84', name: '視点に沿って曲がる廊下', description: '左右を向くと、廊下の手前はそのままで、奥だけが向いた側へ曲がる。反対側を見ると、曲がる向きも反対になる。',
      category: 'spatial', difficulty: 2, lookDirection: 'right',
      reset() {
        hall.visible = true;
        twistedHall.group.visible = false;
        twistedHall.setTime(0);
      },
      gaze(view) {
        const amount = Math.max(clueOpacity(view, 'left'), clueOpacity(view, 'right'));
        const visible = amount > 0.28;
        hall.visible = !visible;
        twistedHall.group.visible = visible;
        if (visible) twistedHall.bend(amount, -Math.sign(view.yaw));
      },
    },
    {
      id: 'a85', name: '拡大した床に開く配管室', description: '足元を見下ろして床を拡大すると、そこだけ床が丸く抜けて配管室が見える。拡大したまま視点を動かすと、見える配管も変わる。',
      category: 'spatial', difficulty: 3, lookDirection: 'down', hardOnly: true,
      reset() { floorAperture.setEnabled(false); },
      gaze(view) { floorAperture.setEnabled(Boolean(view.zoomed) && clueOpacity(view, 'down') > 0.42); },
    },
    {
      id: 'a86', name: '水の底へ続く階段', description: '右を向くと壁の向こうに水没した階段が現れる。見下ろすと階段が水の奥へ続き、見上げると揺れる水面が見える。',
      category: 'spatial', difficulty: 2, lookDirection: 'right', duration: FLOODED_SECONDS,
      reset() {
        showRightOpening(floodedStair.group, false);
        floodedStair.widen(false);
        poster.visible = true;
        floodedStair.lookUp(0);
        floodedStair.setTime(0);
      },
      gaze(view) {
        const threshold = floodedStair.group.visible ? 0.19 : 0.46;
        const visible = clueOpacity(view, 'right') > threshold;
        showRightOpening(floodedStair.group, visible);
        floodedStair.widen(visible);
        poster.visible = !visible;
        floodedStair.lookUp(visible ? clueOpacity(view, 'up') : 0);
      },
      shouldAnimate() { return floodedStair.group.visible; },
      update: floodedStair.setTime,
    },
  ];

  let active = null;
  let time = 0;
  function animating() {
    return Boolean(active?.update && time < (active.duration ?? Infinity) && (active.shouldAnimate?.() ?? true));
  }

  function load(encounter) {
    const clue = active?.lookDirection && !active.gaze && clues[active.lookDirection];
    if (clue) {
      clue.visible = false;
      clue.material.opacity = 0;
    }
    active?.reset?.();
    time = 0;
    active = encounter;
    active?.apply?.();
    stage.fixtureShadow.shadow.needsUpdate = true;
  }

  return {
    anomalies,
    get animating() {
      return animating();
    },
    load,
    capturePreview() {
      return active ? { encounter: active, time, state: active.snapshot?.() } : null;
    },
    restorePreview(preview) {
      load(preview.encounter);
      time = preview.time;
      active.restore?.(preview.state);
      if (time > 0) active.update?.(time, time);
    },
    face(view) {
      if (active?.gaze) {
        active.gaze(view);
        return;
      }
      const direction = active?.lookDirection;
      const clue = direction && clues[direction];
      if (!clue) return;
      clue.material.opacity = clueOpacity(view, direction);
      clue.visible = clue.material.opacity > 0;
    },
    advance(delta, playCue) {
      if (!animating()) return false;
      const next = Math.min(time + delta, active.duration ?? Infinity);
      if (next <= time) return false;
      const previous = time;
      time = next;
      return active.update(time, previous, playCue) !== false;
    },
  };
}
