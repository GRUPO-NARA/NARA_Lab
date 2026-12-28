'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useLearning } from './learning-provider';
import { learningRequest } from './lib/learning-client.mjs';
import { splitCode } from './logic-model.mjs';
import './backend-quiz.css';

/** Trechos entre crases aparecem como código, em bloco quando têm mais de uma linha; textos sem crases permanecem iguais. */
export function CodeText({ children }) {
  return splitCode(children).map((part, index) => part.code ? <code key={index} className={part.text.includes('\n') ? 'is-block' : undefined}>{part.text}</code> : part.text);
}

/** Estado do quiz fica com quem o exibe, para sobreviver ao fechamento da janela ou à troca de aba. */
export function useLessonQuiz(container) {
  const learning = useLearning();
  const questions = learning?.lesson?.quiz || [];
  const unlocked = Boolean(learning?.lesson?.quizUnlocked);
  const [submitting, setSubmitting] = useState(false), [answers, setAnswers] = useState({}), [result, setResult] = useState(null), [error, setError] = useState('');
  const attempt = useRef(null), identity = useId();

  /** O requestId é reutilizado após falha de rede para não duplicar a tentativa no banco. */
  async function submit(event) {
    event.preventDefault();
    if (!unlocked || result || submitting) return;
    const missing = questions.findIndex((_, index) => answers[index] === undefined);
    if (missing !== -1) { setError('Responda todas as questões antes de corrigir.'); container.current.querySelector(`[name="${identity}-question-${missing}"]`)?.focus(); return; }
    attempt.current ||= crypto.randomUUID(); setSubmitting(true); setError('');
    try {
      const value = await learningRequest(`/lessons/${learning.lesson.id}/attempts`, { requestId: attempt.current, answers: questions.map((_, index) => answers[index]) });
      setResult(value); await learning.refresh().catch(() => {});
    } catch (problem) { setError(problem.message); }
    finally { setSubmitting(false); }
  }
  function choose(index, option) { attempt.current = null; setAnswers(current => ({ ...current, [index]: option })); setError(''); }
  function retry() {
    attempt.current = null;
    setResult(null);
    setAnswers({});
    setError('');
    container.current.scrollTop = 0;
    requestAnimationFrame(() => container.current?.querySelector('input')?.focus());
  }
  return { questions, unlocked, submitting, answers, result, error, identity, submit, choose, retry };
}

/** Perguntas, correção comentada e recomendações. A nota vem sempre do servidor; next troca o caminho sugerido após a aprovação. */
export function LessonQuizForm({ quiz, onBack, reviewHint, perfectHint, next }) {
  const { questions, submitting, answers, result, error, identity, submit, choose, retry } = quiz;
  const resultHeading = useRef(null);
  useEffect(() => { if (result) resultHeading.current?.focus(); }, [result]);
  return <>
    <p className="backend-quiz-intro">{questions.length} questões, uma alternativa por questão. Acerte pelo menos 75% ({Math.ceil(questions.length * .75)} de {questions.length}) para atingir o objetivo. A correção traz explicações e sugestões de revisão.</p>
    {result && <div className={`backend-quiz-result ${result.passed ? 'is-passed' : ''}`}>
      <h3 ref={resultHeading} tabIndex={-1}>{result.passed ? 'Parabéns! Você atingiu o objetivo.' : 'Continue praticando: vamos revisar os pontos que faltaram.'}</h3>
      <p><strong>{result.correct} de {result.total} acertos · {result.percentage.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</strong></p>
      {result.recommendations.length ? <><h4>O que estudar agora</h4><ul>{result.recommendations.map(item => <li key={item.topic}><strong>{item.topic}:</strong> <CodeText>{item.study}</CodeText></li>)}</ul><p>{reviewHint}</p></> : <p>{perfectHint}</p>}
    </div>}
    {result?.passed && !result.preview && (next || <p><Link href="/meu-aprendizado">Ver progresso e próxima etapa →</Link></p>)}
    <form onSubmit={submit} noValidate>
      <div className="backend-quiz-progress" role="status">{result ? 'Correção comentada' : `${Object.keys(answers).length} de ${questions.length} questões respondidas`}</div>
      {questions.map((question, index) => <fieldset key={question.question} className="backend-quiz-question" disabled={Boolean(result) || submitting}>
        <legend><span>Questão {index + 1}</span><CodeText>{question.question}</CodeText></legend>
        {question.options.map((option, optionIndex) => <label key={option} className={result ? optionIndex === result.feedback[index].correctAnswer ? 'is-correct' : answers[index] === optionIndex ? 'is-wrong' : '' : ''}>
          <input type="radio" name={`${identity}-question-${index}`} checked={answers[index] === optionIndex} value={optionIndex} onChange={() => choose(index, optionIndex)} />
          <span><CodeText>{option}</CodeText>{result && optionIndex === result.feedback[index].correctAnswer && <small>Resposta correta</small>}{result && answers[index] === optionIndex && optionIndex !== result.feedback[index].correctAnswer && <small>Sua resposta</small>}</span>
        </label>)}
        {result && <p className="backend-quiz-explanation"><strong>{answers[index] === result.feedback[index].correctAnswer ? 'Você acertou. ' : 'Vamos revisar. '}</strong><CodeText>{result.feedback[index].explanation}</CodeText></p>}
      </fieldset>)}
      {error && <p className="backend-quiz-error" role="alert">{error}</p>}
      <div className="backend-quiz-actions">{result ? <button type="button" onClick={retry}>Tentar novamente</button> : <button type="submit" disabled={submitting}>{submitting ? 'Salvando tentativa…' : 'Corrigir minhas respostas'}</button>}<button type="button" className="backend-quiz-secondary" onClick={onBack}>Voltar à simulação</button></div>
    </form>
  </>;
}
