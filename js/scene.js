import * as THREE from '../vendor/three/three.module.js';
import { buildElevator } from './elevator.js';
import { buildHall } from './stage.js';

const EYE_HEIGHT = 1.65;
const LEVEL_PITCH = -0.004;
const REST_POSITION = 2.87;
const YAW_LIMIT = THREE.MathUtils.degToRad(35);
const PITCH_LIMIT = THREE.MathUtils.degToRad(20);

export function createScene(canvas) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101713);
  scene.fog = new THREE.FogExp2(0x15231e, 0.049);
  const camera = new THREE.PerspectiveCamera(65, 1, 0.055, 48);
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
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = 0;
  let pitch = 0;
  let filmOffset = 0;

  function projection() {
    camera.filmOffset = filmOffset;
    camera.updateProjectionMatrix();
  }

  return {
    stage,
    elevator,
    resize() {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      projection();
    },
    layout(screen) {
      const offset = { title: -5.35, catalog: -12.0 }[screen] ?? 0;
      if (offset === filmOffset) return;
      filmOffset = offset;
      projection();
    },
    look(dx, dy) {
      yaw = THREE.MathUtils.clamp(yaw - dx * 0.0021, -YAW_LIMIT, YAW_LIMIT);
      pitch = THREE.MathUtils.clamp(pitch - dy * 0.0021, -PITCH_LIMIT, PITCH_LIMIT);
    },
    resetLook() {
      yaw = 0;
      pitch = 0;
    },
    pickControl(clientX, clientY) {
      const bounds = canvas.getBoundingClientRect();
      mouse.set((clientX - bounds.left) / bounds.width * 2 - 1, 1 - (clientY - bounds.top) / bounds.height * 2);
      ray.setFromCamera(mouse, camera);
      return ray.intersectObjects(elevator.hitAreas, false)[0]?.object.userData.direction;
    },
    showExit(show) {
      stage.exitGlow.visible = show;
      stage.exitLight.intensity = show ? 64 : 0;
      scene.fog.color.setHex(show ? 0x779477 : 0x15231e);
      scene.fog.density = show ? 0.039 : 0.049;
    },
    render(game, traveling, fault) {
      const time = traveling ? game.phaseElapsed : 0;
      const movement = traveling && !reduceMotion.matches ? Math.sin(Math.PI * time) : 0;
      const direction = game.direction === 'up' ? 1 : -1;
      camera.position.y = EYE_HEIGHT + movement * (direction * 0.012 + Math.sin(time * 39) * 0.004);
      camera.rotation.set(LEVEL_PITCH + pitch, yaw, movement * Math.sin(time * 24) * 0.0015);
      elevator.setDoor(game.doorOpen);
      elevator.setDisplay(game.floor, game.direction, fault);
      renderer.render(scene, camera);
    },
  };
}
