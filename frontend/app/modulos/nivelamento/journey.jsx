'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, FolderGit2, LockKeyhole } from 'lucide-react';
import { people } from '../../room-motion.mjs';
import { learningRequest } from '../../lib/learning-client.mjs';
import CharacterPicker from './character-picker';
import RoomTrail from './room-trail';
import { journeyMaps } from './journey-map.mjs';
import { journeyState, stops } from './journey-model.mjs';

const login = '/conta?next=%2Fmodulos%2Fnivelamento';
/** Leitura direta: no mapa público, 401 mostra o convite em vez de redirecionar o visitante. */
async function read(path, signal) {
  const response = await fetch(`/api/learning${path}`, { signal, credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) throw Object.assign(new Error(), { status: response.status });
  return response.json();
}

function JourneyMap({ kind, character, stop, selected, onSelect, notes }) {
  const map = journeyMaps[kind], node = map.stops[stop].node;
  return <div className={`nivel-map is-${kind}`}>
    <Image src={map.src} width={map.width} height={map.height} alt="Campus em pixel art com quatro prédios ligados por um caminho: Lógica, GitHub, FastAPI e Dados." unoptimized />
    {map.stops.map((item, index) => {
      const place = { left: `${item.label.x}%`, top: `${item.label.y}%` }, open = Boolean(stops[index].rooms);
      return kind === 'tall' ? <span key={item.id} className={`nivel-pin ${open ? 'is-open' : ''}`} style={place} aria-hidden="true">{index + 1}</span>
        : <button key={item.id} type="button" className={`nivel-stop ${open ? 'is-open' : ''}`} style={place} aria-pressed={selected === item.id} aria-controls="nivel-detail" onClick={() => onSelect(item.id)}>{index + 1}. {stops[index].title}<small>{open ? notes[index] : 'Em breve'}</small></button>;
    })}
    {character && <div className="nivel-here" style={{ left: `${node.x}%`, top: `${node.y}%` }}>
      <Image src={`/scenarios/people/${character.id}.webp`} width={300} height={300} alt={`${character.name}, seu personagem, na parada ${stop + 1}`} unoptimized />
      {kind === 'wide' && <span aria-hidden="true">Você está aqui</span>}
    </div>}
  </div>;
}

export default function Journey() {
  const [summary, setSummary] = useState(null), [access, setAccess] = useState('loading'), [revision, setRevision] = useState(0);
  const [character, setCharacter] = useState(null), [picking, setPicking] = useState(null);
  const [view, setView] = useState('map'), [picked, setSelected] = useState(null);
  useEffect(() => {
    const controller = new AbortController(); setAccess('loading');
    Promise.all([read('', controller.signal), read('/character', controller.signal)]).then(([value, choice]) => {
      setSummary(value); setCharacter(choice.suggestion); setAccess('ready');
      // Primeira visita com conta: o sorteio é só uma sugestão até a pessoa confirmar.
      if (!choice.character && !choice.preview) setPicking('first');
    }).catch(error => { if (error.name !== 'AbortError') setAccess(error.status === 401 ? 'guest' : 'error'); });
    return () => controller.abort();
  }, [revision]);
  const state = useMemo(() => journeyState(summary, access), [summary, access]);
  const { trails, next, stop, caughtUp, blocked, other } = state, selected = picked || stops[stop].id;
  const person = people.find(item => item.id === character), index = stops.findIndex(item => item.id === selected), stopInfo = stops[index], trail = trails[index];
  async function choose(id) { const saved = await learningRequest('/character', { characterId: id }); setCharacter(saved.character); setPicking(null); }
  const notes = trails.map(({ lessons }) => access === 'ready' && !summary.preview ? `${lessons.done} de ${lessons.total} aulas` : `${lessons.total} aulas`);

  return <>
    <div className="nivel-bar">
      <div className="nivel-views" role="group" aria-label="Visualização do Nivelamento">
        <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>Mapa</button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>Lista</button>
      </div>
      <p role="status">{access === 'loading' ? 'Consultando seu progresso…' : access !== 'ready' ? 'Conheça as paradas do Nivelamento.' : summary.preview ? 'Exploração do administrador: nada é gravado.'
        : <><strong>Parada {stop + 1} de {stops.length}</strong>{next ? next.practice ? ' · falta a prática' : ` · próxima aula: ${next.title}` : caughtUp ? ' · você está em dia' : ''}</>}</p>
      {access === 'ready' && <button type="button" className="nivel-change" onClick={() => setPicking('change')}>Trocar personagem</button>}
    </div>
    {access === 'guest' && <p className="nivel-notice"><Link href={login}>Entre ou crie sua conta</Link> para escolher seu personagem e começar.</p>}
    {access === 'error' && <p className="nivel-notice" role="alert">Não foi possível consultar seu progresso. <button type="button" onClick={() => setRevision(value => value + 1)}>Tentar novamente</button></p>}
    {blocked && <p className="nivel-notice">{other ? <>Sua trilha ativa é {other}. Para estudar {stops[stop].short} agora, troque de trilha em </> : <>Sua trilha de {stops[stop].short} está pausada. Retome em </>}<Link href="/meu-aprendizado">Meu aprendizado</Link>. Seu progresso fica guardado.</p>}
    {caughtUp && <p className="nivel-notice">Você concluiu todas as aulas disponíveis. {trails[stop] ? <>As próximas de {stops[stop].title} chegam em breve.</> : <>A próxima parada, {stops[stop].title}, chega em breve.</>}</p>}

    {view === 'map' ? <>
      <div className="nivel-scene">
        {['wide', 'tall'].map(kind => <JourneyMap key={kind} kind={kind} character={person} stop={stop} selected={selected} onSelect={setSelected} notes={notes} />)}
        <ol className="nivel-legend">{stops.map((item, index) => <li key={item.id}><button type="button" className={item.rooms ? 'is-open' : ''} aria-pressed={selected === item.id} aria-controls="nivel-detail" onClick={() => setSelected(item.id)}>
          <b aria-hidden="true">{index + 1}</b><span>{item.title}<small>{item.rooms ? notes[index] : 'Em breve'}</small>{person && index === stop && <small>Você está aqui</small>}</span></button></li>)}</ol>
      </div>
      <section className="nivel-detail" id="nivel-detail" aria-live="polite" aria-labelledby="nivel-detail-title">
        <h2 id="nivel-detail-title">{index + 1}. {stopInfo.title}</h2>
        <p>{stopInfo.text}</p>
        {trail ? <RoomTrail key={trail.id} id={trail.id} rooms={trail.rooms} here={trail.here} character={stop === index ? person : null} />
          : <p className="nivel-soon">Em breve. Você chega aqui depois de concluir as paradas anteriores.</p>}
      </section>
    </> : <ol className="nivel-list" aria-label="Aulas e paradas do Nivelamento">
      {trails.flatMap(({ id, rooms }, at) => rooms.map(room => <li key={`${id}-${room.position}`} className={`is-${room.kind}`}><b aria-hidden="true">{room.kind === 'done' ? <Check size={18} /> : room.practice ? <FolderGit2 size={18} /> : room.position}</b><div><strong>{room.title}</strong><small>{stops[at].short} · {room.place} · {room.label}</small></div>
        {room.path ? <Link href={room.path}>{room.kind === 'done' ? 'Rever' : room.kind === 'quiz' ? 'Fazer o quiz' : 'Abrir'}<span className="nivel-sr"> {room.title}</span> <ArrowRight size={16} aria-hidden="true" /></Link> : <LockKeyhole size={17} aria-hidden="true" />}</li>))}
      {stops.map((item, at) => !item.rooms && <li key={item.id} className="is-soon"><b aria-hidden="true">P{at + 1}</b><div><strong>{item.title}</strong><small>Parada {at + 1} · Em breve</small></div><LockKeyhole size={17} aria-hidden="true" /></li>)}
    </ol>}
    {picking && person && <CharacterPicker mode={picking} current={character} onChoose={choose} onClose={() => setPicking(null)} />}
  </>;
}
