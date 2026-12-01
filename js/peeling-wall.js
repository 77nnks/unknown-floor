import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { canvasTexture, seededRandom, signTexture } from './textures.js';

const WIDTH = 1.10;
const HEIGHT = 0.90;
const CENTER_Y = 1.62;
const CENTER_Z = -2.045;

function undercoat() {
  return canvasTexture(256, 224, (ctx, width, height) => {
    ctx.fillStyle = '#526658';
    ctx.fillRect(0, 0, width, height);
    const random = seededRandom(9103);
    for (let index = 0; index < 1350; index += 1) {
      ctx.fillStyle = index % 4 === 0 ? '#182c2285' : '#d7d5a82d';
      ctx.fillRect(random() * width, random() * height, random() * 4 + 0.7, random() * 3 + 1);
    }
    ctx.fillStyle = '#283d32';
    ctx.fillRect(0, 13, width, 2);
    ctx.fillRect(0, 195, width, 2);
    ctx.fillStyle = '#798877';
    ctx.fillRect(0, 15, width, 3);
    ctx.fillRect(0, 197, width, 3);
  }).texture;
}

export function buildPeelingWall(hall, wallWidth, wallHeight, wallDepth, plaster) {
  const group = place(hall, new THREE.Group(), -wallWidth / 2 + 0.006, CENTER_Y, CENTER_Z);
  group.rotation.y = Math.PI / 2;
  const under = standard(0xc0c7ab, { map: undercoat(), roughness: 0.79 });
  plane(group, under, WIDTH, HEIGHT, 0, 0, 0);
  const paint = signTexture('閉鎖区画', 'NO ACCESS', '#d1bf9c', '#39584a');
  plane(group, standard(0xdbd9ba, { map: paint }), 0.40, 0.168, -0.331, 0.128, 0.002);
  const rail = place(group, new THREE.Group(), -0.37, -0.242, 0.015);
  const metal = standard(0x6d7d6a, { metalness: 0.38, roughness: 0.47 });
  box(rail, metal, 0.29, 0.056, 0.025, 0, 0, 0);
  for (const x of [-0.106, 0.106]) box(rail, metal, 0.027, 0.131, 0.018, x, 0, 0.009);

  const face = plaster.clone();
  face.map = plaster.map.clone();
  face.map.repeat.set(plaster.map.repeat.x * WIDTH / wallDepth, HEIGHT / wallHeight);
  face.map.offset.set(plaster.map.repeat.x * -(CENTER_Z + WIDTH / 2) / wallDepth, (CENTER_Y - HEIGHT / 2) / wallHeight);
  face.map.needsUpdate = true;
  face.side = THREE.DoubleSide;
  face.customProgramCacheKey = () => 'paper-backing';
  face.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (!gl_FrontFacing) diffuseColor.rgb *= vec3(0.52, 0.39, 0.26);
    `);
  };
  const mesh = place(group, new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, HEIGHT, 36, 14), face), 0, 0, 0.008);
  mesh.frustumCulled = false;
  const vertices = mesh.geometry.attributes.position;
  vertices.setUsage(THREE.DynamicDrawUsage);
  mesh.geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  const flat = vertices.array.slice();
  let current = -1;

  function setCurl(amount) {
    if (current === amount) return;
    current = amount;
    group.visible = amount > 0;
    rail.visible = amount > 0.86;
    if (!group.visible) return;
    const curlStart = WIDTH * (0.5 - 0.73 * amount);
    const radius = 0.164 + (1 - amount) * 0.085;
    for (let index = 0; index < vertices.count; index += 1) {
      const x = -flat[index * 3];
      const y = flat[index * 3 + 1];
      const arc = Math.max(0, x - curlStart) / radius;
      const bend = Math.min(x, curlStart) + radius * Math.sin(arc);
      const rise = radius * (1 - Math.cos(arc));
      const loose = Math.min(1, arc / 2);
      vertices.setXYZ(index, -bend, y + 0.045 * loose * Math.sin(6 * y), rise * (1 + 0.12 * Math.cos(7 * y)));
    }
    vertices.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }

  setCurl(0);
  return { group, setCurl };
}
