'use client';

import LogicLesson from './logic-lesson';
import LogicLockers from './logic-lockers';
import LogicMemory from './logic-memory';
import LogicVariablesTheory from './logic-variables-theory';
import { ageProblem } from './logic-model.mjs';

/** Aula 2: o aluno completa uma linha do código e troca o valor de uma variável. */
const lesson = {
  id: 'logic-variables', base: '/api/logic/variables', room: 'Armários', Scene: LogicLockers, Theory: LogicVariablesTheory, Memory: LogicMemory,
  intro: 'Os quatro armários estão vazios. Execute e veja cada linha guardar um valor.',
  input: {
    name: 'age', label: 'Complete a linha: idade recebe qual número?', placeholder: '19', maxLength: 6, mode: 'numeric', bubble: 'Complete a linha 6!', inCode: true,
    problem: ageProblem, rejected: 'Use um número inteiro de 1 a 120, diferente de 18.'
  },
  bubble: step => step?.id === 'replace' ? 'O valor foi trocado!' : step?.id === 'show-again' ? 'Agora mostra o novo!' : '',
  again: 'Executar de novo com outra idade', mistake: 'juntar texto com número',
  locked: 'Primeiro, veja a simulação até o fim e complete a linha que falta no código. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe guardar valores e reconhecer os tipos.'
};
export default function LogicVariablesLesson() { return <LogicLesson lesson={lesson} />; }
