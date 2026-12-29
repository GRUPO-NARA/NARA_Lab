'use client';

import LogicLesson from './logic-lesson';
import LogicGuessField from './logic-guess-field';
import GitTerminal from './git-terminal';
import GitBenches from './git-benches';
import GitBranchesPanel from './git-branches-panel';
import GitBranchesTheory from './git-branches-theory';
import { backProblem, lineProblem, mainProblem } from './logic-model.mjs';

/** Etapa em que o resultado de cada palpite aparece, na ordem das perguntas. */
const reveals = ['branch-back', 'branch-merge', 'branch-edited'];
function compare(step, answers) {
  const answer = answers[reveals.indexOf(step?.id)];
  return answer ? { expected: answer.guess, result: step.state.result } : null;
}
const yesOrNo = ['sim', 'não'];

/** Aula 4 de GitHub: na parte 1 o aluno cria uma branch e junta à main; na parte 2, resolve um conflito. */
const lesson = {
  id: 'github-branches', base: '/api/git/branches', room: 'Duas bancadas', Scene: GitBenches, Theory: GitBranchesTheory, Memory: GitBranchesPanel, Console: GitTerminal, memoryFirst: true,
  words: { memory: 'As duas linhas', run: 'Abrir o terminal', done: 'Comandos concluídos', back: 'Voltar aos comandos certos' },
  intro: 'Uma branch é uma linha de trabalho separada, como uma segunda bancada: você testa a ideia sem mexer no que já funciona.',
  inputs: [
    { next: 'returned', inCode: true, Field: LogicGuessField, initial: { guess: '' }, body: () => ({}), fill: () => '', problem: backProblem, bubble: '',
      fields: [], guess: { question: 'Seu palpite: na main, a pergunta continua com “De 1 a 10”?', options: yesOrNo } },
    { path: '/api/git/branches-merge/simulations', inCode: true, Field: LogicGuessField, initial: { main: '', guess: '' }, body: ({ main }) => ({ main }), fill: ({ main }) => ({ same: 'nada mudou', other: 'mudou o README.md' })[main] || '?', problem: mainProblem, bubble: '', rejected: 'Escolha o que aconteceu na main.',
      fields: [{ name: 'main', label: 'O que aconteceu na main enquanto isso?', options: [{ value: 'same', label: 'nada mudou' }, { value: 'other', label: 'mudou o README.md' }] }], guess: { question: 'Seu palpite: o git merge vai criar um commit de união?', options: yesOrNo } },
    { inCode: true, Field: LogicGuessField, initial: { line: '', guess: '' }, body: ({ line }) => ({ line }), fill: ({ line }) => ({ main: 'a da main', dicas: 'a de dicas', both: 'as duas combinadas' })[line] || '?', problem: lineProblem, bubble: '', rejected: 'Escolha a linha que fica no jogo.py.',
      fields: [{ name: 'line', label: 'Qual linha fica no jogo.py?', options: [{ value: 'main', label: 'a da main' }, { value: 'dicas', label: 'a de dicas' }, { value: 'both', label: 'as duas combinadas' }] }], guess: { question: 'Seu palpite: ao salvar o arquivo sem as marcas, o Git já sabe que o conflito acabou?', options: yesOrNo } }
  ],
  bubble: () => '', compare,
  askAgain: 'Escolher outra linha', again: 'Começar de novo',
  mistakes: [{ key: 'dirty', label: 'trocar de branch sem guardar' }, { key: 'unresolved', label: 'commit com conflito aberto' }, { key: 'forgotten', label: 'marca esquecida no arquivo' }],
  quizTitle: 'Mini quiz: comandos e leitura do terminal',
  locked: 'Primeiro, veja as duas partes da simulação até o fim: a de criar e juntar e a do conflito. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe trabalhar em branches e resolver um conflito.'
};
export default function GitBranchesLesson() { return <LogicLesson lesson={lesson} />; }
