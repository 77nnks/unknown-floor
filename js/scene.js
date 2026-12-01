import * as THREE from '../vendor/three/three.module.js';
import { buildElevator } from './elevator.js';
import { buildHall } from './stage.js';
import { buildCabinDetails } from './cabin-details.js';
import { LOOK_PRESETS } from './view.js';

const EYE_HEIGHT = 1.65;
const LEVEL_PITCH = -0.004;
const REST_POSITION = 2.87;
const YAW_LIMIT = THREE.MathUtils.degToRad(35);
const PITCH_LIMIT = THREE.MathUtils.degToRad(20);
const BASE_FOV = 65;
const CATALOG_DETAIL_FOV = 46;

export function createScene(canvas) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101713);
  scene.fog = new THREE.FogExp2(0x15231e, 0.049);
  const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.055, 48);
  camera.position.set(0, EYE_HEIGHT, REST_POSITION);
  camera.rotation.order = 'YXZ';

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  scene.add(new THREE.HemisphereLight(0xd5e1d9, 0x4d5a50, 0.79));
  const bounce = new THREE.DirectionalLight(0xc7d2c4, 0.40);
  bounce.position.set(0.5, 1.5, 3.2);
  scene.add(bounce);

  const stage = buildHall(scene);
  const elevator = buildElevator(scene);
  stage.clues = buildCabinDetails(scene);
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const view = { yaw: 0, pitch: 0 };
  let screen = null;
  let catalogZoom = false;

  function projection() {
    camera.fov = screen === 'catalog' && catalogZoom ? CATALOG_DETAIL_FOV : BASE_FOV;
    const offset = { title: -5.35, catalog: -12.0 }[screen] ?? 0;
    const scale = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2));
    camera.filmOffset = offset * scale;
    camera.updateProjectionMatrix();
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
    zoomCatalog(enabled) {
      if (enabled === catalogZoom) return;
      catalogZoom = enabled;
      projection();
    },
    look(dx, dy) {
      view.yaw = THREE.MathUtils.clamp(view.yaw - dx * 0.0021, -YAW_LIMIT, YAW_LIMIT);
      view.pitch = THREE.MathUtils.clamp(view.pitch - dy * 0.0021, -PITCH_LIMIT, PITCH_LIMIT);
    },
    lookAt(direction) {
      Object.assign(view, LOOK_PRESETS[direction]);
    },
    resetLook() {
      Object.assign(view, LOOK_PRESETS.front);
    },
    pickControl(clientX, clientY) {
      const bounds = canvas.getBoundingClientRect();
      mouse.set((clientX - bounds.left) / bounds.width * 2 - 1, 1 - (clientY - bounds.top) / bounds.height * 2);
      ray.setFromCamera(mouse, camera);
      return ray.intersectObjects(elevator.hitAreas, false)[0]?.object.userData.direction;
    },
    showExit(show) {
      stage.exitGlow.visible = show;
      stage.exitDoor.visible = !show;
      stage.exitLight.intensity = show ? 64 : 0;
      scene.fog.color.setHex(show ? 0x847964 : 0x15231e);
      scene.fog.density = show ? 0.039 : 0.049;
    },
    render(game, traveling, fault) {
      const time = traveling ? game.phaseElapsed : 0;
      const movement = traveling && !reduceMotion.matches ? Math.sin(Math.PI * time) : 0;
      const direction = game.direction === 'up' ? 1 : -1;
      camera.position.y = EYE_HEIGHT + movement * (direction * 0.012 + Math.sin(time * 39) * 0.004);
      camera.rotation.set(LEVEL_PITCH + view.pitch, view.yaw, movement * Math.sin(time * 24) * 0.0015);
      elevator.setDoor(game.doorOpen);
      elevator.setDisplay(game.floor, game.direction, fault);
      renderer.render(scene, camera);
    },
  };
}
