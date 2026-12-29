'use client';

import LogicLesson from './logic-lesson';
import LogicGuessField from './logic-guess-field';
import GitTerminal from './git-terminal';
import GitReview from './git-review';
import GitPullPanel from './git-pull-panel';
import GitPullTheory from './git-pull-theory';
import { describeProblem, fixProblem } from './logic-model.mjs';

/** Etapa em que o resultado de cada palpite aparece, na ordem das perguntas; o da descrição só se confirma no merge. */
const reveals = ['pr-merge', 'pr-fix'];
function compare(step, answers) {
  const answer = answers[reveals.indexOf(step?.id)];
  return answer ? { expected: answer.guess, result: step.state.result } : null;
}
const yesOrNo = ['sim', 'não'];
const descriptions = [{ value: 'closes', label: 'Closes #1' }, { value: 'mentions', label: 'Ajuda na tarefa #1' }, { value: 'none', label: 'Atualiza o jogo' }];
const fixes = [{ value: 'same', label: 'mesma branch' }, { value: 'new', label: 'outro pull request' }];
const chosen = (options, value) => options.find(option => option.value === value)?.label || '?';

/** Aula 5 de GitHub: na parte 1 o aluno leva uma issue até o pull request; na parte 2, responde à revisão e une. */
const lesson = {
  id: 'github-pull', base: '/api/git/pull', room: 'Sala de revisão', Scene: GitReview, Theory: GitPullTheory, Memory: GitPullPanel, Console: GitTerminal, memoryFirst: true,
  words: { memory: 'A página no GitHub', run: 'Pegar a tarefa', done: 'Tarefa concluída', back: 'Voltar à tarefa' },
  intro: 'Em equipe, ninguém muda a main sozinho: você propõe em um pull request, um colega revisa e só então o trabalho é unido.',
  inputs: [
    { path: '/api/git/pull-open/simulations', inCode: true, Field: LogicGuessField, initial: { description: '', guess: '' }, body: ({ description }) => ({ description }), fill: ({ description }) => chosen(descriptions, description), problem: describeProblem, bubble: '', rejected: 'Escolha a descrição do pull request.',
      fields: [{ name: 'description', label: 'O que você escreve na descrição?', options: descriptions }], guess: { question: 'Seu palpite: quando o pull request for unido, a issue #1 vai fechar sozinha?', options: yesOrNo } },
    { inCode: true, Field: LogicGuessField, initial: { fix: '', guess: '' }, body: ({ fix }) => ({ fix }), fill: ({ fix }) => chosen(fixes, fix), problem: fixProblem, bubble: '', rejected: 'Escolha por onde vai a correção.',
      fields: [{ name: 'fix', label: 'Por onde vai a correção?', options: fixes }], guess: { question: 'Seu palpite: depois do git push, a correção aparece no pull request #2?', options: yesOrNo } }
  ],
  bubble: () => '', compare,
  askAgain: 'Corrigir de outro jeito', again: 'Começar de novo',
  mistakes: [{ key: 'direct', label: 'commit direto na main' }, { key: 'blocked', label: 'pull request com conflito' }, { key: 'stale', label: 'esquecer o git pull' }],
  quizTitle: 'Mini quiz: issues, pull request e leitura',
  locked: 'Primeiro, veja as duas partes da simulação até o fim: a de abrir o pull request e a da revisão. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe levar uma tarefa da issue até a main, como uma equipe faz.'
};
export default function GitPullLesson() { return <LogicLesson lesson={lesson} />; }
