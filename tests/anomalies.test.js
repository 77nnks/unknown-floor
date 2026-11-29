import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, MeshBasicMaterial, MeshStandardMaterial, PointLight, Texture } from '../vendor/three/three.module.js';
import { createAnomalyController } from '../js/anomalies.js';

function fixture() {
  const stage = {
    hall: new Group(),
    clock: new Group(),
    hands: [new Group(), new Group(), new Group()],
    extinguisher: new Group(),
    plant: new Group(),
    missingDoor: new Group(),
    ajarDoor: new Group(),
    poster: new Group(),
    exitSign: { material: new MeshBasicMaterial({ map: new Texture() }) },
    abnormalExitSign: new Texture(),
    figure: new Group(),
    extraPlants: new Group(),
    fixtures: Array.from({ length: 5 }, () => ({
      tube: new MeshStandardMaterial({ color: 0xe1e9d9, emissive: 0xd3e6ce, emissiveIntensity: 2.1 }),
      light: new PointLight(0xd3e6ce, 18),
      reflection: { material: new MeshBasicMaterial({ color: 0xb5cbac }), visible: true },
    })),
  };
  stage.clock.position.set(-1.61, 2.2, -1.3);
  stage.extinguisher.position.set(-1.4, 0.1, -2);
  stage.extinguisher.rotation.y = 0.54;
  stage.plant.position.set(1.277, 0, -2.695);
  stage.poster.position.y = 1.737;
  stage.figure.position.z = -13.75;
  stage.figure.visible = false;
  stage.extraPlants.visible = false;
  return stage;
}

function snapshot(stage) {
  const nodes = [
    stage.hall, stage.clock, ...stage.hands, stage.extinguisher, stage.plant,
    stage.missingDoor, stage.ajarDoor, stage.poster, stage.figure, stage.extraPlants,
  ];
  return {
    nodes: nodes.map(node => [node.position.toArray(), node.scale.toArray(), node.rotation.toArray(), node.visible]),
    sign: stage.exitSign.material.map,
    lamps: stage.fixtures.map(({ tube, light, reflection }) => [
      tube.color.getHex(), tube.emissive.getHex(), tube.emissiveIntensity,
      light.color.getHex(), light.intensity, reflection.material.color.getHex(), reflection.visible,
    ]),
  };
}

test('each of the fifteen anomalies changes the stage and restores its baseline', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const normal = snapshot(stage);
  assert.equal(new Set(controller.anomalies.map(({ id }) => id)).size, 15);
  for (const anomaly of controller.anomalies) {
    controller.load(anomaly);
    controller.advance(1.25);
    assert.notDeepEqual(snapshot(stage), normal, anomaly.name);
    controller.load(null);
    assert.deepEqual(snapshot(stage), normal, anomaly.name);
    assert.equal(controller.advance(3), false);
  }
});

test('replacing a dynamic anomaly resets its progress before the new one starts', () => {
  const stage = fixture();
  const controller = createAnomalyController(stage);
  const moving = controller.anomalies.find(({ id }) => id === 'a12');
  const stationary = controller.anomalies.find(({ id }) => id === 'a07');
  controller.load(moving);
  controller.advance(1.25);
  assert.ok(stage.figure.position.z > -13.75);
  controller.load(stationary);
  assert.equal(stage.figure.visible, true);
  assert.equal(stage.figure.position.z, -13.75);
  assert.equal(controller.advance(3), false);
  controller.load(moving);
  controller.advance(0.1);
  assert.equal(stage.figure.position.z, -13.75 + 0.1 * 1.62);
});
