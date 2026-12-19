'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sceneTime } from './room-motion.mjs';
import { bootPathPoint } from './boot-scene.mjs';
import { bridgeScene as scene, bridgeFrame, bridgeDuration } from './api-bridge-scene.mjs';

export default function ApiBridgeRoom({ person, step, playback }) {
  const canvas = useRef(null), bubble = useRef(null), viewport = useRef(null);
  const [images, setImages] = useState(null), [error, setError] = useState(false);
  useEffect(() => {
    let alive = true; setImages(null); setError(false);
    Promise.all(['/scenarios/api/casa-cct.webp', '/scenarios/api/ponte-completa.webp', `/scenarios/people/${person.id}.webp`].map(async src => { const img = new Image(); img.src = src; await img.decode(); return img; }))
      .then(list => { if (alive) setImages(list); }).catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [person.id]);
  useLayoutEffect(() => {
    if (!images) return;
    const ctx = canvas.current.getContext('2d'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    const draw = () => {
      const elapsed = sceneTime(playback.cursor.clock);
      const state = bridgeFrame(step, elapsed, playback.cursor.animate && !reduced.matches);
      ctx.clearRect(0, 0, scene.width, scene.height); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(images[0], 0, 0, scene.width, scene.height);
      // Só o trecho da ponte é revelado; construções e caminhos mantêm suas coordenadas.
      if (state.segments > 0) {
        ctx.save(); ctx.beginPath(); ctx.rect(580, 455, 470 * state.segments / 3, 220); ctx.clip();
        ctx.drawImage(images[1], 0, 0, scene.width, scene.height); ctx.restore();
      }
      ctx.drawImage(images[2], scene.student.x - 105, scene.student.y - 210, 210, 210);
      if (state.envelope) {
        const path = [{ x: 490, y: 555 }, { x: 600, y: 535 }, { x: 1030, y: 535 }, { x: 1260, y: 490 }];
        const point = bootPathPoint(state.envelope.direction === 'response' ? [...path].reverse() : path, state.progress);
        ctx.fillStyle = state.envelope.direction === 'response' ? '#e9f3dc' : '#fff5d9';
        ctx.strokeStyle = '#70532c'; ctx.lineWidth = 3; ctx.fillRect(point.x - 22, point.y - 15, 44, 30); ctx.strokeRect(point.x - 22, point.y - 15, 44, 30);
        ctx.beginPath(); ctx.moveTo(point.x - 22, point.y - 15); ctx.lineTo(point.x, point.y + 2); ctx.lineTo(point.x + 22, point.y - 15); ctx.stroke();
      }
      if (bubble.current) bubble.current.hidden = !state.speaking;
      if (playback.playing && !document.hidden && !reduced.matches && elapsed < bridgeDuration(step)) frame = requestAnimationFrame(draw);
    };
    const refresh = () => { cancelAnimationFrame(frame); draw(); };
    const resize = new ResizeObserver(refresh); resize.observe(canvas.current);
    refresh(); reduced.addEventListener('change', refresh); document.addEventListener('visibilitychange', refresh);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); reduced.removeEventListener('change', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [images, step, playback.cursor, playback.playing]);
  useLayoutEffect(() => {
    const focus = step?.actor === 'cct' ? .75 : step?.actor === 'bridge' ? .48 : .25;
    const box = viewport.current; box.scrollLeft = Math.max(0, box.scrollWidth * focus - box.clientWidth / 2);
  }, [step]);
  const actor = step?.actor || 'student';
  return <>
    <div className="api-bridge-viewport" ref={viewport} tabIndex={0} role="region" aria-label="Casa, ponte da API e CCT; deslize para explorar no celular">
      <div className="api-bridge-room">
        <canvas ref={canvas} width={scene.width} height={scene.height} role="img" aria-label="Um estudante diante da casa; envelopes atravessam a ponte em construção até o CCT" />
        <div ref={bubble} className={`api-bridge-speech actor-${actor}`} aria-live="polite" aria-atomic="true"><strong>{actor === 'student' ? person.name : actor === 'cct' ? 'CCT · backend' : 'Ponte · contrato da API'}</strong><span>{step?.dialogue || 'Preciso saber a sala e o horário da minha aula. Vamos consultar a API?'}</span></div>
      </div>
    </div>
    <p className="api-bridge-note">A ponte representa a interface de comunicação. Quem atravessa são as mensagens; {person.name} permanece em casa. No celular, deslize para explorar.</p>
    {error && <p role="alert" className="school-message school-error">Não foi possível carregar o cenário. Recarregue a página.</p>}
  </>;
}
