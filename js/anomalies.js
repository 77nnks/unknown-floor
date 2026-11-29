export function createAnomalyController(stage) {
  const {
    hall, clock, hands, extinguisher, plant, missingDoor, ajarDoor, poster,
    exitSign, abnormalExitSign, fixtures, figure, extraPlants,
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
  const depth = hall.scale.z;
  const doorAngle = ajarDoor.rotation.y;
  const normalExitSign = exitSign.material.map;
  const lamp = fixtures[1];
  const lampIntensity = lamp.light.intensity;
  const lampEmission = lamp.tube.emissiveIntensity;
  const originalColors = fixtures.map(({ tube, light, reflection }) => ({
    tube: tube.color.clone(),
    emission: tube.emissive.clone(),
    light: light.color.clone(),
    reflection: reflection.material.color.clone(),
  }));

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
      apply() {
        lamp.tube.color.setHex(0x3a4941);
        lamp.tube.emissiveIntensity = 0;
        lamp.light.intensity = 0;
        lamp.reflection.visible = false;
      },
      reset() {
        lamp.tube.color.copy(originalColors[1].tube);
        lamp.tube.emissiveIntensity = lampEmission;
        lamp.light.intensity = lampIntensity;
        lamp.reflection.visible = true;
      },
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
      reset() {
        for (const [index, { tube, light, reflection }] of fixtures.entries()) {
          const baseline = originalColors[index];
          tube.color.copy(baseline.tube);
          tube.emissive.copy(baseline.emission);
          light.color.copy(baseline.light);
          reflection.material.color.copy(baseline.reflection);
        }
      },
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
      apply() {},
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
      apply() { figure.visible = true; },
      reset() {
        figure.visible = false;
        figure.position.copy(figurePosition);
      },
      update(time) { figure.position.z = Math.min(-4.3, figurePosition.z + time * 1.62); },
    },
    {
      id: 'a13', name: '長すぎる廊下', description: '廊下の奥行きが伸びる。', category: 'spatial', difficulty: 2,
      apply() { hall.scale.z = depth * 1.57; },
      reset() { hall.scale.z = depth; },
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
  ];

  let active = null;
  let time = 0;
  return {
    anomalies,
    load(encounter) {
      active?.reset();
      time = 0;
      active = encounter;
      active?.apply();
    },
    advance(delta) {
      if (!active?.update) return false;
      time += delta;
      active.update(time);
      return true;
    },
  };
}
