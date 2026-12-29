'use client';

import LogicLesson from './logic-lesson';
import LogicGuessField from './logic-guess-field';
import GitTerminal from './git-terminal';
import GitPost from './git-post';
import GitRemotePanel from './git-remote-panel';
import GitRemoteTheory from './git-remote-theory';
import { receiveProblem, sendProblem } from './logic-model.mjs';

/** Resultado de cada palpite, na etapa em que ele aparece. */
function compare(step, [first, second]) {
  const { result } = step?.state || {};
  if (step?.id === 'remote-send') return { expected: first.guess, result };
  if (result && ['remote-fetch', 'remote-pull', 'remote-refused'].includes(step?.id)) return { expected: second.guess, result };
  return null;
}

/** Aula 3 de GitHub: na parte 1 o aluno escolhe quantos commits envia; na parte 2, como recebe a novidade do colega. */
const lesson = {
  id: 'github-remote', base: '/api/git/remote', room: 'Correio', Scene: GitPost, Theory: GitRemoteTheory, Memory: GitRemotePanel, Console: GitTerminal, memoryFirst: true,
  words: { memory: 'Onde está cada commit', run: 'Abrir o terminal', done: 'Comandos concluídos', back: 'Voltar aos comandos certos' },
  intro: 'O commit guarda no seu computador. Para chegar ao GitHub, ele precisa ser enviado, como um pacote no correio.',
  inputs: [
    { path: '/api/git/remote-push/simulations', inCode: true, Field: LogicGuessField, initial: { commits: '', guess: '' }, body: ({ commits }) => ({ commits }), fill: ({ commits }) => commits || '?', problem: sendProblem, bubble: '', rejected: 'Escolha 0, 1 ou 2 commits.',
      fields: [{ name: 'commits', label: 'Quantos commits você faz antes do git push?', options: ['0', '1', '2'] }], guess: { question: 'Seu palpite: quantos pacotes chegam à agência?', options: ['nenhum', '1 pacote', '2 pacotes'] } },
    { inCode: true, Field: LogicGuessField, initial: { command: '', guess: '' }, body: ({ command }) => ({ command }), fill: ({ command }) => command || '?', problem: receiveProblem, bubble: '', rejected: 'Escolha git fetch, git pull ou git push.',
      fields: [{ name: 'command', label: 'Qual comando você usa primeiro?', options: [{ value: 'fetch', label: 'git fetch' }, { value: 'pull', label: 'git pull' }, { value: 'push', label: 'git push' }] }], guess: { question: 'Seu palpite: depois dele, o README.md aparece na sua pasta?', options: ['sim', 'não'] } }
  ],
  bubble: () => '', compare,
  askAgain: 'Usar outro comando', again: 'Começar de novo',
  mistakes: [{ key: 'address', label: 'push sem endereço' }, { key: 'repeated', label: 'endereço cadastrado duas vezes' }, { key: 'diverged', label: 'os dois fizeram commits' }],
  quizTitle: 'Mini quiz: comandos e leitura do terminal',
  locked: 'Primeiro, veja as duas partes da simulação até o fim: a de enviar e a de baixar. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe enviar seu trabalho e receber o da equipe.'
};
export default function GitRemoteLesson() { return <LogicLesson lesson={lesson} />; }
