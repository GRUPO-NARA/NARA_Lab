'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sceneTime } from './room-motion.mjs';
import { securityRooms, securityPoints, securityFrame, securityDuration } from './security-scene.mjs';

export default function SecurityRoom({ cast, step, playback }) {
  const canvas = useRef(null), bubble = useRef(null), viewport = useRef(null);
  const [images, setImages] = useState(null), [error, setError] = useState(false);
  useEffect(() => {
    let alive = true; setImages(null); setError(false);
    Promise.all(['/scenarios/security/cct.webp', '/scenarios/security/cct-portas-abertas.webp', `/scenarios/people/${cast.person.id}.webp`, `/scenarios/people/${cast.guard.id}.webp`].map(async src => { const image = new Image(); image.src = src; await image.decode(); return image; }))
      .then(list => { if (alive) setImages(list); }).catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [cast]);
  useLayoutEffect(() => {
    if (!images) return;
    const ctx = canvas.current.getContext('2d'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    const draw = () => {
      const elapsed = sceneTime(playback.cursor.clock), position = securityFrame(step, elapsed, playback.cursor.animate && !reduced.matches);
      const state = step?.state, room = securityRooms[state?.policy.target];
      ctx.clearRect(0, 0, 1774, 887); ctx.imageSmoothingEnabled = false; ctx.drawImage(images[0], 0, 0, 1774, 887);
      const open = rect => { ctx.save(); ctx.beginPath(); ctx.rect(...rect); ctx.clip(); ctx.drawImage(images[1], 0, 0, 1774, 887); ctx.restore(); };
      if (state?.turnstileOpen) open([790, 445, 115, 142]);
      if (state?.doorOpen && room) open(room.mask);
      if (state?.allowed !== null && state?.allowed !== undefined && room) {
        ctx.strokeStyle = state.allowed ? '#3c8a43' : '#c6463e'; ctx.lineWidth = 5;
        ctx.strokeRect(room.mask[0] + 6, room.mask[1] + 5, room.mask[2] - 12, room.mask[3] - 10);
      }
      const sprite = (image, point, walking = false) => {
        const lift = playback.playing && !reduced.matches && walking ? Math.abs(Math.sin(elapsed / 95)) * 2 : 0;
        ctx.drawImage(image, point.x - 83, point.y - 166 - lift, 166, 166);
      };
      sprite(images[3], securityPoints.guard); sprite(images[2], position.person, position.progress < 1);
      if (bubble.current) {
        bubble.current.hidden = !position.speaking;
        if (position.speaking) {
          const speaker = step?.actor === 'guard' ? securityPoints.guard : position.person;
          const scale = canvas.current.clientWidth / 1774;
          const width = bubble.current.offsetWidth / scale, height = bubble.current.offsetHeight / scale;
          const faces = [securityPoints.guard, position.person].map(point => ({ x: point.x - 38, y: point.y - 151, width: 76, height: 67 }));
          const candidates = [[speaker.x - width / 2, speaker.y - 186 - height], [speaker.x + 100, speaker.y - 166], [speaker.x - width - 100, speaker.y - 166], [speaker.x - width / 2, speaker.y + 20]].map(([left, top], index) => {
            const x = Math.max(16, Math.min(1774 - width - 16, left)), y = Math.max(16, Math.min(887 - height - 16, top));
            const overlap = faces.reduce((sum, face) => sum + Math.max(0, Math.min(x + width, face.x + face.width) - Math.max(x, face.x)) * Math.max(0, Math.min(y + height, face.y + face.height) - Math.max(y, face.y)), 0);
            return { x, y, score: overlap * 100 + index };
          }).sort((a, b) => a.score - b.score);
          const { x, y } = candidates[0];
          bubble.current.style.left = `${x / 1774 * 100}%`; bubble.current.style.top = `${y / 887 * 100}%`;
        }
      }
      if (playback.playing && !document.hidden && !reduced.matches && elapsed < securityDuration(step)) frame = requestAnimationFrame(draw);
    };
    const refresh = () => { cancelAnimationFrame(frame); draw(); };
    const resize = new ResizeObserver(refresh); resize.observe(canvas.current); refresh();
    reduced.addEventListener('change', refresh); document.addEventListener('visibilitychange', refresh);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); reduced.removeEventListener('change', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [images, step, playback.cursor, playback.playing]);
  useLayoutEffect(() => {
    const point = step?.actor === 'guard' ? securityPoints.guard : securityFrame(step, 0, false).person;
    const box = viewport.current; box.scrollLeft = Math.max(0, box.scrollWidth * point.x / 1774 - box.clientWidth / 2);
  }, [step]);
  return <><div className="security-viewport" ref={viewport} tabIndex={0} role="region" aria-label="Interior do CCT com portaria, sala de aula e quatro laboratórios; deslize no celular"><div className="security-room">
    <canvas ref={canvas} width={1774} height={887} role="img" aria-label="Controle de identificação na portaria e permissão nas portas dos ambientes" />
    <div className="security-speech" ref={bubble} aria-live="polite" aria-atomic="true"><strong>{step?.actor === 'guard' ? `${cast.guard.name} · portaria` : cast.person.name}</strong><span>{step?.dialogue || 'Escolha um perfil e um ambiente para comparar identificação e permissão.'}</span></div>
  </div></div><p className="security-note">O personagem representa o perfil escolhido. Portaria, catraca e portas ilustram decisões da aplicação; os dados são fictícios. No celular, deslize para explorar.</p>{error && <p className="school-message school-error" role="alert">Não foi possível carregar o cenário. Recarregue a página.</p>}</>;
}
