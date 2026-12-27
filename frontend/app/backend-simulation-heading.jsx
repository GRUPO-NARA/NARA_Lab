'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useLearning } from './learning-provider';
import { LessonQuizForm, useLessonQuiz } from './lesson-quiz';

export default function BackendSimulationHeading({ scenario, title, eyebrow, description, unlocked: localUnlocked, onOpen, className = 'school-intro' }) {
  const learning = useLearning();
  const [open, setOpen] = useState(false);
  const modal = useRef(null);
  const identity = useId();
  const quiz = useLessonQuiz(modal);
  const { questions, unlocked } = quiz;

  useEffect(() => {
    const dialog = modal.current;
    if (open && unlocked) dialog.showModal();
    else if (dialog.open) dialog.close();
  }, [open, unlocked]);

  return <>
    <header className={className}>
      <div className="learning-lesson-status">
        <Link href="/meu-aprendizado">← Meu aprendizado</Link>
        <p role="status">{learning?.lesson?.preview ? 'Exploração administrativa · não altera estatísticas' : learning?.error ? learning.error : learning?.saving ? 'Salvando progresso…' : learning?.lesson?.completed ? 'Simulação concluída · revisão liberada' : unlocked ? 'Visualização salva · quiz liberado' : 'A conclusão será salva após visualizar todas as etapas e aprovar no quiz.'}</p>
        {learning?.error && <button type="button" onClick={learning.retry}>Tentar salvar novamente</button>}
      </div>
      <p className="school-eyebrow">{eyebrow}</p>
      <div className="backend-heading-row"><h1>{title}</h1><div className="backend-quiz-access">
        <button type="button" className="backend-quiz-trigger" disabled={!unlocked} aria-describedby={`${identity}-access`} onClick={() => { if (!unlocked) return; onOpen?.(); setOpen(true); }}>
          <span aria-hidden="true">{unlocked ? '✓' : '🔒'}</span> {questions.length ? `Quiz · ${questions.length} questões` : 'Carregando quiz…'}
        </button>
        <small id={`${identity}-access`}>{unlocked ? 'Liberado · fixe seus conhecimentos' : 'Reproduza todas as etapas até o final para liberar'}</small>
      </div></div>
      <p>{description}</p>
    </header>
    <dialog ref={modal} className="backend-quiz-dialog" aria-labelledby={`${identity}-title`} onCancel={() => setOpen(false)} onClose={() => setOpen(false)}>
      {open && unlocked && <>
        <div className="backend-quiz-top"><div><small>FIXAÇÃO · BACKEND</small><h2 id={`${identity}-title`}>Quiz · {title}</h2></div><button type="button" className="backend-quiz-close" onClick={() => setOpen(false)} aria-label="Fechar quiz">✕</button></div>
        <LessonQuizForm quiz={quiz} onBack={() => setOpen(false)}
          reviewHint="Feche o quiz para acessar Contexto/Objetivo, o inspetor ou rever a simulação. Suas respostas ficam disponíveis durante esta visita."
          perfectHint="Você acertou todas as questões. Experimente outra entrada ou uma falha e explique o resultado com suas próprias palavras." />
      </>}
    </dialog>
  </>;
}
