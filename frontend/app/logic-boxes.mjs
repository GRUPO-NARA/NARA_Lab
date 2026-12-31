import { panelFontSize } from './logic-model.mjs';

/** Caixas e placas desenhadas no canvas das salas; os contornos vêm em porcentagem da cena. */
const shade = (hex, factor) => `rgb(${[1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * factor))).join(', ')})`;

export function trace(ctx, scene, points) { ctx.beginPath(); points.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x * scene.width / 100, p.y * scene.height / 100)); ctx.closePath(); }

/** Texto sobre uma superfície inclinada (plane) de tamanho size, sem passar da largura. */
export function drawSign(ctx, plane, size, text, background, max, ink = '#211b14') {
  ctx.save(); ctx.transform(...plane); ctx.fillStyle = background; ctx.fillRect(0, 0, size.width, size.height); ctx.fillStyle = ink;
  ctx.font = `700 ${panelFontSize(text, size.width * .88, max)}px Arial, Helvetica, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, size.width / 2, size.height / 2 + 1); ctx.restore();
}

/** Volume de três faces, sem etiqueta. */
export function drawBlock(ctx, scene, area, color) {
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#211b14'; ctx.lineWidth = 3.5;
  for (const [face, factor] of [['front', .92], ['side', .72], ['top', 1.12]]) { trace(ctx, scene, area[face]); ctx.fillStyle = shade(color, factor); ctx.fill(); ctx.stroke(); }
}

export function drawBox(ctx, scene, area, color, text, max) {
  drawBlock(ctx, scene, area, color);
  drawSign(ctx, area.label, scene.label, text, '#fff', max);
}
