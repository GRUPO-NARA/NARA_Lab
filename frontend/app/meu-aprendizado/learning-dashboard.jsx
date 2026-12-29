'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { learningRequest } from '../lib/learning-client.mjs';

const stateLabels = { COMPLETED: 'Concluída', QUIZ_READY: 'Aguardando quiz', IN_PROGRESS: 'Em andamento', NOT_STARTED: 'Não iniciada', PREVIEW: 'Exploração' };
/** Resumo real do servidor; confirmação de troca inclui a identidade da matrícula vista pelo usuário. */
export default function LearningDashboard({ blocked }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [conflict, setConflict] = useState(null);
  const dialog = useRef(null);
  async function load(signal) { setError(''); try { setData(await learningRequest('', undefined, signal)); } catch (e) { if (e.name !== 'AbortError') setError(e.message); } }
  useEffect(() => { const controller = new AbortController(); load(controller.signal); return () => controller.abort(); }, []);
  useEffect(() => { if (conflict) dialog.current?.showModal(); else if (dialog.current?.open) dialog.current.close(); }, [conflict]);
  async function activate(module, expected) {
    setBusy(true); setError('');
    try {
      const value = await learningRequest(`/modules/${module.id}/activate`, { confirmSwitch: Boolean(expected), expectedActiveEnrollmentId: expected || null });
      setData(value); setConflict(null);
      const selected = value.modules.find(m => m.id === module.id);
      const next = selected?.lessons?.find(l => !l.locked && l.state !== 'COMPLETED') || selected?.lessons?.[0];
      if (next) window.location.assign(next.path);
    } catch (e) {
      if (['ACTIVE_MODULE_EXISTS', 'ACTIVE_MODULE_CHANGED'].includes(e.code)) setConflict({ module, active: e.details });
      else setError(e.message);
    } finally { setBusy(false); }
  }
  return <>
    {blocked && <p className="learning-notice" role="status">Esta etapa tem pré-requisitos ou precisa de uma trilha ativa. Veja abaixo o próximo passo disponível.</p>}
    {error && <div className="learning-error" role="alert"><p>{error}</p><button onClick={() => load()} disabled={busy}>Tentar novamente</button></div>}
    {!data && !error && <p role="status">Carregando seu aprendizado…</p>}
    {data && <>
      {data.preview ? <p className="learning-notice">Modo administrador: explore livremente. Esta navegação não cria matrículas, notas ou indicadores de alunos.</p> : <section className="learning-resume" aria-label="Continue seus estudos">
        <div><span>{data.activeModule ? 'TRILHA ATIVA' : 'SEU PRÓXIMO PASSO'}</span><h2>{data.activeModule?.title || 'Vamos começar?'}</h2><p>{data.continueLesson ? data.continueLesson.title : 'Nunca programou? Comece por Lógica de Programação, no mapa do Nivelamento. Ao trocar de trilha, seu histórico será preservado.'}</p></div>
        {data.continueLesson && <Link className="learning-primary" href={data.continueLesson.path}>Continuar de onde parei →</Link>}
      </section>}
      <div className="learning-modules">{data.modules.map(module => <section className="learning-module" key={module.id} aria-labelledby={`module-${module.id}`}>
        <div className="learning-module-top"><div><span>{module.availability === 'tracked' ? `TRILHA · VERSÃO ${module.version}` : module.availability === 'preview' ? 'PRÉVIA SEM TRILHA AVALIATIVA' : 'EM PREPARAÇÃO'}</span><h2 id={`module-${module.id}`}>{module.title}</h2></div>
          {module.availability === 'tracked' && <strong>{module.state === 'ACTIVE' ? 'Ativa' : module.state === 'PAUSED' ? 'Pausada' : module.state === 'COMPLETED' ? 'Concluída' : module.state === 'PREVIEW' ? 'Exploração' : 'Não iniciada'}</strong>}
        </div>
        {module.availability === 'tracked' ? <>
          {!data.preview && <div className="learning-progress"><progress max="100" value={module.percentage} aria-label={`Progresso em ${module.title}`} /><p>{module.completedLessons} de {module.totalLessons} simulações concluídas · {module.percentage}%</p></div>}
          {module.requires ? <p className="learning-notice">Conclua {module.requires} para abrir esta trilha.</p> : module.state !== 'COMPLETED' && <button className="learning-primary" disabled={busy} onClick={() => activate(module)}>{data.preview ? 'Explorar trilha' : module.state === 'PAUSED' ? 'Retomar trilha' : module.state === 'ACTIVE' ? 'Continuar trilha' : 'Começar trilha'}</button>}
          <ol className="learning-lessons">{module.lessons.map(lesson => <li key={lesson.id} className={lesson.locked ? 'is-locked' : ''}>
            <span className="learning-position">{lesson.state === 'COMPLETED' ? '✓' : lesson.position}</span>
            <div><h3>{lesson.title}</h3><p>{lesson.locked ? module.requires ? `Bloqueada · abre depois de ${module.requires}` : 'Bloqueada · conclua as etapas anteriores ou retome a trilha' : stateLabels[lesson.state]}{!data.preview && lesson.bestCorrect > 0 ? ` · Melhor resultado: ${lesson.bestCorrect}/${lesson.totalQuestions}` : ''}</p></div>
            {lesson.locked ? <span aria-label="Etapa bloqueada">🔒</span> : <Link href={lesson.path}>{lesson.state === 'COMPLETED' ? 'Revisar' : 'Abrir'}<span className="learning-sr-only"> {lesson.title}</span> →</Link>}
          </li>)}</ol>
          {module.additionalLessons?.length > 0 && <div><h3>Conteúdo adicional</h3><p>Sua conclusão da versão anterior foi preservada.</p><ul>{module.additionalLessons.map(l => <li key={l.id}>{l.locked ? l.title : <Link href={l.path}>{l.title}</Link>} · {l.locked ? 'Bloqueada' : stateLabels[l.state]}</li>)}</ul></div>}
        </> : <p>{module.availability === 'preview' ? <>Você pode explorar os cenários existentes. Este módulo ainda não tem avaliação ou percentual de conclusão. <Link href={module.path}>Ver prévia →</Link></> : 'A estrutura está preparada para receber uma trilha. Nenhum progresso fictício é exibido.'}</p>}
      </section>)}</div>
    </>}
    <dialog ref={dialog} className="learning-switch" aria-labelledby="switch-title" onCancel={() => !busy && setConflict(null)}>
      {conflict && <><h2 id="switch-title">Trocar de trilha?</h2><p>Vamos pausar {conflict.active?.title} e ativar {conflict.module.title}. Suas conclusões e notas serão preservadas.</p><div><button disabled={busy} onClick={() => setConflict(null)}>Continuar na atual</button><button className="learning-primary" disabled={busy} onClick={() => activate(conflict.module, conflict.active?.id)}>{busy ? 'Salvando…' : 'Confirmar troca'}</button></div></>}
    </dialog>
  </>;
}
