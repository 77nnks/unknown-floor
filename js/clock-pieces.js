import * as THREE from '../vendor/three/three.module.js';
import { box, place, plane, standard } from './geometry.js';
import { canvasTexture } from './textures.js';

export function buildClockPieces(clock, assembled, hands, trim) {
  const group = place(clock, new THREE.Group(), 0, 0, 0);
  const dark = standard(0x292f29, { roughness: 0.63 });
  const plate = standard(0x4d544a, { metalness: 0.30, roughness: 0.51 });
  const brass = standard(0x947454, { metalness: 0.45, roughness: 0.50 });
  place(group, new THREE.Mesh(new THREE.CircleGeometry(0.218, 40), dark), 0, 0, 0.018);
  const rim = place(group, new THREE.Mesh(new THREE.TorusGeometry(0.241, 0.025, 9, 42), trim), 0, 0, 0.039);
  const hub = place(group, new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.023, 0.11, 12), brass), 0, 0, 0.08);
  hub.rotation.x = Math.PI / 2;
  const isolatedHands = hands.map(hand => {
    const node = hand.clone();
    group.add(node);
    return { node, angle: hand.rotation.z, depth: hand.position.z };
  });

  const glyphs = canvasTexture(768, 64, ctx => {
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ede4c8';
    for (let index = 0; index < 12; index += 1) ctx.fillText(String(index + 1), index * 64 + 32, 34);
  }).texture;
  const lettering = new THREE.MeshBasicMaterial({ map: glyphs, transparent: true, depthWrite: false, toneMapped: false });
  const numerals = Array.from({ length: 12 }, (_, index) => {
    const angle = Math.PI / 2 - (index + 1) * Math.PI / 6;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const tile = place(group, new THREE.Group(), 0.189 * x, 0.189 * y, 0.076);
    const width = index > 8 ? 0.091 : 0.072;
    box(tile, plate, width, 0.078, 0.023, 0, 0, 0);
    const label = plane(tile, lettering, width - 0.003, 0.071, 0, 0, 0.012);
    const uv = label.geometry.attributes.uv;
    for (let vertex = 0; vertex < uv.count; vertex += 1) uv.setX(vertex, (uv.getX(vertex) + index) / 12);
    return { tile, angle, x, y };
  });

  function setSpread(amount) {
    assembled.visible = amount < 0.14;
    group.visible = !assembled.visible;
    if (!group.visible) return;
    rim.position.z = 0.039 + amount * 0.137;
    rim.rotation.y = amount * -0.17;
    hub.position.z = 0.08 + amount * 0.44;
    for (const [index, { tile, angle, x, y }] of numerals.entries()) {
      const radius = 0.189 + amount * (0.117 + 0.024 * Math.cos(angle * 3.1));
      tile.position.set(x * radius, y * radius, 0.076 + amount * (0.19 + 0.16 * (index % 3)));
      tile.rotation.set(amount * x * 0.3, amount * (-0.72 + y * 0.19), amount * Math.sin(angle * 2.3) * 0.32);
    }
    for (const [index, { node, angle, depth }] of isolatedHands.entries()) {
      node.position.z = depth + amount * (0.32 + index * 0.09);
      node.rotation.x = amount * (0.13 + 0.089 * index);
      node.rotation.z = angle + amount * (index - 1) * 0.43;
    }
  }

  setSpread(0);
  return { setSpread };
}
