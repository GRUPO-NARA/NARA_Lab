'use client';

import LogicLesson from './logic-lesson';
import LogicStoreroom from './logic-storeroom';
import LogicMemory from './logic-memory';
import LogicGuessField from './logic-guess-field';
import LogicStructuresTheory from './logic-structures-theory';
import { orderProblem, positionProblem } from './logic-model.mjs';

const pieces = ['cabo', 'sensor', 'placa', 'motor'];
const endings = { 'order-deliver': 'Entregue', 'order-short': 'Só temos', 'order-missing': 'Peça não cadastrada' };

/** Aula 6: na parte 1 o aluno escolhe a posição da lista; na parte 2, faz um pedido ao dicionário. Nas duas, dá um palpite antes. */
const lesson = {
  id: 'logic-structures', base: '/api/logic/structures', room: 'Almoxarifado', Scene: LogicStoreroom, Theory: LogicStructuresTheory, Memory: LogicMemory,
  intro: 'Uma variável pode guardar várias peças de uma vez. Execute, dê seu palpite e veja se acertou.',
  inputs: [
    { path: '/api/logic/structures-list/simulations', inCode: true, Field: LogicGuessField, initial: { position: '', guess: '' }, body: ({ position }) => ({ position }), fill: ({ position }) => position || '?', problem: positionProblem, bubble: '', rejected: 'Escolha uma posição de 0 a 3.',
      fields: [{ name: 'position', label: 'Qual posição da lista?', options: ['0', '1', '2', '3'] }], guess: { question: 'Seu palpite: o que vai aparecer na tela?', options: pieces } },
    { inCode: true, Field: LogicGuessField, initial: { order: '', quantity: '', guess: '' }, body: ({ order, quantity }) => ({ order, quantity }), fill: ({ order, quantity }, line) => (line.startsWith('pedido') ? order : quantity.trim()) || '?', problem: orderProblem, bubble: '', rejected: 'Escolha uma peça e uma quantidade de 1 a 9.',
      fields: [{ name: 'order', label: 'Qual peça ele pede?', options: pieces }, { name: 'quantity', label: 'Quantas?', placeholder: '2' }], guess: { question: 'Seu palpite: qual mensagem vai aparecer?', options: Object.values(endings) } }
  ],
  bubble: () => '',
  compare: (step, [list, order]) => step?.id === 'list-read' ? { expected: list.guess, result: step.state.display[1] } : order && endings[step?.id] ? { expected: order.guess, result: endings[step.id] } : null,
  askAgain: 'Fazer outro pedido', again: 'Executar tudo de novo',
  mistakes: [{ key: 'position', label: 'posição que não existe' }, { key: 'key', label: 'chave que não existe' }, { key: 'tuple', label: 'mudar uma tupla' }],
  quizTitle: 'Mini quiz: sintaxe e leitura de código',
  locked: 'Primeiro, veja as duas partes da simulação até o fim: a da lista e a do dicionário. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe guardar e procurar muitos dados em um programa.'
};
export default function LogicStructuresLesson() { return <LogicLesson lesson={lesson} />; }
