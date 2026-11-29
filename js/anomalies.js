function ease(time, duration) {
  const t = Math.max(0, Math.min(1, time / duration));
  return t * t * (3 - 2 * t);
}

export function createAnomalyController(stage) {
  const {
    hall, clock, hands, extinguisher, plant, missingDoor, movingDoor, ajarDoor, poster,
    exitSign, abnormalExitSign, exitFacade, distantLift, fixtures, figure, extraPlants, height,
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
  const doorSeconds = 3.1;
  const lampDelay = 0.56;
  const lampFade = 0.55;
  const squeezeSeconds = 3.9;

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
        const rates = [0.13, 0.54, 2.15];
        hands.forEach((hand, index) => { hand.rotation.z = handAngles[index] + rates[index] * time; });
      },
    },
    {
      id: 'a10', name: '開いているドア', description: '右手前の事務室の扉が少し開く。', category: 'subtle', difficulty: 3,
      apply() { ajarDoor.rotation.y = doorAngle - 0.43; },
      reset() { ajarDoor.rotation.y = doorAngle; },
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
      id: 'a12', name: '近づく人影', description: '廊下の奥の人影がゆっくり近づく。', category: 'paranormal', difficulty: 2,
      duration: (approachEnd - figurePosition.z) / approachSpeed,
      apply() { figure.visible = true; },
      reset: resetFigure,
      update(time) { figure.position.z = Math.min(approachEnd, figurePosition.z + time * approachSpeed); },
    },
    {
      id: 'a13', name: '長すぎる廊下', description: '廊下の奥行きが伸びる。', category: 'spatial', difficulty: 2,
      apply() { hall.scale.z = hallScale.z * 1.57; },
      reset() { hall.scale.z = hallScale.z; },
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
      id: 'a16', name: 'ひとりでに開くドア', description: '左手前の扉が、誰もいないのにゆっくり開く。',
      category: 'subtle', difficulty: 3, duration: doorSeconds,
      reset() { movingDoor.rotation.y = movingDoorAngle; },
      update(time) { movingDoor.rotation.y = movingDoorAngle - 0.96 * ease(time, doorSeconds); },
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
  ];

  let active = null;
  let time = 0;
  return {
    anomalies,
    load(encounter) {
      active?.reset();
      time = 0;
      active = encounter;
      active?.apply?.();
    },
    advance(delta) {
      if (!active?.update) return false;
      const next = Math.min(time + delta, active.duration ?? Infinity);
      if (next <= time) return false;
      time = next;
      active.update(time);
      return true;
    },
  };
}
