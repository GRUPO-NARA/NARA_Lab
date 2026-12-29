'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, FolderGit2 } from 'lucide-react';

const memory = id => `nara:nivelamento-sala${id === 'logic' ? '' : `-${id}`}`;
/** Última sala mostrada de cada parada neste navegador: serve só para animar o avanço; o progresso vem do servidor. */
const recall = id => { try { return Number(localStorage.getItem(memory(id))) || 0; } catch { return 0; } };
const remember = (id, value) => { try { localStorage.setItem(memory(id), value); } catch { /* sem armazenamento, só não há animação */ } };

/** Trilha das salas de uma parada. O personagem fica na sala atual e caminha quando uma aula foi concluída desde a última visita. */
export default function RoomTrail({ id, rooms, here, character }) {
  const list = useRef(null), figure = useRef(null), shown = useRef(0);
  const [spot, setSpot] = useState(null), [walking, setWalking] = useState(false);
  useLayoutEffect(() => {
    if (!character) return;
    const place = position => {
      const card = list.current.children[position - 1], { offsetWidth: width, offsetHeight: height } = figure.current;
      setSpot({ x: card.offsetLeft + card.offsetWidth - width - 14, y: card.offsetTop + card.offsetHeight - height - 10 });
    };
    const before = shown.current || recall(id), walk = before > 0 && before < here;
    place(walk ? before : here); shown.current = here; remember(id, here);
    let timer;
    if (walk) timer = setTimeout(() => { setWalking(true); place(here); }, 700);
    // O observador também avisa ao iniciar; só reposiciona quando a largura muda de fato.
    let width = list.current.offsetWidth;
    const observer = new ResizeObserver(() => { if (list.current.offsetWidth === width) return; width = list.current.offsetWidth; clearTimeout(timer); setWalking(false); place(here); });
    observer.observe(list.current);
    return () => { clearTimeout(timer); observer.disconnect(); };
  }, [id, here, character]);
  return <div className="nivel-trail">
    <ol ref={list}>{rooms.map(room => <li key={room.position} className={`is-${room.kind} ${character && room.position === here ? 'has-character' : ''}`}>
      <b className="nivel-number" aria-hidden="true">{room.kind === 'done' ? <Check size={19} /> : room.practice ? <FolderGit2 size={18} /> : room.position}</b>
      <Image src={room.art} width={600} height={421} alt="" unoptimized />
      <div><h3>{room.title}</h3><p>{room.place} · {room.label}</p>
        {room.path && <Link className={room.kind === 'done' ? 'is-review' : ''} href={room.path}>{room.practice ? room.kind === 'done' ? 'Rever prática' : 'Abrir prática' : room.kind === 'done' ? 'Rever aula' : room.kind === 'quiz' ? 'Fazer o quiz' : `Abrir aula ${room.position}`}{room.kind === 'done' && !room.practice && <span className="nivel-sr"> {room.position}</span>}</Link>}</div>
    </li>)}</ol>
    {character && <div ref={figure} className={`nivel-walker ${walking ? 'is-walking' : ''}`} style={spot ? { transform: `translate(${spot.x}px, ${spot.y}px)` } : { visibility: 'hidden' }} onTransitionEnd={() => setWalking(false)}>
      <Image src={`/scenarios/people/${character.id}.webp`} width={300} height={300} alt={`${character.name} está na ${rooms[here - 1].practice ? 'prática' : `aula ${here}`}`} unoptimized /></div>}
  </div>;
}
