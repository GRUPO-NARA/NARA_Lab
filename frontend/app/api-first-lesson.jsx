'use client';

import LogicLesson from './logic-lesson';
import LogicGuessField from './logic-guess-field';
import GitTerminal from './git-terminal';
import ApiLibrary from './api-library';
import ApiBrowser from './api-browser';
import ApiFirstTheory from './api-first-theory';
import { addressProblem, routeProblem } from './logic-model.mjs';

/** Resultado de cada palpite, na etapa em que ele aparece. */
function compare(step, [first, second]) {
  if (step?.id === 'api-answer') return { expected: first.guess, result: step.state.result };
  if (step?.id === 'missing-answer') return { expected: second.guess, result: step.state.result };
  return null;
}

/** Aula 1 de FastAPI: na parte 1 o aluno escreve a rota; na parte 2, pede um endereço que não existe. */
const lesson = {
  id: 'fastapi-first', base: '/api/fastapi/first', room: 'Balcão da biblioteca', Scene: ApiLibrary, Theory: ApiFirstTheory, Memory: ApiBrowser, Screen: GitTerminal, memoryFirst: true,
  words: { memory: 'Navegador', code: 'main.py', run: 'Abrir a biblioteca', done: 'Pedidos respondidos', back: 'Voltar à API certa' },
  intro: 'Uma API é como o balcão de uma biblioteca: você faz um pedido, e alguém busca e traz a resposta.',
  inputs: [
    { path: '/api/fastapi/first-route/simulations', inCode: true, Field: LogicGuessField, initial: { route: '', guess: '' }, body: ({ route }) => ({ route: route.trim() }), fill: ({ route }) => route.trim() || '?', problem: routeProblem, bubble: '', rejected: 'Comece com a barra e use de 3 a 20 letras minúsculas, como /livros.',
      fields: [{ name: 'route', label: 'Endereço que vai mostrar os livros', placeholder: '/livros', mode: 'text', maxLength: 30, wide: true }], guess: { question: 'Seu palpite: o que o navegador vai mostrar?', options: ['a lista de livros', 'o código da função', 'uma página vazia'] } },
    { inMemory: true, Field: LogicGuessField, initial: { address: '', guess: '' }, body: ({ address }) => ({ address }), problem: addressProblem, bubble: '', rejected: 'Escolha um dos endereços da lista.',
      fields: [{ name: 'address', label: 'Qual endereço você vai pedir?', options: ['/autores', '/revistas', '/filmes'] }], guess: { question: 'Seu palpite: o que a API vai responder?', options: ['a lista de livros', 'erro 404', 'nada, ela desliga'] } }
  ],
  bubble: () => '', compare,
  askAgain: 'Pedir outro endereço', again: 'Começar de novo',
  mistakes: [{ key: 'undecorated', label: 'esquecer o @app.get' }, { key: 'typo', label: 'endereço digitado errado' }, { key: 'offline', label: 'servidor desligado' }],
  quizTitle: 'Mini quiz: rotas e respostas',
  locked: 'Primeiro, veja as duas partes da simulação até o fim: a da rota que existe e a da que não existe. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe criar uma API que responde a pedidos.'
};
export default function ApiFirstLesson() { return <LogicLesson lesson={lesson} />; }
