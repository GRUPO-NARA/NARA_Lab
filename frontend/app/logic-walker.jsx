'use client';

import { useEffect, useRef, useState } from 'react';
import { sceneTime } from './room-motion.mjs';
import { walkFrame } from './logic-walk.mjs';

/**
 * Onde separar as pernas de cada desenho, em pixels da arte de 300 × 300: quadril, limites externos das pernas,
 * coluna entre as pernas, coluna entre os sapatos e altura em que os sapatos se encostam. O que fica ao lado das
 * pernas (o cachorro da Ana Elisa e o gato do Carlos Vinícius) acompanha o dono sem passada. Para outra pessoa andar, meça o desenho e acrescente aqui.
 */
const legs = {
  'pedro-mary': { hip: 222, left: 105, right: 192, split: 145, shoe: 148, shoeTop: 277 },
  'ana-elisa': { hip: 222, left: 113, right: 177, split: 144, shoe: 149, shoeTop: 280 },
  'carlos-vinicius': { hip: 222, left: 110, right: 185, split: 146, shoe: 148, shoeTop: 279 },
  gilberto: { hip: 222, left: 110, right: 188, split: 146, shoe: 149, shoeTop: 280 },
  'maria-eduarda': { hip: 222, left: 111, right: 181, split: 143, shoe: 148, shoeTop: 279 },
  'bruno-raphael': { hip: 222, left: 108, right: 190, split: 146, shoe: 148, shoeTop: 277 },
  andre: { hip: 222, left: 111, right: 186, split: 145, shoe: 148, shoeTop: 278 },
  'pedro-fernandes': { hip: 222, left: 106, right: 183, split: 138, shoe: 138, shoeTop: 278 }
};
const art = 300, size = 284, overlap = 6;

/** Recorta uma perna em uma imagem própria; as duas se encaixam sem levar pedaço do sapato vizinho. */
function cutLeg(image, { hip, left, right, split, shoe, shoeTop }, front) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = art;
  const ctx = canvas.getContext('2d'), top = hip - overlap, outer = front ? right : left;
  ctx.beginPath(); ctx.moveTo(outer, top);
  for (const point of [[split, top], [split, shoeTop], [shoe, shoeTop], [shoe, art], [outer, art]]) ctx.lineTo(...point);
  ctx.clip(); ctx.drawImage(image, 0, 0, art, art); return canvas;
}

async function loadPerson(name) {
  // Robôs vêm da arte das salas, com os pés em outra altura, e andam aos saltinhos, sem separar as pernas.
  if (name.startsWith('robo-')) { const image = new Image(); image.src = `/scenarios/logic/${name}.webp`; await image.decode(); return { image, foot: .88 }; }
  const image = new Image(); image.src = `/scenarios/people/${name}.webp`; await image.decode();
  return { image, ...legs[name], back: cutLeg(image, legs[name], false), front: cutLeg(image, legs[name], true) };
}

function drawBadge(ctx, x, y, number) {
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#211b14'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x - 19, y - 22, 38, 46, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f3a400'; ctx.fillRect(x - 17, y - 20, 34, 9);
  ctx.fillStyle = '#211b14'; ctx.font = '700 27px Arial, Helvetica, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(number, x, y + 7);
}

