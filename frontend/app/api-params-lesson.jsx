'use client';

import LogicLesson from './logic-lesson';
import LogicGuessField from './logic-guess-field';
import GitTerminal from './git-terminal';
import ApiShelves from './api-shelves';
import ApiBrowser from './api-browser';
import ApiParamsTheory from './api-params-theory';
import { choiceProblem } from './logic-model.mjs';

/** Resultado de cada palpite, na etapa em que ele aparece. */
const answersAt = ['param-answer', 'filter-answer', 'type-answer'];
function compare(step, answers) {
  const index = answersAt.indexOf(step?.id);
  return index < 0 || !answers[index] ? null : { expected: answers[index].guess, result: step.state.result };
}

/** O endereço do navegador é montado com a escolha do aluno. */
const chosen = value => 'author' in value ? `/livros?autor=${value.author || '__'}` : `/livros/${value.book || value.number || '__'}`;
const Browser = ({ value, ...props }) => <ApiBrowser {...props} value={{ address: chosen(value) }} />;

/** Aula 2 de FastAPI: um livro pelo número, a lista filtrada pelo autor e um valor do tipo errado. */
const lesson = {
  id: 'fastapi-params', base: '/api/fastapi/params', room: 'Estantes da biblioteca', Scene: ApiShelves, Theory: ApiParamsTheory, Memory: Browser, Screen: GitTerminal, memoryFirst: true,
  words: { memory: 'Navegador', code: 'main.py', run: 'Abrir as estantes', done: 'Pedidos respondidos', back: 'Voltar à API certa' },
  intro: 'Na aula 1, a API devolvia todos os livros. Agora você vai pedir um livro só e filtrar a lista.',
  inputs: [
    { path: '/api/fastapi/params-path/simulations', inMemory: true, Field: LogicGuessField, initial: { book: '', guess: '' }, body: ({ book }) => ({ book: Number(book) }), problem: choiceProblem('book', 'Escolha o número do livro.', 'qual livro volta?'), bubble: '', rejected: 'Escolha um dos números da lista.',
      fields: [{ name: 'book', label: 'Qual número vai no endereço?', options: ['1', '2', '3'] }], guess: { question: 'Seu palpite: qual livro volta?', options: ['Dom Casmurro', 'O Quinze', 'Quincas Borba'] } },
    { path: '/api/fastapi/params-query/simulations', inMemory: true, Field: LogicGuessField, initial: { author: '', guess: '' }, body: ({ author }) => ({ author }), problem: choiceProblem('author', 'Escolha o autor do filtro.', 'quantos livros voltam?'), bubble: '', rejected: 'Escolha um dos autores da lista.',
      fields: [{ name: 'author', label: 'Qual autor vai no filtro?', options: ['Machado', 'Rachel', 'Clarice'] }], guess: { question: 'Seu palpite: quantos livros voltam?', options: ['nenhum livro', '1 livro', '2 livros', '3 livros'] } },
    { inMemory: true, Field: LogicGuessField, initial: { number: '', guess: '' }, body: ({ number }) => ({ number }), problem: choiceProblem('number', 'Escolha o que vai no lugar do número.', 'o que a API vai responder?'), bubble: '', rejected: 'Escolha um dos endereços da lista.',
      fields: [{ name: 'number', label: 'O que vai no lugar do número?', options: ['dois', '2.5'] }], guess: { question: 'Seu palpite: o que a API vai responder?', options: ['o livro 2', 'erro 404', 'erro 422'] } }
  ],
  bubble: () => '', compare,
  askAgain: 'Trocar o último pedido', again: 'Começar de novo',
  mistakes: [{ key: 'names', label: 'nomes diferentes' }, { key: 'order', label: 'rotas na ordem errada' }, { key: 'ghost', label: 'livro que não existe' }],
  quizTitle: 'Mini quiz: parâmetros',
  locked: 'Primeiro, veja as três partes da simulação até o fim: um livro, o filtro e o tipo errado. O quiz abre em seguida.',
  perfect: 'Você acertou todas. Agora você já sabe criar uma API que responde ao que cada pessoa pede.'
};
export default function ApiParamsLesson() { return <LogicLesson lesson={lesson} />; }
