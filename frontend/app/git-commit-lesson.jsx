'use client';

import LogicLesson from './logic-lesson';
import LogicGuessField from './logic-guess-field';
import GitTerminal from './git-terminal';
import GitStudio from './git-studio';
import GitAreas from './git-areas';
import GitCommitTheory from './git-commit-theory';
import { messageProblem, targetProblem } from './logic-model.mjs';

/** Resultado de cada palpite, na etapa em que ele aparece. */
function compare(step, [first, second]) {
  const { result } = step?.state || {};
  if (step?.id === 'commit-photo') return { expected: first.guess, result: result === '1' ? '1 arquivo' : `${result} arquivos` };
  if (step?.id === 'commit-log') return { expected: second.guess, result };
  return null;
}

/** Aula 1 de GitHub: na parte 1 o aluno escolhe o que preparar; na parte 2, escreve a mensagem do segundo commit. */
const lesson = {
  id: 'github-commit', base: '/api/git/commit', room: 'Estúdio de fotos', Scene: GitStudio, Theory: GitCommitTheory, Memory: GitAreas, Console: GitTerminal, memoryFirst: true,
  words: { memory: 'Onde está cada arquivo', run: 'Abrir o terminal', done: 'Comandos concluídos', back: 'Voltar aos comandos certos' },
  intro: 'Um commit é como uma foto do seu projeto. O git add escolhe quem sobe no palco, e o git commit tira a foto.',
  inputs: [
    { path: '/api/git/commit-first/simulations', inCode: true, Field: LogicGuessField, initial: { target: '', guess: '' }, body: ({ target }) => ({ target }), fill: ({ target }) => target || '?', problem: targetProblem, bubble: '', rejected: 'Escolha jogo.py, README.md ou o ponto.',
      fields: [{ name: 'target', label: 'O que você quer preparar?', options: ['jogo.py', 'README.md', { value: '.', label: '. (tudo da pasta)' }] }], guess: { question: 'Seu palpite: quantos arquivos vão sair na foto?', options: ['1 arquivo', '2 arquivos', '3 arquivos'] } },
    { inCode: true, Field: LogicGuessField, initial: { message: '', guess: '' }, body: ({ message }) => ({ message: message.trim() }), fill: ({ message }) => message || '?', problem: messageProblem, bubble: '', rejected: 'Use de 3 a 50 letras, números ou pontuação simples na mensagem.',
      fields: [{ name: 'message', label: 'Mensagem do commit', placeholder: 'Limita os palpites', mode: 'text', maxLength: 60, wide: true }], guess: { question: 'Seu palpite: o que acontece com a primeira foto?', options: ['continua guardada', 'é substituída', 'é apagada'] } }
  ],
  bubble: () => '', compare,
  askAgain: 'Escrever outra mensagem', again: 'Começar de novo',
  mistakes: [{ key: 'unstaged', label: 'commit sem git add' }, { key: 'outside', label: 'pasta sem git init' }, { key: 'identity', label: 'Git sem seu nome' }],
  quizTitle: 'Mini quiz: comandos e leitura do terminal',
  locked: 'Primeiro, veja as duas partes da simulação até o fim: a do primeiro commit e a do segundo. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe guardar o histórico dos seus projetos.'
};
export default function GitCommitLesson() { return <LogicLesson lesson={lesson} />; }
