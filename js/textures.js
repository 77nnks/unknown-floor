import * as THREE from '../vendor/three/three.module.js';

export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function canvasTexture(width, height, paint, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 4;
  }
  function redraw(...args) {
    paint(context, width, height, ...args);
    texture.needsUpdate = true;
  }
  redraw();
  return { texture, redraw };
}

function speckle(ctx, width, height, seed, count, stretch = 1) {
  const random = seededRandom(seed);
  for (let index = 0; index < count; index += 1) {
    const alpha = (0.02 + random() * 0.11).toFixed(3);
    ctx.fillStyle = random() < 0.6 ? 'rgba(10,14,11,' + alpha + ')' : 'rgba(244,245,227,' + alpha + ')';
    ctx.fillRect(random() * width, random() * height, 0.4 + random() * 2.2, (0.4 + random() * 1.8) * stretch);
  }
}

export function brushedMetal() {
  return canvasTexture(256, 512, (ctx, width, height) => {
    const random = seededRandom(481);
    const sheen = ctx.createLinearGradient(0, 0, width, 0);
    sheen.addColorStop(0, '#565b58');
    sheen.addColorStop(0.16, '#757c77');
    sheen.addColorStop(0.48, '#626967');
    sheen.addColorStop(0.81, '#8a918b');
    sheen.addColorStop(1, '#676d69');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);
    speckle(ctx, width, height, 791, 4300, 5);

    for (let index = 0; index < 55; index += 1) {
      const x = random() * width;
      const y = random() * height;
      ctx.fillStyle = index % 2 ? '#333a341c' : '#b2bab021';
      ctx.fillRect(x, y, 0.65, 12 + random() * 44);
    }
  }).texture;
}

