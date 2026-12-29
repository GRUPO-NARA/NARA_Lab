'use client';

import LogicLesson from './logic-lesson';
import LogicWorkshop from './logic-workshop';
import LogicMemory from './logic-memory';
import LogicGuessField from './logic-guess-field';
import LogicFunctionsTheory from './logic-functions-theory';
import { gradesProblem, minimumProblem, sameNumber } from './logic-model.mjs';

const standard = 'não informar', approvals = n => `${n} ${n === 1 ? 'aprovação' : 'aprovações'}`;

/** Resultado de cada palpite, na etapa em que ele aparece. */
function compare(step, [grades, minimum]) {
  if (step?.id === 'average-store') { const result = step.state.display[1]; return { expected: sameNumber(grades.guess, result) ? result : grades.guess.trim(), result }; }
  if (step?.id === 'class-last') return { expected: approvals(Number(minimum.guess)), result: approvals(step.state.output.filter(line => line.endsWith(' aprovado')).length) };
  return null;
}

/** Aula 7: na parte 1 o aluno chama a função com duas notas; na parte 2, informa a nota mínima ou usa o valor padrão. */
const lesson = {
  id: 'logic-functions', base: '/api/logic/functions', room: 'Oficina', Scene: LogicWorkshop, Theory: LogicFunctionsTheory, Memory: LogicMemory,
  intro: 'Uma função é uma máquina que você cria uma vez e usa quando quiser. Execute, dê seu palpite e siga o destaque do código.',
  inputs: [
    { path: '/api/logic/functions-average/simulations', inCode: true, Field: LogicGuessField, blank: '____, ____', initial: { first: '', second: '', guess: '' }, body: ({ first, second }) => ({ first: first.trim(), second: second.trim() }), fill: ({ first, second }) => `${first.trim() || '?'}, ${second.trim() || '?'}`, problem: gradesProblem, bubble: '', rejected: 'Use notas inteiras de 0 a 10.',
      fields: [{ name: 'first', label: 'Primeira nota, para a', placeholder: '8' }, { name: 'second', label: 'Segunda nota, para b', placeholder: '6' }], guess: { question: 'Seu palpite: qual será a média?' } },
    { inCode: true, Field: LogicGuessField, blank: ', ____', initial: { minimum: '', guess: '' }, body: ({ minimum }) => ({ minimum: minimum === standard ? '' : minimum }), fill: ({ minimum }) => minimum === standard ? '' : `, ${minimum || '?'}`, problem: minimumProblem, bubble: '', rejected: 'Escolha 5, 6 ou 7, ou não informe a nota mínima.',
      fields: [{ name: 'minimum', label: 'Qual nota mínima você informa?', options: [standard, '5', '6', '7'] }], guess: { question: 'Seu palpite: quantas pessoas serão aprovadas?', options: ['1', '2', '3'] } }
  ],
  bubble: () => '', compare,
  askAgain: 'Mudar a nota mínima', again: 'Executar tudo de novo',
  mistakes: [{ key: 'missing', label: 'falta um valor' }, { key: 'printed', label: 'print no lugar de return' }, { key: 'scope', label: 'variável fora da função' }],
  quizTitle: 'Mini quiz: sintaxe e leitura de código',
  locked: 'Primeiro, veja as duas partes da simulação até o fim: a da média e a da turma. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe criar as suas próprias funções.'
};
export default function LogicFunctionsLesson() { return <LogicLesson lesson={lesson} />; }
