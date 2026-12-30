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
const words = { memory: 'O que o programa guardou', run: 'Executar programa', done: 'Programa concluído', back: 'Voltar ao programa certo', code: 'Código em Python' };
const smooth = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

/**
 * Base das aulas do Nivelamento, em três fases: abertura (até a vez do aluno), resposta e, à parte, o exemplo de erro.
 * Uma aula pode fazer mais de uma pergunta (inputs): só a última resposta cria a execução avaliada; as anteriores continuam a abertura e informam o próprio endereço (path) ou, se forem só um palpite, a sequência já recebida que continua (next).
 * Cada aula informa sala, Teoria, memória, textos e o que o aluno digita; memoryFirst põe a memória junto da sala, também nos exemplos de erro. Com Console, um terminal único ocupa o lugar do código e da tela do programa; com Screen, só o da tela, e a memória fica logo abaixo do código. Uma pergunta com inMemory aparece na memória, e não no código. A sala recebe também a etapa anterior e o relógio, para mover as pessoas. O servidor só cria a execução avaliada quando recebe a resposta; por isso as etapas da abertura já vistas são enviadas nesse momento.
 */
export default function LogicLesson({ lesson }) {
  const { id: lessonId, base, Scene, Theory, Memory, Console, Screen } = lesson, text = { ...words, ...lesson.words }, inputs = lesson.inputs || [lesson.input], mistakes = lesson.mistakes || [{ key: 'mistake', label: lesson.mistake }];
  const learning = useLearning();
  const [tab, setTab] = useState('simulation'), [program, setProgram] = useState(null), [view, setView] = useState({ mode: 'idle', steps: [] });
  const [answers, setAnswers] = useState([]), [value, setValue] = useState(inputs[0].initial ?? ''), [speed, setSpeed] = useState('1'), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const seen = useRef(new Set()), field = useRef(null), quizPanel = useRef(null), top = useRef(null), stage = useRef(null), tabButtons = useRef({});
  const playback = useSimulationPlayback(view.steps, speed, undefined, stepDuration);
  const { step, cursor, playing, last, jump, toggle, reset, pause } = playback;
  const quiz = useLessonQuiz(quizPanel);
  const { mode } = view, state = step?.state, input = inputs[Math.min(answers.length, inputs.length - 1)], waiting = mode === 'opening' && last && Boolean(state?.waiting);
  const total = mode === 'mistake' ? view.steps.length : program?.totalSteps || (mode === 'answered' ? view.steps.length : 0);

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
  useEffect(() => { if ((mode === 'answered' || answers.length) && !playing && !(last && state?.waiting)) toggle(); }, [view]);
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
  function start(initial = inputs[0].initial ?? '') { setAnswers([]); setValue(initial); show('opening', program.opening); }
  async function answer(event) {
    event.preventDefault(); if (busy) return;
    const problem = input.problem(value); if (problem) { setError(problem); field.current?.focus(); return; }
    const given = [...answers, value], final = given.length === inputs.length;
    setBusy(true); setError('');
    try {
      // Com next, a pergunta é só um palpite: a continuação já veio na abertura do programa.
      const response = input.next ? null : await simulationFetch(final ? `${base}/simulations` : input.path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, ...given.map((item, index) => inputs[index].body?.(item) || { [inputs[index].name]: item }))) });
      const data = input.next ? { steps: program[input.next] } : await response.json().catch(() => null);
      if ((response && !response.ok) || !data?.steps?.length) throw new Error(response.status === 400 ? input.rejected : data?.message || 'O programa não recebeu sua resposta. Tente enviar de novo.');
      if (final) for (const item of openingViewed(data.steps, seen.current, view.steps.length)) emit('nara:learning-step', item);
      else setValue(inputs[given.length].initial ?? '');
      setAnswers(given); setView({ mode: final ? 'answered' : 'opening', steps: data.steps }); showStage();
    } catch (e) { setError(e instanceof TypeError ? 'Não foi possível enviar. Confira sua conexão e tente novamente.' : e.message); }
    finally { setBusy(false); }
  }
  /** Refaz só a última pergunta: as partes anteriores continuam respondidas e já vistas. */
  function askAgain() {
    const index = view.steps.findLastIndex(item => item.state.waiting);
    setAnswers(answers.slice(0, -1)); setValue(inputs.at(-1).initial ?? ''); setError(''); setView({ mode: 'opening', steps: view.steps.slice(0, index + 1) }); jump(index); showStage();
  }
  function choose(next) { if (next !== 'simulation') pause(); setTab(next); }
  function onKeys(event) {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; if (!move) return;
    event.preventDefault(); const index = tabs.findIndex(([id]) => id === tab), [id] = tabs[(index + move + tabs.length) % tabs.length];
    choose(id); tabButtons.current[id]?.focus();
  }

  const finished = mode === 'answered' && last && !playing;
  const bubble = waiting ? input.bubble : mode === 'answered' ? lesson.bubble(step) : '';
  const guess = mode !== 'mistake' && answers.length > 0 && lesson.compare?.(step, answers);
  const other = finished && lesson.other?.(step, answers);
  const problemText = error && <p className="logic-error" id="logic-error" role="alert">{error}{!program && <button type="button" onClick={() => load()}>Tentar novamente</button>}</p>;
  const form = waiting && (input.Field ? <input.Field ref={field} config={input} value={value} busy={busy} invalid={Boolean(error)} onChange={next => { setValue(next); setError(''); }} onSubmit={answer} /> : <form className="logic-answer" onSubmit={answer} noValidate><label className="logic-sr-only" htmlFor="logic-answer">{input.label}</label>
    <input ref={field} id="logic-answer" value={value} maxLength={input.maxLength} inputMode={input.mode} autoComplete="off" placeholder={input.placeholder} disabled={busy} aria-invalid={Boolean(error)} aria-describedby={error ? 'logic-error' : undefined} onChange={event => { setValue(event.target.value); setError(''); }} />
    <button disabled={busy}>{busy ? 'Enviando…' : 'Enviar'}</button></form>);
  const code = step?.code || program?.opening[0].code || [], commands = state?.console || [], lines = waiting && input.fill ? code.map(line => line.replace(input.blank || '____', input.fill(value, line))) : code;
  const runButton = <button type="button" className="logic-run" disabled={!program} onClick={() => start()}><Play size={18} aria-hidden="true" /> {program || error ? text.run : 'Abrindo…'}</button>;
  const status = waiting ? 'Esperando você' : playing ? 'Executando' : mode === 'idle' ? 'Pronto para começar' : finished ? text.done : 'Pausado';
  const saved = learning?.lesson?.preview ? 'Exploração do administrador: nada é gravado.' : learning?.error || (learning?.saving ? 'Salvando progresso…' : learning?.lesson?.completed ? 'Aula concluída. Reveja quando quiser.' : quiz.unlocked ? 'Simulação vista. Falta o quiz.' : 'Veja a simulação até o fim e passe no quiz para concluir.');

  return <>
    <p className="logic-saved" role="status">{saved}{learning?.error && <button type="button" onClick={learning.retry}>Tentar salvar novamente</button>}</p>
    <div ref={top} className="logic-anchor" />
    <div className="logic-tabs" role="tablist" aria-label="Partes da aula" onKeyDown={onKeys}>{tabs.map(([id, label]) => <button key={id} ref={node => { tabButtons.current[id] = node; }} type="button" role="tab" id={`logic-tab-${id}`} aria-controls={`logic-panel-${id}`} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => choose(id)}>
      {id === 'quiz' && !quiz.unlocked && <span aria-label="Bloqueado:" role="img">🔒</span>} {label}</button>)}</div>

    <div role="tabpanel" id="logic-panel-simulation" aria-labelledby="logic-tab-simulation" hidden={tab !== 'simulation'}>
      <div className={`logic-grid ${input.inCode ? 'is-code-first' : ''} ${lesson.memoryFirst ? Screen ? 'is-memory-beside' : 'is-memory-first' : ''}`}>
        <div className="logic-side">
        <section ref={stage} className="logic-card logic-stage" aria-labelledby="logic-stage-title">
          <header><h2 id="logic-stage-title">{lesson.room}{mode === 'mistake' && ' · exemplo com erro'}</h2><span>{status}</span></header>
          <Scene state={state} previous={view.steps[cursor.index - 1]?.state} motion={{ clock: cursor.clock, animate: cursor.animate, playing }} bubble={bubble} />
          <div className="logic-caption" aria-live="polite"><small>O que está acontecendo</small><p>{step?.caption || lesson.intro}</p>
            {guess && <p className={`logic-guess ${guess.expected === guess.result ? 'is-right' : ''}`}>{guess.expected === guess.result ? <><strong>Você acertou o palpite:</strong> {guess.result}.</> : <><strong>Seu palpite:</strong> {guess.expected}. <strong>Apareceu:</strong> {guess.result}.</>}</p>}</div>
          <div className="logic-playbar" role="group" aria-label="Controles de reprodução">
            <button type="button" aria-label="Voltar ao início" disabled={!step || busy} onClick={() => jump(0)}><RotateCcw size={18} aria-hidden="true" /></button>
            <button type="button" aria-label="Etapa anterior" disabled={!cursor.index || busy} onClick={() => jump(cursor.index - 1)}><StepBack size={18} aria-hidden="true" /></button>
            <button type="button" className="is-play" aria-label={playing ? 'Pausar' : 'Reproduzir'} disabled={!program || busy || (waiting && !playing)} onClick={() => mode === 'idle' ? start() : toggle()}>{playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}</button>
            <button type="button" aria-label="Próxima etapa" disabled={!step || last || busy} onClick={() => jump(cursor.index + 1)}><StepForward size={18} aria-hidden="true" /></button>
            <span>{total ? `${step ? cursor.index + 1 : 0} / ${total}` : step ? `Etapa ${cursor.index + 1}` : ''}</span>
            <label>Velocidade <select value={speed} onChange={event => setSpeed(event.target.value)}>{['0.5', '1', '1.5', '2'].map(value => <option key={value} value={value}>{value.replace('.', ',')}×</option>)}</select></label>
          </div>
        </section>
        {(mode !== 'mistake' || lesson.memoryFirst) && <section className="logic-card logic-memory" aria-labelledby="logic-memory-title">
          <header><h2 id="logic-memory-title">{text.memory}</h2></header>
          <Memory state={state} value={value}>{input.inMemory && form}</Memory>
          {input.inMemory && waiting && problemText}
        </section>}
        </div>

        {Console ? <section className="logic-card logic-source" aria-labelledby="logic-code-title">
          <header><h2 id="logic-code-title">{state?.owner === 'FRIEND' ? 'Terminal do colega' : state?.owner ? 'Seu terminal' : 'Terminal'}</h2><span>{waiting ? 'Complete o comando' : ''}</span></header>
          <Console entries={waiting ? commands.map((entry, index) => index === commands.length - 1 ? { ...entry, command: entry.command.replace('____', input.fill(value)) } : entry) : commands} follow>
            {form}
            {mode === 'idle' && runButton}
          </Console>
          {problemText}
        </section> : <>{Screen ? <section className="logic-card logic-terminal" aria-labelledby="logic-terminal-title">
          <header><h2 id="logic-terminal-title">Terminal</h2></header>
          <Screen entries={commands} follow>{mode === 'idle' && runButton}</Screen>
          {!waiting && problemText}
        </section> : <section className="logic-card logic-terminal" aria-labelledby="logic-terminal-title">
          <header><h2 id="logic-terminal-title">Tela do programa</h2><span>{waiting && !input.inCode ? 'Responda aqui' : ''}</span></header>
          <div className="logic-screen">
            {state?.output.map((line, index) => <p key={index}>{line}</p>)}
            {state?.error && <p className="is-error">{state.error}</p>}
            {!input.inCode && form}
            {mode === 'idle' && runButton}
          </div>
          {!(input.inCode && waiting) && problemText}
        </section>}

        <section className="logic-card logic-source" aria-labelledby="logic-code-title">
          <header><h2 id="logic-code-title">{text.code}</h2><span>{step ? waiting && input.inCode ? 'Complete a linha' : step.line ? `Linha ${step.line}` : '' : `${program?.opening[0].code.length || 0} linhas`}</span></header>
          <LogicCode lines={lines} current={step?.line} note={waiting ? input.inCode ? '' : 'esperando' : state?.error ? 'erro' : ''} blank={input.inCode && form} skipped={state?.skipped} />
          {input.inCode && waiting && problemText}
        </section></>}

        <div className="logic-actions">
          {finished && quiz.unlocked && <button type="button" className="is-primary" onClick={() => choose('quiz')}>Ir para o quiz <ArrowRight size={18} aria-hidden="true" /></button>}
          {other && <button type="button" disabled={busy} onClick={() => start(other.value)}>{other.label}</button>}
          {finished && lesson.askAgain && <button type="button" disabled={busy} onClick={askAgain}>{lesson.askAgain}</button>}
          {mode !== 'idle' && <button type="button" disabled={busy} onClick={() => start()}>{mode === 'mistake' ? text.back : lesson.again}</button>}
          {mode !== 'mistake' && mistakes.map(({ key, label }) => <button key={key} type="button" className="is-mistake" disabled={!program || busy} onClick={() => show('mistake', program[key])}>Experimente um erro: {label}</button>)}
        </div>
      </div>
    </div>

    <div role="tabpanel" id="logic-panel-theory" aria-labelledby="logic-tab-theory" hidden={tab !== 'theory'}><Theory /></div>

    <div role="tabpanel" id="logic-panel-quiz" aria-labelledby="logic-tab-quiz" hidden={tab !== 'quiz'} ref={quizPanel} className="logic-quiz">
      <h2>{lesson.quizTitle || 'Mini quiz de sintaxe'}</h2>
      {quiz.unlocked ? <LessonQuizForm quiz={quiz} onBack={() => choose('simulation')} reviewHint="Abra a Teoria ou reveja a simulação e tente de novo quando quiser." perfectHint={lesson.perfect}
        next={<Link className="logic-open" href="/modulos/nivelamento">Ver meu avanço no mapa <ArrowRight size={18} aria-hidden="true" /></Link>} />
        : <div className="logic-locked"><p>{lesson.locked}</p><button type="button" className="is-primary" onClick={() => choose('simulation')}>Ir para a simulação</button></div>}
    </div>
  </>;
}