/** Caixa nas mãos de quem carrega uma peça. */
function drawCarry(ctx, x, y, { label, color }) {
  ctx.strokeStyle = '#211b14'; ctx.lineWidth = 3; ctx.fillStyle = color; ctx.beginPath(); const half = label.length > 7 ? 62 : 44; ctx.roundRect(x - half, y - 30, half * 2, 62, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillRect(x - half + 6, y - 12, half * 2 - 12, 27);
  ctx.fillStyle = '#211b14'; ctx.font = `700 ${label.length > 9 ? 18 : 21}px Arial, Helvetica, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y + 2);
}

function drawPerson(ctx, scene, parts, frame, { flip, badge, carry, above }) {
  const { image, hip, left, right, back, front, foot = .965 } = parts, { stride } = frame, scale = size / art, x = frame.x * scene.width / 100, y = frame.y * scene.height / 100;
  ctx.save(); ctx.globalAlpha = frame.alpha ?? 1; ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(33, 27, 20, .22)'; ctx.beginPath(); ctx.ellipse(0, 0, 62, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(flip ? -scale : scale, scale); ctx.translate(-art * .49, -art * foot);
  if (!back) ctx.drawImage(image, 0, -Math.abs(stride) * 12, art, art);
  else if (!stride) ctx.drawImage(image, 0, 0, art, art);
  else {
    ctx.translate(0, -Math.abs(stride) * 4);
    const swings = [[back, stride], [front, -stride]].sort((a, b) => b[1] - a[1]);
    for (const [leg, swing] of swings) {
      ctx.save(); ctx.translate(0, hip - overlap); ctx.transform(1, 0, swing * .32, 1 - Math.max(0, swing) * .14, 0, 0);
      ctx.drawImage(leg, 0, -(hip - overlap)); ctx.restore();
    }
    ctx.drawImage(image, 0, 0, art, hip, 0, 0, art, hip);
    for (const [from, to] of [[0, left], [right, art]]) ctx.drawImage(image, from, hip, to - from, art - hip, from, hip, to - from, art - hip);
  }
  ctx.restore();
  if (badge != null) drawBadge(ctx, x, y - 118 - Math.abs(stride) * 4, badge);
  if (carry) drawCarry(ctx, x, y - 100 - Math.abs(stride) * 4, carry);
  above?.(ctx, x, y - Math.abs(stride) * 12);
  ctx.restore();
}

/** Quem entra surge na porta; quem sai some nela. O resto do caminho é visível por inteiro. */
function visibility(walk, frame, elapsed) {
  const share = Math.hypot(walk.to.x - walk.from.x, walk.to.y - walk.from.y) || 1, near = point => Math.hypot(frame.x - point.x, frame.y - point.y) / share;
  if (walk.arrives) return elapsed <= (walk.delay || 0) ? 0 : Math.min(1, near(walk.from) / .1);
  if (walk.leaves) return frame.done ? 0 : Math.min(1, near(walk.to) / .1);
  return 1;
}

/**
 * Pessoas que andam seguindo o relógio da etapa: pausar congela, a velocidade muda o passo e navegar com os botões
 * (animate falso) mostra direto a posição final, assim como a preferência por menos movimento.
 * Cada item de people traz person, from, to e, se preciso, delay, flip, badge, receiving, arrives, leaves e carry, com a
 * caixa levada antes e depois da chegada; above desenha o que acompanha a pessoa por cima dela. paintBack desenha o que muda atrás das pessoas e recebe se a primeira já chegou.
 */
export default function LogicWalker({ scene, people, motion, paintBack }) {
  const canvas = useRef(null), [loaded, setLoaded] = useState({}), { clock, playing, animate } = motion;
  const names = [...new Set(people.map(p => p.person))].sort().join(',');
  useEffect(() => {
    let mounted = true;
    for (const name of names.split(',').filter(Boolean)) loadPerson(name).then(parts => { if (mounted) setLoaded(all => all[name] ? all : { ...all, [name]: parts }); }).catch(() => {});
    return () => { mounted = false; };
  }, [names]);
  useEffect(() => {
    if (!names.split(',').filter(Boolean).every(name => loaded[name])) return;
    const node = canvas.current, ctx = node.getContext('2d'); let request;
    const still = !animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const paint = () => {
      const time = still ? Infinity : sceneTime(clock);
      const walks = people.map(walk => { const frame = walkFrame(scene, walk.from, walk.to, time, walk.delay); frame.alpha = visibility(walk, frame, time); return { walk, frame }; });
      ctx.clearRect(0, 0, scene.width, scene.height);
      paintBack?.(ctx, walks[0]?.frame.done);
      // O crachá sai da impressora e desliza enquanto a pessoa caminha até a ponta da esteira.
      for (const { walk, frame } of walks) if (walk.receiving && !frame.done) {
        const [start, end] = scene.belt, part = Math.min(1, Math.max(0, 1 - Math.hypot(walk.to.x - frame.x, walk.to.y - frame.y) / Math.hypot(walk.to.x - walk.from.x, walk.to.y - walk.from.y)));
        drawBadge(ctx, (start.x + (end.x - start.x) * part) * scene.width / 100, (start.y + (end.y - start.y) * part) * scene.height / 100 - 22, walk.badge);
      }
      // Quem está mais ao fundo é desenhado antes.
      for (const { walk, frame } of [...walks].sort((a, b) => a.frame.y - b.frame.y)) if (frame.alpha) drawPerson(ctx, scene, loaded[walk.person], frame, { flip: walk.flip, above: walk.above, badge: walk.receiving && !frame.done ? null : walk.badge, carry: frame.done || (walk.leaves && frame.moving) ? walk.carry?.after : walk.carry?.before });
      node.dataset.x = walks.map(({ frame }) => frame.x.toFixed(2)).join(' '); node.dataset.moving = walks.some(({ frame }) => frame.moving);
      if (playing && walks.some(({ frame }) => !frame.done)) request = requestAnimationFrame(paint);
    };
    paint(); return () => cancelAnimationFrame(request);
  }, [scene, loaded, names, people, paintBack, clock, playing, animate]);
  return <canvas ref={canvas} className="logic-walker" width={scene.width} height={scene.height} aria-hidden="true" />;
}
