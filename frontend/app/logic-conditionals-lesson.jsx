'use client';

import LogicLesson from './logic-lesson';
import LogicTurnstile from './logic-turnstile';
import LogicMemory from './logic-memory';
import LogicConditionalsTheory from './logic-conditionals-theory';
import { creditsProblem } from './logic-model.mjs';

/** Aula 4: os créditos digitados decidem se a catraca abre (if) ou se a pessoa vai à recarga (else). */
const lesson = {
  id: 'logic-conditionals', base: '/api/logic/conditionals', room: 'Portaria', Scene: LogicTurnstile, Theory: LogicConditionalsTheory, Memory: LogicMemory,
  intro: 'A catraca só abre para quem tem crédito no cartão. Execute e veja o programa decidir.',
  input: {
    name: 'credits', label: 'Complete a linha: quantos créditos há no cartão?', placeholder: '3', maxLength: 6, mode: 'numeric', bubble: 'Quantos créditos eu tenho?', inCode: true,
    problem: creditsProblem, rejected: 'Use um número inteiro de 0 a 10.'
  },
  bubble: step => ({ spend: 'Entrei!', else: 'Ué, não abriu.', recharge: { text: 'A recarga fica ali.', by: 'clerk' } })[step?.id] || '',
  again: 'Executar de novo com outros créditos', mistake: 'esquecer o recuo',
  other: step => step.state.place === 'inside' ? { label: 'Veja o outro caminho: 0 créditos', value: '0' } : { label: 'Veja o outro caminho: 3 créditos', value: '3' },
  locked: 'Primeiro, veja a simulação até o fim e complete a linha dos créditos. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe fazer um programa tomar decisões.'
};
export default function LogicConditionalsLesson() { return <LogicLesson lesson={lesson} />; }
