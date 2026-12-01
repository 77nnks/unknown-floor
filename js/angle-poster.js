import { canvasTexture } from './textures.js';

function reversePrint() {
  return canvasTexture(320, 460, (ctx, width, height) => {
    ctx.fillStyle = '#2f1717';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#b98a68';
    ctx.lineWidth = 2;
    ctx.strokeRect(17, 17, width - 34, height - 34);
    ctx.fillStyle = '#c14c35';
    ctx.fillRect(18, 28, width - 36, 87);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4dec1';
    ctx.font = 'bold 55px "Yu Gothic", sans-serif';
    ctx.fillText('ここにいる', width / 2, 90);
    ctx.font = 'bold 22px monospace';
    ctx.fillText('STILL HERE', width / 2, 147);

    ctx.strokeStyle = '#d3b694';
    ctx.lineWidth = 4;
    for (const [x, y, frameWidth, frameHeight] of [[55, 179, 210, 209], [89, 205, 142, 155], [122, 230, 76, 104]]) {
      ctx.strokeRect(x, y, frameWidth, frameHeight);
    }
    for (const [x, y] of [[55, 179], [265, 179], [55, 388], [265, 388]]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x < 160 ? 122 : 198, y < 280 ? 230 : 334);
      ctx.stroke();
    }
    ctx.fillStyle = '#cd6449';
    ctx.beginPath();
    ctx.arc(160, 269, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(148, 280, 24, 37);
    ctx.fillStyle = '#d6b998';
    ctx.fillRect(55, 409, 210, 2);
  }).texture;
}

export function buildAnglePoster(face) {
  const visiblePrint = face.material;
  const anglePrint = visiblePrint.clone();
  const altered = reversePrint();
  anglePrint.customProgramCacheKey = () => 'angle-poster-print';
  anglePrint.onBeforeCompile = shader => {
    shader.uniforms.alternatePrint = { value: altered };
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      vec3 towardCamera = normalize(-modelViewMatrix[3].xyz);
      posterIncidence = dot(normalize(normalMatrix * vec3(0.0, 0.0, 1.0)), towardCamera);
    `).replace('#include <common>', '#include <common>\nvarying float posterIncidence;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      uniform sampler2D alternatePrint;
      varying float posterIncidence;
    `).replace('#include <map_fragment>', `
      #include <map_fragment>
      float slat = fract(vMapUv.x * 38.0);
      float incidence = posterIncidence + (slat - 0.5) * 0.011;
      float strength = 1.0 - smoothstep(0.284, 0.326, incidence);
      diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(alternatePrint, vMapUv).rgb, strength);
    `);
  };

  return {
    aim({ yaw }) {
      face.material = yaw < -0.14 ? anglePrint : visiblePrint;
    },
  };
}
