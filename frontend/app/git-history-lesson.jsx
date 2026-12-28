'use client';

import LogicLesson from './logic-lesson';
import LogicGuessField from './logic-guess-field';
import GitTerminal from './git-terminal';
import GitArchive from './git-archive';
import GitHistoryPanel from './git-history-panel';
import GitHistoryTheory from './git-history-theory';
import { patternProblem, revertProblem } from './logic-model.mjs';

/** Resultado de cada palpite, na etapa em que ele aparece. */
function compare(step, [first, second]) {
  const { result } = step?.state || {};
  if (step?.id === 'history-ignore') return { expected: first.guess, result };
  if (step?.id === 'history-end') return { expected: second.guess, result };
  return null;
}

/** Aula 2 de GitHub: na parte 1 o aluno escreve o .gitignore; na parte 2, escolhe o commit que será desfeito. */
const lesson = {
  id: 'github-history', base: '/api/git/history', room: 'Arquivo de fotos', Scene: GitArchive, Theory: GitHistoryTheory, Memory: GitHistoryPanel, Console: GitTerminal, memoryFirst: true,
  words: { memory: 'O que mudou e onde está', run: 'Abrir o terminal', done: 'Comandos concluídos', back: 'Voltar aos comandos certos' },
  intro: 'As fotos dos commits ficam guardadas aqui. Vamos comparar versões, desfazer enganos e deixar a senha fora do Git.',
  inputs: [
    { path: '/api/git/history-ignore/simulations', inCode: true, Field: LogicGuessField, initial: { pattern: '', guess: '' }, body: ({ pattern }) => ({ pattern }), fill: ({ pattern }) => pattern || '?', problem: patternProblem, bubble: '', rejected: 'Escolha senhas.txt, *.txt ou *.py.',
      fields: [{ name: 'pattern', label: 'Que linha você quer no .gitignore?', options: ['senhas.txt', '*.txt', '*.py'] }], guess: { question: 'Seu palpite: quantos arquivos novos somem do git status?', options: ['nenhum', '1 arquivo', '2 arquivos'] } },
    { inCode: true, Field: LogicGuessField, initial: { commit: '', guess: '' }, body: ({ commit }) => ({ commit }), fill: ({ commit }) => commit || '?', problem: revertProblem, bubble: '', rejected: 'Escolha um dos dois commits.',
      fields: [{ name: 'commit', label: 'Qual commit você quer desfazer?', options: [{ value: 'b4ce1d7', label: 'b4ce1d7 · Limita os palpites' }, { value: 'e25a9c3', label: 'e25a9c3 · Ignora as senhas' }] }], guess: { question: 'Seu palpite: quantas fotos ficam na parede?', options: ['2 fotos', '3 fotos', '4 fotos'] } }
  ],
  bubble: () => '', compare,
  askAgain: 'Desfazer outro commit', again: 'Começar de novo',
  mistakes: [{ key: 'misspelled', label: 'nome do arquivo errado' }, { key: 'unsaved', label: 'revert com mudança não guardada' }, { key: 'late', label: '.gitignore tarde demais' }],
  quizTitle: 'Mini quiz: comandos e leitura do terminal',
  locked: 'Primeiro, veja as duas partes da simulação até o fim: a do .gitignore e a do git revert. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe comparar versões e desfazer enganos sem perder o histórico.'
};
export default function GitHistoryLesson() { return <LogicLesson lesson={lesson} />; }
