'use client';

import LogicLesson from './logic-lesson';
import LogicFactory from './logic-factory';
import LogicObjectsMemory from './logic-objects-memory';
import LogicGuessField from './logic-guess-field';
import LogicObjectsTheory from './logic-objects-theory';
import { batteryProblem, kindProblem } from './logic-model.mjs';

/** Resultado de cada palpite, na etapa em que ele aparece. */
function compare(step, [robot, team]) {
  if (step?.id === 'object-other') return { expected: String(Number(robot.guess)), result: step.state.display[1] };
  if (step?.id === 'family-last') return { expected: team.guess, result: step.state.display[1] };
  return null;
}

/** Aula 8: na parte 1 o aluno define um atributo da Lia; na parte 2, escolhe a classe do Max. */
const lesson = {
  id: 'logic-objects', base: '/api/logic/objects', room: 'Fábrica de robôs', Scene: LogicFactory, Theory: LogicObjectsTheory, Memory: LogicObjectsMemory, memoryFirst: true,
  intro: 'A classe é o projeto, e cada robô é um objeto com as próprias características. Execute, dê seu palpite e acompanhe a ficha de cada um.',
  inputs: [
    { path: '/api/logic/objects-robot/simulations', inCode: true, Field: LogicGuessField, initial: { battery: '', guess: '' }, body: ({ battery }) => ({ battery: battery.trim() }), fill: ({ battery }) => battery.trim() || '?', problem: batteryProblem, bubble: '', rejected: 'Use uma bateria inteira de 30 a 100.',
      fields: [{ name: 'battery', label: 'Bateria da Lia, de 30 a 100', placeholder: '80' }], guess: { question: 'Seu palpite: com quanto a Lia fica?' } },
    { inCode: true, Field: LogicGuessField, initial: { kind: '', guess: '' }, body: ({ kind }) => ({ kind }), fill: ({ kind }) => kind || '?', problem: kindProblem, bubble: '', rejected: 'Escolha Robo, Pintor ou Entregador.',
      fields: [{ name: 'kind', label: 'De qual classe será o Max?', options: ['Robo', 'Pintor', 'Entregador'] }], guess: { question: 'Seu palpite: o que o Max vai fazer?', options: ['espera', 'pinta', 'entrega'] } }
  ],
  bubble: () => '', compare,
  askAgain: 'Mudar a classe do Max', again: 'Executar tudo de novo',
  mistakes: [{ key: 'self', label: 'método sem self' }, { key: 'attribute', label: 'atributo que não existe' }, { key: 'hidden', label: 'atributo protegido' }],
  quizTitle: 'Mini quiz: sintaxe e leitura de código',
  locked: 'Primeiro, veja as duas partes da simulação até o fim: a dos atributos e a da equipe. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe criar suas próprias classes, com atributos e métodos.'
};
export default function LogicObjectsLesson() { return <LogicLesson lesson={lesson} />; }
