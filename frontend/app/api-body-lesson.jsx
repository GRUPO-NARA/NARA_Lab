'use client';

import LogicLesson from './logic-lesson';
import LogicGuessField from './logic-guess-field';
import GitTerminal from './git-terminal';
import ApiReceiving from './api-receiving';
import ApiBrowser from './api-browser';
import ApiBodyTheory from './api-body-theory';
import { choiceProblem } from './logic-model.mjs';

/** Resultado de cada palpite, na etapa em que ele aparece. */
const answersAt = ['body-answer', 'wrong-answer', 'list-answer'];
function compare(step, answers) {
  const index = answersAt.indexOf(step?.id);
  return index < 0 || !answers[index] ? null : { expected: answers[index].guess, result: step.state.result };
}

/** As fichas são enviadas pela página /docs; a lista é pedida pelo endereço. */
const Browser = ({ value, ...props }) => <ApiBrowser {...props} value={{ address: 'title' in value || 'problem' in value ? '/docs' : '/livros' }} />;

/** Aula 3 de FastAPI: uma ficha certa, uma ficha com problema e a conferência da lista. O aluno escolhe entre fichas prontas; o JSON ele escreve no próprio computador. */
const lesson = {
  id: 'fastapi-body', base: '/api/fastapi/body', room: 'Recebimento de livros', Scene: ApiReceiving, Theory: ApiBodyTheory, Memory: Browser, Screen: GitTerminal, memoryFirst: true,
  words: { memory: 'Navegador', code: 'main.py', run: 'Abrir o recebimento', done: 'Livros conferidos', back: 'Voltar à API certa' },
  intro: 'Até aqui, a API só entregava livros. Agora ela vai receber um livro novo, conferir a ficha e guardar.',
  inputs: [
    { path: '/api/fastapi/body-send/simulations', inMemory: true, Field: LogicGuessField, initial: { title: '', guess: '' }, body: ({ title }) => ({ title }), problem: choiceProblem('title', 'Escolha o livro que você vai doar.', 'qual código volta?'), bubble: '', rejected: 'Escolha um dos livros da lista.',
      fields: [{ name: 'title', label: 'Qual livro você vai doar?', options: ['Vidas Secas', 'Capitães da Areia', 'Iracema'] }], guess: { question: 'Seu palpite: qual código volta?', options: ['200 OK', '201 Created', '404 Not Found'] } },
    { path: '/api/fastapi/body-check/simulations', inMemory: true, Field: LogicGuessField, initial: { problem: '', guess: '' }, body: ({ problem }) => ({ problem }), problem: choiceProblem('problem', 'Escolha o problema da ficha.', 'o livro entra na estante?'), bubble: '', rejected: 'Escolha um dos problemas da lista.',
      fields: [{ name: 'problem', label: 'Qual é o problema da ficha?', options: [{ value: 'sem o ano', label: 'sem o ano' }, { value: 'ano mil', label: 'ano: "mil"' }] }], guess: { question: 'Seu palpite: o livro entra na estante?', options: ['entra', 'não entra'] } },
    { inMemory: true, Field: LogicGuessField, initial: { guess: '' }, body: () => ({}), problem: choiceProblem('guess', 'Dê seu palpite: quantos livros há na lista? Errar não atrapalha.', ''), bubble: '', rejected: 'Não foi possível pedir a lista. Tente de novo.',
      fields: [], guess: { question: 'Seu palpite: quantos livros há na lista?', options: ['3 livros', '4 livros', '5 livros'] } }
  ],
  bubble: () => '', compare,
  askAgain: 'Pedir a lista de novo', again: 'Começar de novo',
  mistakes: [{ key: 'verb', label: 'get no lugar de post' }, { key: 'loose', label: 'sem o BaseModel' }, { key: 'comma', label: 'vírgula sobrando' }],
  quizTitle: 'Mini quiz: receber dados',
  locked: 'Primeiro, veja as três partes da simulação até o fim: a ficha certa, a ficha com problema e a lista. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora sua API já recebe dados e recusa o que vem errado.'
};
export default function ApiBodyLesson() { return <LogicLesson lesson={lesson} />; }
