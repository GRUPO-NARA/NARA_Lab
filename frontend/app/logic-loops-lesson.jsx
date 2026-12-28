'use client';

import LogicLesson from './logic-lesson';
import LogicPrinter from './logic-printer';
import LogicMemory from './logic-memory';
import LogicRangeField from './logic-range-field';
import LogicLoopsTheory from './logic-loops-theory';
import { queueProblem, rangeProblem, rangeText } from './logic-model.mjs';

/** Ao fim, a aula sugere a forma do range que vem depois da que o aluno usou. */
const nextRange = { 1: ['0', '2'], 2: ['0', '4', '2'], 3: ['3'] };

/** Aula 5: na parte 1 o aluno monta o range do for; na parte 2, informa a fila do while. */
const lesson = {
  id: 'logic-loops', base: '/api/logic/loops', room: 'Sala da impressora', Scene: LogicPrinter, Theory: LogicLoopsTheory, Memory: LogicMemory,
  intro: 'Quatro pessoas esperam o crachá. Execute e veja o programa repetir as mesmas linhas, sem copiar nada.',
  inputs: [
    { name: 'range', path: '/api/logic/loops-range/simulations', initial: [''], inCode: true, Field: LogicRangeField, fill: rangeText, problem: rangeProblem, bubble: '', rejected: 'Use números que cabem na sala: lugares de 0 a 3 e fim até 4.' },
    { name: 'queue', label: 'Complete a linha: quantas pessoas entram na fila?', placeholder: '3', maxLength: 4, mode: 'numeric', bubble: '', inCode: true, problem: queueProblem, rejected: 'Use um número inteiro de 0 a 4.' }
  ],
  bubble: () => '',
  again: 'Executar de novo com outros números',
  mistakes: [{ key: 'mistake', label: 'aspas no range' }, { key: 'endless', label: 'while sem fim' }],
  other: (step, [range]) => { const value = nextRange[range.length]; return { label: `Agora tente range(${rangeText(value)})`, value }; },
  locked: 'Primeiro, veja as duas partes da simulação até o fim: a do for e a do while. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe fazer um programa repetir o trabalho por você.'
};
export default function LogicLoopsLesson() { return <LogicLesson lesson={lesson} />; }
