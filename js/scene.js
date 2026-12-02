import * as THREE from '../vendor/three/three.module.js';
import { buildElevator } from './elevator.js';
import { buildHall } from './stage.js';
import { buildCabinDetails, buildShaft } from './cabin-details.js';
import { LOOK_PRESETS, OBSERVER_LOOK, OBSERVER_POSITION } from './view.js';
import { buildOverlappingSign } from './parallax-sign.js';
import { MONITOR_LAYER } from './surveillance.js';
import { buildOverheadStairs } from './overhead-stairs.js';
import { buildInvertedCabin } from './inverted-cabin.js';

const { yaw: YAW_LIMIT, pitch: PITCH_LIMIT, lean: LEAN_RANGE, level: LEVEL_PITCH } = OBSERVER_LOOK;
const BASE_FOV = 65;
const DETAIL_FOV = 46;
const BASE_LOOK_SENSITIVITY = 0.0021;

export function createScene(canvas) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101713);
  scene.fog = new THREE.FogExp2(0x15231e, 0.049);
  const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.055, 48);
  camera.position.set(0, OBSERVER_POSITION.height, OBSERVER_POSITION.depth);
  camera.rotation.order = 'YXZ';
  camera.layers.enable(MONITOR_LAYER);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  scene.add(new THREE.HemisphereLight(0xd5e1d9, 0x4d5a50, 0.79));
  const bounce = new THREE.DirectionalLight(0xc7d2c4, 0.40);
  bounce.position.set(0.5, 1.5, 3.2);
  scene.add(bounce);

  const stage = buildHall(scene);
  stage.overlappingSign = buildOverlappingSign(stage.hall, stage.exitSign, camera.position);
  const elevator = buildElevator(scene);
  Object.assign(stage, buildCabinDetails(scene, elevator.ceiling));
  stage.cabinFloor = elevator.floorPanel;
  stage.thresholdGears = elevator.thresholdGears;
  stage.shaft = buildShaft(scene);
  stage.cabinCeiling = elevator.ceiling;
  stage.overheadStairs = buildOverheadStairs(scene);
  stage.invertedCabin = buildInvertedCabin(scene);
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const regularFog = scene.fog.color.clone();
  const exitFog = new THREE.Color(0x847964);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const view = { yaw: 0, pitch: 0, zoomed: false };
  let screen = null;
  let catalogExpanded = false;
  let zoomAnchor = null;
  let lookSensitivity = BASE_LOOK_SENSITIVITY;
  let exitOpen = false;

  function projection() {
    camera.fov = view.zoomed ? DETAIL_FOV : BASE_FOV;
    const turn = view.yaw / YAW_LIMIT;
    const narrow = THREE.MathUtils.clamp((16 / 9 - camera.aspect) / (4 / 9), 0, 1);
    const catalogOffset = -12 + Math.max(0, turn) * 4.1 + turn * narrow * 5;
    const offset = ({ title: -5.35, catalog: catalogExpanded ? 0 : catalogOffset }[screen] ?? 0) - 5.35 * stage.exit.opening;
    const scale = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2));
    camera.filmOffset = offset * scale;
    camera.updateProjectionMatrix();
    if (zoomAnchor) {
      // Keep the ray under the cursor fixed while changing the field of view.
      const elements = camera.projectionMatrix.elements;
      const shift = 1 - 1 / scale;
      elements[8] -= (zoomAnchor.x + elements[8]) * shift;
      elements[9] -= (zoomAnchor.y + elements[9]) * shift;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
  }

  function setView(yaw, pitch) {
    const movedSideways = view.yaw !== yaw;
    view.yaw = yaw;
    view.pitch = pitch;
    if (screen === 'catalog' && movedSideways) projection();
  }

  return {
    stage,
    elevator,
    get view() { return view; },
    resize() {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      projection();
    },
    layout(name) {
      if (name === screen) return;
      screen = name;
      projection();
    },
    expandCatalog(expanded) {
      catalogExpanded = expanded;
      if (screen === 'catalog') projection();
    },
    zoom(enabled = !view.zoomed, anchor = null) {
      if (enabled === view.zoomed) return;
      view.zoomed = enabled;
      zoomAnchor = enabled ? anchor : null;
      projection();
    },
    look(dx, dy) {
      setView(
        THREE.MathUtils.clamp(view.yaw - dx * lookSensitivity, -YAW_LIMIT, YAW_LIMIT),
        THREE.MathUtils.clamp(view.pitch - dy * lookSensitivity, -PITCH_LIMIT, PITCH_LIMIT),
      );
    },
    setLookSensitivity(multiplier) {
      lookSensitivity = BASE_LOOK_SENSITIVITY * multiplier;
    },
    lookAt(direction, keepOtherAxis = false) {
      const { yaw, pitch } = LOOK_PRESETS[direction];
      if (!keepOtherAxis || direction === 'front') {
        setView(yaw, pitch);
      } else if (yaw) {
        setView(yaw, view.pitch);
      } else {
        setView(view.yaw, pitch);
      }
    },
    resetLook() {
      setView(0, 0);
    },
    pickControl(clientX, clientY) {
      const bounds = canvas.getBoundingClientRect();
      mouse.set((clientX - bounds.left) / bounds.width * 2 - 1, 1 - (clientY - bounds.top) / bounds.height * 2);
      ray.setFromCamera(mouse, camera);
      return ray.intersectObjects(elevator.hitAreas, false)[0]?.object.userData.direction;
    },
    showExit(show) {
      exitOpen = show;
    },
    render(game, traveling, fault) {
      const time = traveling ? game.phaseElapsed : 0;
      const motor = traveling ? Math.sin(Math.PI * time) : 0;
      const movement = reduceMotion.matches ? 0 : motor;
      const direction = game.direction === 'up' ? 1 : -1;
      const doorOpen = game.doorOpen;
      const opening = exitOpen ? THREE.MathUtils.smoothstep(doorOpen, 0.20, 0.97) : 0;
      if (stage.exit.opening !== opening) {
        stage.exit.setOpening(opening);
        projection();
      }
      const viewWeight = 1 - opening;
      const yaw = view.yaw * viewWeight;
      camera.position.x = -yaw * LEAN_RANGE / YAW_LIMIT;
      camera.position.y = OBSERVER_POSITION.height + movement * (direction * 0.012 + Math.sin(time * 39) * 0.004);
      camera.rotation.set(LEVEL_PITCH + view.pitch * viewWeight, yaw, movement * Math.sin(time * 24) * 0.0015);
      stage.floorScene.visible = doorOpen > 0;
      scene.fog.color.copy(regularFog).lerp(exitFog, opening);
      scene.fog.density = THREE.MathUtils.lerp(0.049, 0.039, opening);
      const nearestLight = stage.fixtures[0].light;
      stage.fixtureShadow.color.copy(nearestLight.color);
      stage.fixtureShadow.intensity = nearestLight.intensity * (stage.phantomPlant.active ? 1.55 : 0.38);
      elevator.setDoor(doorOpen);
      stage.thresholdGears.setDoor(doorOpen);
      stage.frameGlove.setDoor(doorOpen);
      elevator.setLighting(doorOpen, motor, nearestLight);
      elevator.setDisplay(game.floor, game.direction, fault);
      if (stage.floorScene.visible && stage.floorAperture.enabled) stage.floorAperture.track(camera, zoomAnchor);
      stage.floorGlints.update(stage.floorScene.visible && stage.floor.visible && !stage.water.group.visible);
      const { figure, figureContact } = stage;
      figureContact.visible = figure.visible && figure.position.y < 0.19;
      if (figureContact.visible) figureContact.position.set(figure.position.x, 0.010, figure.position.z);
      if (stage.floorScene.visible && stage.surveillance.group.visible) stage.surveillance.render(renderer, scene);
      if (stage.floorScene.visible && stage.mirrorFloor.mesh.visible) stage.mirrorFloor.render(renderer, scene, camera);
      if (stage.floorScene.visible && stage.glassLens.mesh.visible) stage.glassLens.render(renderer, scene, camera);
      if (stage.floorScene.visible && stage.corridorProjection.group.visible) stage.corridorProjection.render(renderer, scene);
      if (stage.floorScene.visible && stage.paintedHall.group.visible) stage.paintedHall.render(renderer, scene);
      if (stage.observationPortal.pane.visible) stage.observationPortal.render(renderer, camera);
      if (stage.delayedPane.pane.visible) stage.delayedPane.render(renderer, scene);
      renderer.render(scene, camera);
    },
  };
}
