'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Map as MapIcon, Play, Puzzle, Wrench } from 'lucide-react';
import { learningRequest } from '../../../lib/learning-client.mjs';
import CaseApi from './case-api';
import CaseChallenge from './case-challenge';
import CaseMap from './case-map';
import CaseScene from './case-scene';
import { formatPause, initialAnswer, mergeFiles, readyToSend } from './case-model.mjs';

const endpoint = '/cases/backend';

function Chances({ left, total }) {
  return <span className="case-chances" role="img" aria-label={`${left} de ${total} chances`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < left ? 'is-on' : ''} />)}</span>;
}

/** Contagem apenas visual: ao zerar, quem decide se a pausa terminou é o servidor. */
function Pause({ state, onEnd }) {
  const [deadline] = useState(() => Date.now() + state.pauseSeconds * 1000), [left, setLeft] = useState(state.pauseSeconds);
  useEffect(() => {
    const timer = setInterval(() => { const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); setLeft(seconds); if (!seconds) { clearInterval(timer); onEnd(); } }, 1000);
    return () => clearInterval(timer);
  }, [deadline, onEnd]);
  const time = new Date(deadline).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return <div className="case-pause"><Wrench size={30} aria-hidden="true" /><h2>A ala entrou em manutenção</h2>
    <p>Volte às <strong>{time}</strong> para tentar de novo. Só este estágio recomeça, com {state.attempts} chances e as alternativas em outra ordem.</p>
    <p className="case-clock" role="timer" aria-label="Tempo restante">{formatPause(left)}</p>
    {left === 0 && <button type="button" className="case-primary" onClick={onEnd}>Voltar ao estágio</button>}
    {state.review.length > 0 && <><h3>Aproveite para rever</h3><ul>{state.review.map(lesson => <li key={lesson.id}><Link href={lesson.path} target="_blank"><BookOpen size={18} aria-hidden="true" /> {lesson.title}</Link></li>)}</ul></>}
  </div>;
}

