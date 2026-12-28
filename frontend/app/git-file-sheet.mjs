/** Folha nas mãos da pessoa: o nome do arquivo e, na faixa colorida, a situação dele para o Git. Nada fica acima da cabeça, para não cobrir o que está atrás. */
export const fileSheet = (name, text, color) => (ctx, x, y) => {
  const half = 78, top = y - 134;
  ctx.fillStyle = '#fffdf8'; ctx.strokeStyle = '#211b14'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - half, top, half * 2, 74, 7); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - half, top + 38, half * 2, 36, [0, 0, 7, 7]); ctx.fill();
  ctx.beginPath(); ctx.roundRect(x - half, top, half * 2, 74, 7); ctx.moveTo(x - half, top + 38); ctx.lineTo(x + half, top + 38); ctx.stroke();
  ctx.fillStyle = '#211b14'; ctx.font = '700 25px Arial, Helvetica, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, x, top + 20); ctx.fillText(text, x, top + 57);
};
