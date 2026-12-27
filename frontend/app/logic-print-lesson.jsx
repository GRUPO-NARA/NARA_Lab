'use client';

import LogicLesson from './logic-lesson';
import LogicReception from './logic-reception';
import LogicPrintTheory from './logic-print-theory';

const Memory = ({ state }) => <div><code key={state?.name || ''} className={state?.name ? 'is-filled' : ''}>nome = {state?.name ? `"${state.name}"` : '?'}</code><p>{state?.name ? 'Sua resposta está guardada em nome.' : 'Sua resposta será guardada aqui.'}</p></div>;

/** Aula 1: o input para o programa até o aluno responder. */
const lesson = {
  id: 'logic-print-input', base: '/api/logic/print-input', room: 'Recepção', Scene: LogicReception, Theory: LogicPrintTheory, Memory,
  intro: 'O programa da recepção tem três linhas. Execute e acompanhe uma linha de cada vez.',
  input: {
    name: 'name', label: 'Sua resposta: qual é o seu nome?', placeholder: 'Digite seu nome', maxLength: 30, bubble: 'Sua vez de responder!',
    problem: value => value.trim() ? '' : 'Digite seu nome para o programa continuar.', rejected: 'Digite um nome de até 30 letras.'
  },
  bubble: step => step?.id === 'store' ? step.state.name : step?.id === 'greet' ? 'Ele guardou meu nome!' : '',
  again: 'Executar de novo com outro nome', mistake: 'esquecer as aspas',
  locked: 'Primeiro, veja a simulação até o fim e responda à pergunta do programa. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe fazer um programa falar e escutar.'
};
export default function LogicPrintLesson() { return <LogicLesson lesson={lesson} />; }