/** Controla as duas abas. O servidor é a única fonte de chances, pausa, correção e progresso. */
export default function CaseStudio() {
  const [state, setState] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('challenge'), [answer, setAnswer] = useState([]), [result, setResult] = useState(null);
  const [justBuilt, setJustBuilt] = useState(null), [explored, setExplored] = useState(null);
  const [notice, setNotice] = useState('');
  const sent = useRef(null), feedback = useRef(null), top = useRef(null), tabs = useRef({});

  const apply = useCallback(value => { setState({ ...value, loadedAt: Date.now() }); setResult(null); sent.current = null; if (value.preview) setExplored(id => id || value.challenges[0].id); }, []);
  const load = useCallback(async () => { setError(''); try { apply(await learningRequest(endpoint)); } catch (e) { setError(e.message); } }, [apply]);
  useEffect(() => { load(); }, [load]);
  // A pausa só termina quando o servidor confirma; se ele ainda contar um segundo, a contagem recomeça dali.
  const resume = useCallback(async () => {
    setError('');
    try { const value = await learningRequest(endpoint); apply(value); if (!value.pauseSeconds) setNotice(`Manutenção concluída. Este estágio recomeça com ${value.attempts} chances.`); } catch (e) { setError(e.message); }
  }, [apply]);

  const challenge = state?.preview ? state.challenges.find(item => item.id === explored) : state?.challenge;
  const key = challenge ? `${challenge.id}/${state.round}` : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a resposta só reinicia quando o desafio ou a rodada muda
  useEffect(() => { setAnswer(initialAnswer(challenge)); }, [key]);
  useEffect(() => { if (result) { feedback.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }, [result]);

  // Ao trocar de aba com a página rolada, o conteúdo novo começa logo abaixo das abas fixas.
  useEffect(() => { if (top.current?.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: 'start', behavior: 'instant' }); }, [tab]);

  async function start() { setBusy(true); setError(''); try { apply(await learningRequest(`${endpoint}/start`, {})); } catch (e) { setError(e.message); } finally { setBusy(false); } }
  async function send() {
    setBusy(true); setError(''); setNotice('');
    // Reenviar a mesma resposta após uma falha de rede usa o mesmo identificador e não gasta outra chance.
    const signature = `${key}/${answer.join()}`;
    if (sent.current?.signature !== signature) sent.current = { signature, id: crypto.randomUUID() };
    try {
      const value = await learningRequest(`${endpoint}/answers`, { requestId: sent.current.id, challengeId: challenge.id, round: state.round, answer });
      sent.current = null; setResult(value);
      if (state.preview) { if (value.correct) setState(s => ({ ...s, files: mergeFiles(s.files, value.files) })); }
      else if (!value.correct && !value.paused) setState(value.state);
    } catch (e) {
      if (e.status === 409) await load();
      setError(e.message);
    } finally { setBusy(false); }
  }
  function advance() {
    if (state.preview) { const next = state.challenges[state.challenges.indexOf(challenge) + 1]; if (next) { setExplored(next.id); setResult(null); } else setTab('map'); return; }
    if (result.stageCompleted) { setJustBuilt(result.state.stages.find(s => s.state === 'COMPLETED' && state.stages.find(old => old.id === s.id).state !== 'COMPLETED')?.id); setTab('map'); }
    else top.current?.scrollIntoView({ block: 'start' });
    apply(result.state);
  }
  function openChallenge(stage) { setJustBuilt(null); if (state.preview) { setExplored(state.challenges.find(item => item.stage === stage).id); setResult(null); } setTab('challenge'); top.current?.scrollIntoView({ block: 'start' }); }
  function choose(next) { if (tab === 'map' && next !== 'map') setJustBuilt(null); setTab(next); }

  if (!state) return error ? <div className="case-error" role="alert"><p>{error}</p><button type="button" onClick={load}>Tentar novamente</button></div> : <p role="status">Preparando o terreno…</p>;
  if (!state.started) return <section className="case-intro"><div>
    {state.story.map(text => <p key={text} className="case-story">{text}</p>)}
    <h2>Como funciona</h2>
    <ul><li>São seis estágios. Em cada um, você lê código e escolhe a solução. Não precisa escrever.</li>
      <li>Ao executar, você vê na cena o que aquele código causaria.</li>
      <li>São {state.attempts} chances por estágio. Se acabarem, há uma pausa de {state.pauseMinutes} minutos.</li>
      <li>Para concluir, é preciso acertar todos os desafios. Seu progresso fica salvo.</li></ul>
    {error && <p className="case-alert" role="alert">{error}</p>}
    <button type="button" className="case-primary" disabled={busy} onClick={start}>{busy ? 'Abrindo…' : 'Começar a construção'} <ArrowRight size={18} aria-hidden="true" /></button>
  </div><CaseScene position={1} scene={{ sign: 'TERRENO 01', say: 'Vamos construir?' }} /></section>;

  const stage = state.preview ? state.stages.find(item => item.id === challenge.stage) : state.stages.find(item => item.id === state.currentStage);
  const inStage = state.preview ? state.challenges.filter(item => item.stage === stage.id) : null;
  const number = state.preview ? inStage.indexOf(challenge) + 1 : (stage?.solved ?? 0) + 1;
  const scene = result?.scene || challenge?.start, tone = result ? result.correct ? 'ok' : 'bad' : 'idle';
  const tested = state.preview ? [] : state.tested;
  // Enquanto a solução certa está em cena, as alternativas ficam congeladas.
  const settled = Boolean(result?.correct || result?.paused);
  const names = [['challenge', 'Desafio', Puzzle, state.completed ? 'concluído' : stage ? `Estágio ${stage.position}` : ''], ['map', 'Mapa', MapIcon, state.preview ? '6 alas' : `${state.completedStages} de 6 alas`]];
  const onKey = event => { if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { const next = tab === 'map' ? 'challenge' : 'map'; choose(next); tabs.current[next]?.focus(); } };

  return <div className="case-studio" ref={top}>
    <div className="case-tabs" role="tablist" aria-label="Projeto final" onKeyDown={onKey}>{names.map(([id, label, Icon, detail]) =>
      <button type="button" key={id} ref={node => { tabs.current[id] = node; }} role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`} tabIndex={tab === id ? 0 : -1} onClick={() => choose(id)}><Icon size={22} aria-hidden="true" /><span><b>{label}</b><small>{detail}</small></span></button>)}</div>
    {state.preview && <p className="case-alert is-info">Modo administrador: explore sem limite. Nada é gravado.</p>}
    {error && <p className="case-alert" role="alert">{error}</p>}

    {notice && <p className="case-alert is-info" role="status">{notice}</p>}

    {tab === 'map' && <div role="tabpanel" id="panel-map" aria-labelledby="tab-map">
      <CaseMap key={`${justBuilt}-${state.currentStage}`} stages={state.stages} current={state.preview ? stage.id : state.currentStage} justBuilt={justBuilt} completed={state.completed} preview={state.preview} onChallenge={openChallenge} />
      {state.completed && <CaseApi files={state.files} open />}
    </div>}

    {tab === 'challenge' && <div role="tabpanel" id="panel-challenge" aria-labelledby="tab-challenge">
      {state.completed && !result ? <section className="case-finished"><h2>A Central de Seleção está funcionando!</h2><p>Você resolveu os seis estágios. Abaixo está a API completa que você montou.</p>
        <button type="button" className="case-primary" onClick={() => choose('map')}>Ver o prédio completo <ArrowRight size={18} aria-hidden="true" /></button><CaseApi files={state.files} open /></section>
      : state.pauseSeconds > 0 ? <section className="case-pause-grid"><CaseScene position={stage.position} scene={{ sign: 'EM MANUTENÇÃO', say: 'Volto daqui a pouco!' }} closed /><Pause key={state.loadedAt} state={state} onEnd={resume} /></section>
      : <>
        <div className="case-play">
          <div className="case-stagebar"><div><span className="case-eyebrow">Estágio {stage.position} · {stage.title}</span><span>Desafio {number} de {stage.total}</span></div>
            {state.preview ? <label>Ir para <select value={challenge.id} onChange={event => { setExplored(event.target.value); setResult(null); }}>{state.challenges.map(item => <option key={item.id} value={item.id}>{item.id}</option>)}</select></label>
              : <Chances left={result?.paused ? 0 : state.chances} total={state.attempts} />}</div>
          <div className="case-left"><CaseScene position={stage.position} scene={scene} tone={tone} />
            {result && <section ref={feedback} tabIndex={-1} role="status" className={`case-result is-${tone}`}>
              <h2>{result.correct ? 'Funcionou!' : 'Veja o que aconteceu'}</h2><p>{result.outcome}</p>
              <p className="case-reason"><b>{result.correct ? 'Por quê:' : 'Dica:'}</b> {result.explanation || result.hint}</p>
              {!result.correct && !state.preview && <p className="case-left-count">{result.paused ? 'Suas chances neste estágio acabaram.' : state.chances === 1 ? 'Esta é sua última chance neste estágio. Se quiser, reveja a aula antes de executar.' : `Restam ${state.chances} chances neste estágio.`}</p>}
              {result.stageCompleted && <p className="case-stage-done">{result.stageDone}</p>}
              {settled && <button type="button" className="case-primary" onClick={advance}>{result.paused ? 'Ver a pausa' : result.caseCompleted ? 'Ver o prédio completo' : result.stageCompleted ? 'Ver a nova ala no mapa' : 'Próximo desafio'} <ArrowRight size={18} aria-hidden="true" /></button>}
            </section>}</div>
          <section className="case-question" aria-labelledby="case-question-title"><h2 id="case-question-title">{challenge.question}</h2>
            {challenge.note && <p className="case-help">{challenge.note}</p>}
            <CaseChallenge key={key} challenge={challenge} answer={answer.length || ['choice', 'line'].includes(challenge.type) ? answer : initialAnswer(challenge)} onChange={value => { setAnswer(value); if (result && !settled) setResult(null); }} tested={tested} disabled={busy || settled} />
            {!settled && <div className="case-run"><button type="button" className="case-primary" disabled={busy || !readyToSend(challenge, answer, tested)} onClick={send}><Play size={18} aria-hidden="true" /> {busy ? 'Executando…' : 'Executar solução'}</button>
              <Link href={(challenge.lesson || state.lesson).path} target="_blank"><BookOpen size={18} aria-hidden="true" /> Rever a aula</Link></div>}
          </section>
        </div>
        <CaseApi files={state.preview || !result?.correct ? state.files : result.state.files} />
      </>}
    </div>}
  </div>;
}
