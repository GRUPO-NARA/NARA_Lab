'use client';

import LogicLesson from './logic-lesson';
import LogicCafeteria from './logic-cafeteria';
import LogicMemory from './logic-memory';
import LogicOperatorsTheory from './logic-operators-theory';
import { paymentProblem } from './logic-model.mjs';

/** Aula 3: o caixa soma o pedido, o aluno informa o pagamento e o programa calcula troco e divisão. */
const lesson = {
  id: 'logic-operators', base: '/api/logic/operators', room: 'Cantina', Scene: LogicCafeteria, Theory: LogicOperatorsTheory, Memory: LogicMemory,
  intro: 'O pedido é: dois sucos e um pastel. Execute e veja o caixa fazer as contas.',
  input: {
    name: 'paid', label: 'Complete a linha: quanto a pessoa vai pagar?', placeholder: '20', maxLength: 6, mode: 'numeric', bubble: 'Vou pagar com quanto?', inCode: true,
    problem: paymentProblem, rejected: 'Use um número inteiro de 18 a 100.'
  },
  bubble: step => ({ change: 'E o meu troco?', 'show-split': 'Metade para cada um!' })[step?.id] || '',
  again: 'Executar de novo com outro pagamento', mistake: 'dividir por zero',
  locked: 'Primeiro, veja a simulação até o fim e complete a linha do pagamento. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe fazer contas em Python.'
};
export default function LogicOperatorsLesson() { return <LogicLesson lesson={lesson} />; }