export function brushedMetalNormal() {
  const { texture } = canvasTexture(128, 256, (ctx, width, height) => {
    const image = ctx.createImageData(width, height);
    const random = seededRandom(577);
    const ridges = Array.from({ length: width }, () => (random() - 0.5) * 0.26);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const scratch = ridges[x] * (0.61 + 0.28 * Math.sin(x * 0.39 + y * 0.063));
        const normalX = scratch + 0.045 * Math.sin(x * 0.23 + y * 0.007);
        const normalY = (random() - 0.5) * 0.022;
        const strength = Math.hypot(normalX, normalY, 1);
        const index = (y * width + x) * 4;
        image.data[index] = 127.5 * (1 + normalX / strength);
        image.data[index + 1] = 127.5 * (1 + normalY / strength);
        image.data[index + 2] = 127.5 * (1 + 1 / strength);
        image.data[index + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }, 2, 2);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

export function cabinDiffuser() {
  return canvasTexture(320, 160, (ctx, width, height) => {
    const tubes = ctx.createLinearGradient(0, 0, 0, height);
    for (const [at, color] of [
      [0, '#615438'], [0.10, '#ac9870'], [0.28, '#f7e8c5'], [0.45, '#c3ad7b'],
      [0.56, '#ab976e'], [0.72, '#f2dfb2'], [0.90, '#b19a73'], [1, '#615439'],
    ]) tubes.addColorStop(at, color);
    ctx.fillStyle = tubes;
    ctx.fillRect(0, 0, width, height);
    const ends = ctx.createLinearGradient(0, 0, width, 0);
    ends.addColorStop(0, '#382d1ebb');
    ends.addColorStop(0.13, '#493b2300');
    ends.addColorStop(0.86, '#493b2300');
    ends.addColorStop(1, '#382d1ebb');
    ctx.fillStyle = ends;
    ctx.fillRect(0, 0, width, height);
    for (let x = 1; x < width; x += 5) {
      ctx.fillStyle = '#463c2d29';
      ctx.fillRect(x, 0, 1, height);
      ctx.fillStyle = '#faf2d644';
      ctx.fillRect(x + 1, 0, 1, height);
    }
  }).texture;
}

export function plaster() {
  return canvasTexture(256, 512, (ctx, width, height) => {
    const grime = ctx.createLinearGradient(0, 0, 0, height);
    grime.addColorStop(0, '#b6bab0');
    grime.addColorStop(0.28, '#c9ccc0');
    grime.addColorStop(0.72, '#b9bdb1');
    grime.addColorStop(1, '#858b7d');
    ctx.fillStyle = grime;
    ctx.fillRect(0, 0, width, height);
    const random = seededRandom(755);
    for (let index = 0; index < 190; index += 1) {
      ctx.fillStyle = index % 2 ? '#404c3f09' : '#f4f4dd12';
      ctx.fillRect(random() * width, random() * height, 5 + random() * 32, 1 + random() * 61);
    }
    speckle(ctx, width, height, 391, 9000);
  }, 9, 1).texture;
}

export function terrazzo() {
  const { texture: map } = canvasTexture(512, 512, (ctx, width, height) => {
    const random = seededRandom(299);
    const tileSize = width / 4;
    ctx.fillStyle = '#3e4843';
    ctx.fillRect(0, 0, width, height);
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        const x = tileSize * column;
        const y = tileSize * row;
        const shade = 105 + Math.floor(random() * 14);
        ctx.fillStyle = 'rgb(' + shade + ',' + (shade + 6) + ',' + (shade + 1) + ')';
        ctx.fillRect(x + 1.6, y + 1.6, tileSize - 3.2, tileSize - 3.2);
        ctx.fillStyle = '#d1d6c63a';
        ctx.fillRect(x + 1.6, y + 1.6, tileSize - 3.2, 1.4);
      }
    }
    speckle(ctx, width, height, 683, 21000);
  }, 1, 5);
  const { texture: normalMap } = canvasTexture(512, 512, (ctx, width, height) => {
    const field = ctx.createImageData(width, height);
    const elevations = new Float32Array(width * height);
    const random = seededRandom(9430);
    const tile = width / 4;
    for (let y = 0; y < height; y += 1) {
      const localY = y % tile;
      for (let x = 0; x < width; x += 1) {
        const localX = x % tile;
        const edge = Math.min(localX, tile - localX, localY, tile - localY);
        const surface = THREE.MathUtils.smoothstep(edge, 1.3, 5.2);
        elevations[y * width + x] = surface * (1 + (random() - 0.5) * 0.036);
      }
    }
    for (let y = 0; y < height; y += 1) {
      const row = y * width;
      const north = ((y + height - 1) % height) * width;
      const south = ((y + 1) % height) * width;
      for (let x = 0; x < width; x += 1) {
        const west = row + (x + width - 1) % width;
        const east = row + (x + 1) % width;
        const slopeX = (elevations[west] - elevations[east]) * 0.64;
        const slopeY = (elevations[south + x] - elevations[north + x]) * 0.61;
        const normalLength = Math.hypot(slopeX, slopeY, 1);
        const pixel = (row + x) * 4;
        field.data[pixel] = 127.5 * (1 + slopeX / normalLength);
        field.data[pixel + 1] = 127.5 * (1 + slopeY / normalLength);
        field.data[pixel + 2] = 127.5 * (1 + 1 / normalLength);
        field.data[pixel + 3] = 255;
      }
    }
    ctx.putImageData(field, 0, 0);
  }, 1, 5);
  normalMap.colorSpace = THREE.NoColorSpace;
  return { map, normalMap };
}

export function radialTexture(colors) {
  return canvasTexture(128, 128, (ctx, width, height) => {
    const center = width / 2;
    const glow = ctx.createRadialGradient(center, center, 0, center, center, center);
    colors.forEach(([stop, color]) => glow.addColorStop(stop, color));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }).texture;
}

