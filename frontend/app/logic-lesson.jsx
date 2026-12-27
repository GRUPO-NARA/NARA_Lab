'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { simulationFetch } from './lib/simulation-fetch.mjs';
import { useLearning } from './learning-provider';
import useSimulationPlayback from './use-simulation-playback';
import { LessonQuizForm, useLessonQuiz } from './lesson-quiz';
import LogicCode from './logic-code';
import { openingViewed, stepDuration } from './logic-model.mjs';

const tabs = [['simulation', 'Simulação'], ['theory', 'Teoria'], ['quiz', 'Quiz']];
const smooth = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

/**
 * Base das aulas de Lógica, em três fases: abertura (até a vez do aluno), resposta e, à parte, o exemplo de erro.
 * Cada aula informa sala, Teoria, memória, textos e o que o aluno digita. O servidor só cria a execução avaliada quando recebe a resposta; por isso as etapas da abertura já vistas são enviadas nesse momento.
 */
export default function LogicLesson({ lesson }) {
  const { id: lessonId, base, input, Scene, Theory, Memory } = lesson;
  const learning = useLearning();
  const [tab, setTab] = useState('simulation'), [program, setProgram] = useState(null), [view, setView] = useState({ mode: 'idle', steps: [] });
  const [value, setValue] = useState(''), [speed, setSpeed] = useState('1'), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const seen = useRef(new Set()), field = useRef(null), quizPanel = useRef(null), top = useRef(null), stage = useRef(null), tabButtons = useRef({});
  const playback = useSimulationPlayback(view.steps, speed, undefined, stepDuration);
  const { step, cursor, playing, last, jump, toggle, reset, pause } = playback;
  const quiz = useLessonQuiz(quizPanel);
  const { mode } = view, state = step?.state, waiting = mode === 'opening' && Boolean(state?.waiting);
  const total = mode === 'mistake' ? view.steps.length : program?.totalSteps || 0;

  const load = useCallback(async signal => {
    setError('');
    try {
      const response = await simulationFetch(`${base}/state`, { signal });
      if (!response.ok) throw new Error();
      setProgram(await response.json());
    } catch (e) { if (e.name !== 'AbortError') setError('Não foi possível abrir o programa. Confira sua conexão e tente novamente.'); }
  }, [base]);
  useEffect(() => { const controller = new AbortController(); load(controller.signal); return () => controller.abort(); }, [load]);

  useEffect(() => {
    if (mode !== 'opening') return;
    const record = event => seen.current.add(event.detail.index);
    window.addEventListener('nara:learning-step', record); return () => window.removeEventListener('nara:learning-step', record);
  }, [mode]);
  // Com a resposta, a mesma reprodução continua da linha em que o programa parou.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- só a chegada da resposta retoma a reprodução
  useEffect(() => { if (mode === 'answered' && !playing) toggle(); }, [view]);
  // No celular o foco abriria o teclado por cima da cena; ali a página só traz o campo para a tela.
  useEffect(() => {
    if (!waiting) return;
    if (window.matchMedia('(pointer: fine)').matches) field.current?.focus({ preventScroll: true });
    else field.current?.scrollIntoView({ block: 'nearest', behavior: smooth() });
  }, [waiting]);
  useEffect(() => { if (top.current?.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: 'start', behavior: 'instant' }); }, [tab]);

  /** No celular os botões ficam abaixo da cena: ao executar ou responder, ela volta para a tela. */
  function showStage() {
    const { top: start } = stage.current.getBoundingClientRect();
    if (start < 0 || start > window.innerHeight / 3) top.current.scrollIntoView({ block: 'start', behavior: smooth() });
  }
  /** Abertura e erro não pertencem a uma execução avaliada: encerra a anterior nesta página. */
  function show(next, steps) { emit('nara:learning-run', { lessonId, runId: null, mode: 'preview' }); seen.current = new Set(); setError(''); setView({ mode: next, steps }); reset(true); showStage(); }
  function start() { setValue(''); show('opening', program.opening); }
  async function answer(event) {
    event.preventDefault(); if (busy) return;
    const problem = input.problem(value); if (problem) { setError(problem); field.current?.focus(); return; }
    setBusy(true); setError('');
    try {
      const response = await simulationFetch(`${base}/simulations`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [input.name]: value }) });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.steps?.length) throw new Error(response.status === 400 ? input.rejected : data?.message || 'O programa não recebeu sua resposta. Tente enviar de novo.');
      for (const item of openingViewed(data.steps, seen.current, program.opening.length)) emit('nara:learning-step', item);
      setView({ mode: 'answered', steps: data.steps }); showStage();
    } catch (e) { setError(e instanceof TypeError ? 'Não foi possível enviar. Confira sua conexão e tente novamente.' : e.message); }
    finally { setBusy(false); }
  }
  function choose(next) { if (next !== 'simulation') pause(); setTab(next); }
  function onKeys(event) {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; if (!move) return;
    event.preventDefault(); const index = tabs.findIndex(([id]) => id === tab), [id] = tabs[(index + move + tabs.length) % tabs.length];
    choose(id); tabButtons.current[id]?.focus();
  }

  const finished = mode === 'answered' && last && !playing;
  const bubble = waiting ? input.bubble : mode === 'answered' ? lesson.bubble(step) : '';
  const problemText = error && <p className="logic-error" id="logic-error" role="alert">{error}{!program && <button type="button" onClick={() => load()}>Tentar novamente</button>}</p>;
  const form = waiting && <form className="logic-answer" onSubmit={answer} noValidate><label className="logic-sr-only" htmlFor="logic-answer">{input.label}</label>
    <input ref={field} id="logic-answer" value={value} maxLength={input.maxLength} inputMode={input.mode} autoComplete="off" placeholder={input.placeholder} disabled={busy} aria-invalid={Boolean(error)} aria-describedby={error ? 'logic-error' : undefined} onChange={event => { setValue(event.target.value); setError(''); }} />
    <button disabled={busy}>{busy ? 'Enviando…' : 'Enviar'}</button></form>;
  const status = waiting ? 'Esperando você' : playing ? 'Executando' : mode === 'idle' ? 'Pronto para começar' : finished ? 'Programa concluído' : 'Pausado';
  const saved = learning?.lesson?.preview ? 'Exploração do administrador: nada é gravado.' : learning?.error || (learning?.saving ? 'Salvando progresso…' : learning?.lesson?.completed ? 'Aula concluída. Reveja quando quiser.' : quiz.unlocked ? 'Simulação vista. Falta o quiz.' : 'Veja a simulação até o fim e passe no quiz para concluir.');

  return <>
    <p className="logic-saved" role="status">{saved}{learning?.error && <button type="button" onClick={learning.retry}>Tentar salvar novamente</button>}</p>
    <div ref={top} className="logic-anchor" />
    <div className="logic-tabs" role="tablist" aria-label="Partes da aula" onKeyDown={onKeys}>{tabs.map(([id, label]) => <button key={id} ref={node => { tabButtons.current[id] = node; }} type="button" role="tab" id={`logic-tab-${id}`} aria-controls={`logic-panel-${id}`} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => choose(id)}>
      {id === 'quiz' && !quiz.unlocked && <span aria-label="Bloqueado:" role="img">🔒</span>} {label}</button>)}</div>

    <div role="tabpanel" id="logic-panel-simulation" aria-labelledby="logic-tab-simulation" hidden={tab !== 'simulation'}>
      <div className={`logic-grid ${input.inCode ? 'is-code-first' : ''}`}>
        <section ref={stage} className="logic-card logic-stage" aria-labelledby="logic-stage-title">
          <header><h2 id="logic-stage-title">{lesson.room}{mode === 'mistake' && ' · exemplo com erro'}</h2><span>{status}</span></header>
          <Scene state={state} bubble={bubble} />
          <div className="logic-caption" aria-live="polite"><small>O que está acontecendo</small><p>{step?.caption || lesson.intro}</p></div>
          <div className="logic-playbar" role="group" aria-label="Controles de reprodução">
            <button type="button" aria-label="Voltar ao início" disabled={!step || busy} onClick={() => jump(0)}><RotateCcw size={18} aria-hidden="true" /></button>
            <button type="button" aria-label="Etapa anterior" disabled={!cursor.index || busy} onClick={() => jump(cursor.index - 1)}><StepBack size={18} aria-hidden="true" /></button>
            <button type="button" className="is-play" aria-label={playing ? 'Pausar' : 'Reproduzir'} disabled={!program || busy || (waiting && !playing)} onClick={() => mode === 'idle' ? start() : toggle()}>{playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}</button>
            <button type="button" aria-label="Próxima etapa" disabled={!step || last || busy} onClick={() => jump(cursor.index + 1)}><StepForward size={18} aria-hidden="true" /></button>
            <span>{step ? cursor.index + 1 : 0} / {total}</span>
            <label>Velocidade <select value={speed} onChange={event => setSpeed(event.target.value)}>{['0.5', '1', '1.5', '2'].map(value => <option key={value} value={value}>{value.replace('.', ',')}×</option>)}</select></label>
          </div>
        </section>

        <section className="logic-card logic-terminal" aria-labelledby="logic-terminal-title">
          <header><h2 id="logic-terminal-title">Tela do programa</h2><span>{waiting && !input.inCode ? 'Responda aqui' : ''}</span></header>
          <div className="logic-screen">
            {state?.output.map((line, index) => <p key={index}>{line}</p>)}
            {state?.error && <p className="is-error">{state.error}</p>}
            {!input.inCode && form}
            {mode === 'idle' && <button type="button" className="logic-run" disabled={!program} onClick={start}><Play size={18} aria-hidden="true" /> {program || error ? 'Executar programa' : 'Abrindo…'}</button>}
          </div>
          {!(input.inCode && waiting) && problemText}
        </section>

        <section className="logic-card logic-source" aria-labelledby="logic-code-title">
          <header><h2 id="logic-code-title">Código em Python</h2><span>{step ? waiting && input.inCode ? 'Complete a linha' : `Linha ${step.line}` : `${program?.opening[0].code.length || 0} linhas`}</span></header>
          <LogicCode lines={step?.code || program?.opening[0].code || []} current={step?.line} note={waiting ? input.inCode ? '' : 'esperando' : state?.error ? 'erro' : ''} blank={input.inCode && form} />
          {input.inCode && waiting && problemText}
        </section>

        {mode !== 'mistake' && <section className="logic-card logic-memory" aria-labelledby="logic-memory-title">
          <header><h2 id="logic-memory-title">O que o programa guardou</h2></header>
          <Memory state={state} />
        </section>}

        <div className="logic-actions">
          {finished && quiz.unlocked && <button type="button" className="is-primary" onClick={() => choose('quiz')}>Ir para o quiz <ArrowRight size={18} aria-hidden="true" /></button>}
          {mode !== 'idle' && <button type="button" disabled={busy} onClick={start}>{mode === 'mistake' ? 'Voltar ao programa certo' : lesson.again}</button>}
          {mode !== 'mistake' && <button type="button" className="is-mistake" disabled={!program || busy} onClick={() => show('mistake', program.mistake)}>Experimente um erro: {lesson.mistake}</button>}
        </div>
      </div>
    </div>

    <div role="tabpanel" id="logic-panel-theory" aria-labelledby="logic-tab-theory" hidden={tab !== 'theory'}><Theory /></div>

    <div role="tabpanel" id="logic-panel-quiz" aria-labelledby="logic-tab-quiz" hidden={tab !== 'quiz'} ref={quizPanel} className="logic-quiz">
      <h2>Mini quiz de sintaxe</h2>
      {quiz.unlocked ? <LessonQuizForm quiz={quiz} onBack={() => choose('simulation')} reviewHint="Abra a Teoria ou reveja a simulação e tente de novo quando quiser." perfectHint={lesson.perfect}
        next={<Link className="logic-open" href="/modulos/nivelamento">Ver meu avanço no mapa <ArrowRight size={18} aria-hidden="true" /></Link>} />
        : <div className="logic-locked"><p>{lesson.locked}</p><button type="button" className="is-primary" onClick={() => choose('simulation')}>Ir para a simulação</button></div>}
    </div>
  </>;
}
