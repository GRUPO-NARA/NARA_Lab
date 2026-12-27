'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, ChevronLeft, ChevronRight, Construction, Expand, LockKeyhole, ArrowRight } from 'lucide-react';
import { caseMap } from './case-map-layers.mjs';
import { wings, focusTransform, stageLabels } from './case-model.mjs';
import CaseCode, { highlight } from './case-code';

const box = layer => ({ left: `${layer.x}%`, top: `${layer.y}%`, width: `${layer.w}%` });
const Layer = ({ layer, className = '' }) => <Image className={`case-layer ${className}`} src={layer.src} alt="" width={layer.width} height={layer.height} style={box(layer)} unoptimized loading="eager" draggable={false} />;
const icons = { COMPLETED: Check, CURRENT: Construction, PAUSED: Construction, LOCKED: LockKeyhole };

function Solution({ item }) {
  return <details className="case-solution"><summary>{item.question}</summary>
    {item.code && <CaseCode code={item.code} />}
    {item.steps && <ol>{item.steps.map(step => <li key={step}>{step}</li>)}</ol>}
    {item.pairs && <ul>{item.pairs.map(([left, right]) => <li key={left}>{left} → <b>{right}</b></li>)}</ul>}
    {item.lines && <pre className="case-code"><code>{item.lines.map((line, index) => <span key={index} className={index + 1 === item.line ? 'case-culprit' : ''}>{highlight(line)}{'\n'}</span>)}</code></pre>}
    <p>{item.explanation}</p></details>;
}

/** Prédio que cresce a cada estágio. No celular abre aproximado na ala atual; o mapa inteiro fica a um toque. */
export default function CaseMap({ stages, current, justBuilt, completed, preview, onChallenge }) {
  const [selected, setSelected] = useState(justBuilt || current || stages.at(-1).id);
  const [compact, setCompact] = useState(false), [zoomed, setZoomed] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 760px)');
    const update = () => { setCompact(query.matches); setZoomed(query.matches); };
    update(); query.addEventListener('change', update); return () => query.removeEventListener('change', update);
  }, []);
  const index = stages.findIndex(stage => stage.id === selected), stage = stages[index];
  const drawn = wings(stages), wing = drawn.find(item => item.id === selected);
  // A janela do celular é mais alta que o mapa: 4:3 em vez da proporção da arte.
  const view = focusTransform(zoomed ? wing.focus : null, zoomed ? 2.1 : 1, compact ? (caseMap.width / caseMap.height) * .75 : 1);
  const step = delta => { setSelected(stages[index + delta].id); if (compact) setZoomed(true); };
  const playable = preview || ['CURRENT', 'PAUSED'].includes(stage.state);
  return <div className="case-map-grid">
    <section className="case-map" aria-label="Mapa da Central de Seleção">
      <div className="case-map-window">
        <div className="case-map-art" style={{ transform: `translate(${view.x}%, ${view.y}%) scale(${view.scale})`, '--map-scale': view.scale, aspectRatio: `${caseMap.width} / ${caseMap.height}` }}>
          <Layer layer={caseMap.ground} />
          {drawn.map(item => <span key={item.id}>
            {item.id === justBuilt && <Layer layer={item.current} className="is-leaving" />}
            <Layer layer={item[item.look]} className={`${item.id === justBuilt ? 'is-rising' : ''} ${item.state === 'PAUSED' ? 'is-paused' : ''}`} />
          </span>)}
          <Layer layer={caseMap.front} />
          {stages.map(item => { const place = drawn.find(w => w.id === item.id), Icon = icons[item.state];
            return <button type="button" key={item.id} className={`case-plate is-${item.state.toLowerCase()} ${item.id === selected ? 'is-selected' : ''}`} style={{ left: `${place.label.x}%`, top: `${place.label.y}%` }}
              aria-pressed={item.id === selected} aria-label={`Estágio ${item.position}: ${item.title}. ${stageLabels[item.state]}`} onClick={() => { setSelected(item.id); if (compact) setZoomed(true); }}>
              <b>{item.position}</b><span>{item.title}</span>{Icon && <Icon size={15} aria-hidden="true" />}</button>; })}
        </div>
      </div>
      <div className="case-map-controls">
        <button type="button" onClick={() => step(-1)} disabled={index === 0} aria-label="Ala anterior"><ChevronLeft size={22} /></button>
        <button type="button" onClick={() => setZoomed(!zoomed)} aria-pressed={!zoomed}><Expand size={18} aria-hidden="true" /> {zoomed ? 'Ver mapa inteiro' : 'Aproximar a ala'}</button>
        <button type="button" onClick={() => step(1)} disabled={index === stages.length - 1} aria-label="Próxima ala"><ChevronRight size={22} /></button>
      </div>
    </section>
    <section className="case-stage" aria-live="polite" aria-label="Ala selecionada">
      {completed && <p className="case-victory"><strong>A Central de Seleção está funcionando!</strong> Você resolveu os seis estágios.</p>}
      <span className="case-eyebrow">Estágio {stage.position} de {stages.length} · {stageLabels[stage.state]}</span>
      <h2>{stage.title}</h2><p>{stage.done || stage.intro}</p>
      {!preview && stage.state !== 'LOCKED' && <div className="case-meter"><progress max={stage.total} value={stage.solved} aria-label="Desafios resolvidos" /><span>{stage.solved} de {stage.total} desafios</span></div>}
      {stage.state === 'LOCKED' && <p className="case-help">Conclua a ala anterior para liberar esta.</p>}
      {playable && <button type="button" className="case-primary" onClick={() => onChallenge(stage.id)}>{stage.state === 'PAUSED' ? 'Ver a pausa' : 'Ir para o desafio'} <ArrowRight size={18} aria-hidden="true" /></button>}
      {stage.state === 'COMPLETED' && !completed && current && <button type="button" className="case-primary" onClick={() => onChallenge(current)}>Continuar a construção <ArrowRight size={18} aria-hidden="true" /></button>}
      {stage.solutions?.length > 0 && <div className="case-solutions"><h3>O que você resolveu</h3>{stage.solutions.map(item => <Solution key={item.id} item={item} />)}</div>}
      <div className="case-lessons"><h3>Aulas usadas</h3><ul>{stage.lessons.map(lesson => <li key={lesson.id}><Link href={lesson.path} target="_blank">{lesson.title}</Link></li>)}</ul></div>
    </section>
  </div>;
}