export function fixtureReflection() {
  return canvasTexture(256, 256, ctx => {
    for (const [y, xRadius, yRadius, alpha] of [[128, 126, 99, '35'], [108, 106, 32, 'a8'], [149, 106, 32, '91']]) {
      ctx.save();
      ctx.translate(128, y);
      ctx.scale(xRadius, yRadius);
      const shine = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      shine.addColorStop(0, '#e1f1df' + alpha);
      shine.addColorStop(1, '#a3c4b000');
      ctx.fillStyle = shine;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  }).texture;
}

export function wallShadow() {
  return canvasTexture(64, 8, (ctx, width, height) => {
    const falloff = ctx.createLinearGradient(0, 0, width, 0);
    falloff.addColorStop(0, '#0a1512b8');
    falloff.addColorStop(0.27, '#101c174d');
    falloff.addColorStop(1, '#101c1700');
    ctx.fillStyle = falloff;
    ctx.fillRect(0, 0, width, height);
  }).texture;
}

export function officePoster() {
  return canvasTexture(384, 544, (ctx, width, height) => {
    ctx.fillStyle = '#dcd5ba';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#484f43';
    ctx.fillRect(34, 36, 316, 4);
    ctx.font = '700 20px "Yu Gothic", sans-serif';
    ctx.fillText('館内設備管理', 35, 77);
    ctx.font = '850 48px "Yu Gothic", sans-serif';
    ctx.fillText('安全点検', 31, 146);
    ctx.font = 'bold 15px monospace';
    ctx.fillText('BUILDING SAFETY NOTICE', 37, 184);

    ctx.fillStyle = '#a54f35';
    ctx.fillRect(34, 221, 316, 154);
    ctx.fillStyle = '#e1d7b8';
    ctx.beginPath();
    ctx.moveTo(192, 245);
    ctx.lineTo(247, 350);
    ctx.lineTo(137, 350);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a54f35';
    ctx.fillRect(188, 278, 8, 40);
    ctx.fillRect(188, 326, 8, 8);

    ctx.fillStyle = '#615f4e';
    ctx.font = 'bold 17px "Yu Gothic", sans-serif';
    ctx.fillText('避難経路を確認してください', 35, 414);
    for (const [index, length] of [310, 286, 295, 187].entries()) {
      ctx.fillRect(36, 439 + 13 * index, length, 2);
    }
    speckle(ctx, width, height, 701, 6800);
  }).texture;
}

export function signTexture(title, subtitle, foreground = '#eee7ca', background = '#28372e') {
  return canvasTexture(512, 144, (ctx, width, height) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = foreground;
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, width - 16, height - 16);
    ctx.fillStyle = foreground;
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px "Yu Gothic", Meiryo, sans-serif';
    ctx.fillText(title, width / 2, 72, width - 30);
    ctx.font = 'bold 24px monospace';
    ctx.fillText(subtitle, width / 2, 114, width - 24);
  }).texture;
}

export function clockTexture() {
  return canvasTexture(384, 384, (ctx, width) => {
    const center = width / 2;
    ctx.fillStyle = '#d3d1ba';
    ctx.fillRect(0, 0, width, width);
    speckle(ctx, width, width, 684, 4200);
    ctx.font = '700 31px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let minute = 0; minute < 60; minute += 1) {
      const angle = minute * Math.PI / 30;
      const hour = minute % 5 === 0;
      const start = hour ? 159 : 172;
      ctx.strokeStyle = '#394138';
      ctx.lineWidth = hour ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(center + start * Math.sin(angle), center - start * Math.cos(angle));
      ctx.lineTo(center + 181 * Math.sin(angle), center - 181 * Math.cos(angle));
      ctx.stroke();
      if (hour) {
        ctx.fillStyle = '#2f3630';
        ctx.fillText(String(minute / 5 || 12), center + 124 * Math.sin(angle), center - 124 * Math.cos(angle));
      }
    }
  }).texture;
}

const SEGMENTS = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
const STROKES = {
  a: [12, 8, 53, 8], b: [60, 15, 60, 53], c: [60, 67, 60, 105],
  d: [12, 112, 53, 112], e: [5, 67, 5, 105], f: [5, 15, 5, 53], g: [12, 60, 53, 60],
};

export function floorTexture() {
  return canvasTexture(448, 160, (ctx, width, height, floor = 9, direction = null, fault = false) => {
    ctx.fillStyle = '#160e0d';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#492a21';
    ctx.fillRect(2, 2, width - 4, 3);
    ctx.font = 'bold 25px monospace';
    ctx.fillStyle = '#a6796c';
    ctx.fillText('FLOOR', 28, 78);
    ctx.fillStyle = '#683d33';
    ctx.fillRect(28, 92, 72, 2);

    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const color = floor === 1 ? '#bde6b5' : fault ? '#ff513a' : '#ff7654';
    const digits = String(floor).padStart(2, '0');
    for (const [index, digit] of [...digits].entries()) {
      for (const [segment, [x1, y1, x2, y2]] of Object.entries(STROKES)) {
        const lit = SEGMENTS[Number(digit)].includes(segment);
        const x = 184 + index * 95;
        ctx.strokeStyle = lit ? color : '#51261e';
        ctx.shadowColor = color;
        ctx.shadowBlur = lit ? 13 : 0;
        ctx.beginPath();
        ctx.moveTo(x + x1, 20 + y1);
        ctx.lineTo(x + x2, 20 + y2);
        ctx.stroke();
      }
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    const arrowY = direction === 'up' ? 58 : 100;
    const baseY = direction === 'up' ? 96 : 64;
    if (direction) {
      ctx.beginPath();
      ctx.moveTo(390, arrowY);
      ctx.lineTo(368, baseY);
      ctx.lineTo(412, baseY);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(373, 78, 34, 4);
    }
  });
}
