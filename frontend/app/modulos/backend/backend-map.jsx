'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, LockKeyhole, ArrowRight } from 'lucide-react';
import { LearningApiError } from '../../lib/learning-client.mjs';
import { mapLandmarks, checkpointState } from './backend-map-model.mjs';
import { caseEntry } from './projeto-final/case-model.mjs';
import './backend-map.css';

/** Mapa e lista são duas visualizações da mesma trilha; nenhuma matrícula é criada ao abrir o mapa. */
export default function BackendMap() {
  const [summary, setSummary] = useState(null), [access, setAccess] = useState('loading');
  const [selected, setSelected] = useState(null), [view, setView] = useState('map');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setAccess('loading'); setSummary(null);
    // O catálogo é público: uma resposta 401 mostra o convite, sem redirecionar visitantes.
    fetch('/api/learning', { signal: controller.signal, credentials: 'same-origin', cache: 'no-store' }).then(async response => {
      const value = await response.json();
      if (!response.ok) throw new LearningApiError(value, response.status);
      return value;
    }).then(value => {
      setSummary(value); setAccess('ready');
    }).catch(error => { if (error.name !== 'AbortError') setAccess(error.status === 401 ? 'guest' : 'error'); });
    return () => controller.abort();
  }, [revision]);
  const lesson = mapLandmarks.find(item => item.id === selected) || mapLandmarks[0];
  const status = checkpointState(lesson, summary, access);
  const module = summary?.modules?.find(item => item.id === 'backend');
  const entry = caseEntry(summary, access);
  const badge = state => state.kind === 'completed' ? <Check size={15} aria-hidden="true" /> : !state.open && state.kind !== 'pending' ? <LockKeyhole size={14} aria-hidden="true" /> : null;
  return <div className="backend-journey">
    <div className="journey-toolbar">
      <p>{summary?.preview ? 'Exploração do administrador · sem registro de progresso' : module ? `${module.completedLessons} de ${module.totalLessons} etapas concluídas` : 'De HTTP à segurança, um passo por vez.'}</p>
      <div className="journey-views" role="group" aria-label="Visualização da trilha">
        <button aria-pressed={view === 'map'} onClick={() => setView('map')}>Mapa</button>
        <button aria-pressed={view === 'list'} onClick={() => setView('list')}>Lista</button>
      </div>
    </div>
    {access === 'error' && <p className="journey-notice" role="alert">Não foi possível consultar seu progresso. <button onClick={() => setRevision(r => r + 1)}>Tentar novamente</button></p>}
    {access === 'guest' && <p className="journey-notice">Conheça as etapas abaixo. <Link href="/conta?next=%2Fmodulos%2Fbackend">Entre ou crie sua conta</Link> para começar e salvar seu aprendizado.</p>}
    {access === 'loading' && <p role="status">Consultando seu progresso…</p>}
    {view === 'map' ? <>
      <p className="journey-hint" id="map-help">Explore as construções para descobrir cada fase. No celular, toque para ver os detalhes ou use a lista.</p>
      <div className="journey-scroll" tabIndex={0} role="region" aria-label="Mapa horizontal da trilha Backend" aria-describedby="map-help">
        <div className="journey-map">
          <Image className="journey-background" src="/brand/backend-map-small.webp" width={1536} height={1024} sizes="(max-width: 1000px) 1000px, 100vw" alt="Campus em pixel art com dez construções conectadas por um caminho, em tons de creme, preto e âmbar." priority />
          <div className="journey-map-brand"><Image src="/brand/nara-lab-new.png" width={1869} height={192} alt="NARA Lab" /><span>Trilha Backend</span></div>
          {mapLandmarks.map(item => {
            const state = checkpointState(item, summary, access);
            return <button key={item.id} style={{ '--map-x': `${item.x}%`, '--map-y': `${item.y}%` }}
              className={`journey-stop is-${state.kind} ${selected === item.id ? 'is-selected' : ''}`}
              aria-label={`Fase ${item.position}: ${item.title}. ${state.label}`} aria-pressed={selected === item.id} aria-controls="journey-detail"
              onClick={() => setSelected(item.id)}>
              <span className="journey-marker"><b>{String(item.position).padStart(2, '0')}</b>{badge(state)}</span>
              <span className="journey-tooltip" aria-hidden="true"><strong>{item.title}</strong><small>{state.label}</small></span>
            </button>;
          })}
        </div>
      </div>
    </> : <ol className="journey-list" aria-label="Fases de Backend">{mapLandmarks.map(item => {
      const state = checkpointState(item, summary, access);
      return <li key={item.id}><button aria-pressed={selected === item.id} aria-controls="journey-detail" onClick={() => setSelected(item.id)}><b>{String(item.position).padStart(2, '0')}</b><span>{item.title}<small>{state.label}</small></span>{badge(state)}</button></li>;
    })}</ol>}
    <section hidden={!selected} className="journey-detail" id="journey-detail" aria-label="Fase selecionada" aria-live="polite">
      <div><span>FASE {String(lesson.position).padStart(2, '0')} · {status.label}</span><h2>{lesson.title}</h2>
        <p>{status.kind === 'locked' ? 'Conclua as fases anteriores com pelo menos 75% no quiz. Se sua trilha estiver pausada, retome em Meu aprendizado.' : status.kind === 'completed' ? 'Etapa concluída! Você pode revisar a simulação e o conteúdo quando quiser.' : 'Explore o contexto, acompanhe a simulação e responda ao quiz para liberar a próxima fase.'}</p></div>
      {status.open ? <Link className="journey-action" href={lesson.path}>{status.kind === 'completed' ? 'Revisar fase' : 'Abrir simulação'} <ArrowRight size={18} aria-hidden="true" /></Link>
        : access === 'guest' ? <Link className="journey-action" href="/conta?next=%2Fmodulos%2Fbackend">Entrar para estudar</Link>
        : status.kind === 'locked' ? <Link className="journey-action" href="/meu-aprendizado">Ver minha trilha</Link> : null}
    </section>
    <p className="journey-legend"><span>◇ Disponível</span><span>✓ Concluída</span><span><LockKeyhole size={14} aria-hidden="true" /> Bloqueada</span><Link href="/meu-aprendizado">Meu aprendizado →</Link></p>
    <section className={`journey-case ${entry.open ? 'is-open' : ''}`} id="projeto-final" aria-labelledby="case-title">
      <Image src="/scenarios/case/ala-1.webp" width={630} height={440} alt="" unoptimized />
      <div><span>PROJETO FINAL · {entry.label}</span><h2 id="case-title">Central de Seleção do NARA</h2>
        <p>Use o que aprendeu para construir a API que organiza a seleção do nivelamento. São seis estágios, e cada um ergue uma ala do prédio.</p></div>
      {entry.open ? <Link className="journey-action" href="/modulos/backend/projeto-final">Abrir projeto final <ArrowRight size={18} aria-hidden="true" /></Link> : <LockKeyhole size={26} aria-hidden="true" />}
    </section>
  </div>;
}
