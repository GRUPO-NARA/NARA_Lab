import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { logicQuizzes } from '../app/logic-quiz-data.mjs';
import { logicTrail, backendTrail, lessonByPath } from '../app/learning-catalog.mjs';
import { learningPages, protectedStatePaths, simulationPaths, safeReturnPath } from '../app/lib/access-policy.mjs';
import { people } from '../app/room-motion.mjs';
import { journeyState, logicRooms, stops, drawAnother } from '../app/modulos/nivelamento/journey-model.mjs';
import { journeyMaps } from '../app/modulos/nivelamento/journey-map.mjs';
import { learningRouteAllowed } from '../app/lib/access-policy.mjs';
import { splitCode, openingViewed, panelFontSize, highlight, ageProblem, paymentProblem } from '../app/logic-model.mjs';

const catalog = JSON.parse(await readFile(new URL('../../backend/src/main/resources/learning/catalog.json', import.meta.url), 'utf8'));

test('mini quiz de sintaxe tem seis perguntas, com explicação e respostas em posições variadas', () => {
  for (const lesson of logicTrail) {
    const questions = logicQuizzes[lesson.scenario];
    assert.equal(questions.length, 6);
    assert.ok(new Set(questions.map(q => q.answer)).size >= 3, 'A resposta certa não pode estar sempre no mesmo lugar');
    for (const q of questions) {
      assert.equal(new Set(q.options).size, 4); assert.ok(q.options[q.answer]);
      for (const key of ['explanation', 'topic', 'study']) assert.ok(q[key].trim());
      for (const text of [q.question, q.explanation, ...q.options]) assert.equal(text.split('`').length % 2, 1, `Crase sem par: ${text}`);
    }
  }
});

test('catálogo publicado corresponde às fontes editoriais', () => {
  const course = catalog.courses.find(c => c.moduleId === 'logic');
  assert.deepEqual(course.lessons.map(l => l.id), logicTrail.map(l => l.id));
  for (const lesson of course.lessons) assert.deepEqual(lesson.questions.map(({ id, ...q }) => q), logicQuizzes[lesson.scenario]);
  assert.equal(catalog.modules[0].id, 'backend');
});

test('cada aula publicada tem página protegida, rota de execução e rota de abertura liberadas no BFF', () => {
  for (const lesson of logicTrail) {
    assert.ok(learningPages.has(lesson.path)); assert.equal(safeReturnPath(lesson.path), lesson.path);
    assert.equal(lessonByPath[lesson.path], lesson.id);
    assert.ok(simulationPaths.has(lesson.endpoint.replace('/api/', '')));
    assert.ok(protectedStatePaths.has(lesson.stateEndpoint.replace('/api/', '')));
  }
  assert.equal(Object.keys(lessonByPath).length, backendTrail.length + logicTrail.length);
});

test('trechos entre crases viram código sem interpretar HTML', () => {
  assert.deepEqual(splitCode('Use `print("Oi")` aqui'), [{ text: 'Use ' }, { text: 'print("Oi")', code: true }, { text: ' aqui' }]);
  assert.deepEqual(splitCode('sem código'), [{ text: 'sem código' }]);
  assert.deepEqual(splitCode('`a`'), [{ text: 'a', code: true }]);
});

test('a abertura só é contada para as etapas realmente reproduzidas', () => {
  const steps = [{ id: 'welcome' }, { id: 'ask' }, { id: 'store' }, { id: 'greet' }];
  assert.deepEqual(openingViewed(steps, new Set([0])), [{ index: 0, stepId: 'welcome' }]);
  assert.deepEqual(openingViewed(steps, new Set()), []);
  assert.deepEqual(openingViewed(steps, new Set([0, 1, 2, 3]), 3).map(s => s.index), [0, 1, 2]);
});

test('nome longo diminui a letra do painel em vez de sair dele', () => {
  assert.equal(panelFontSize('Olá, Ana!'), 34);
  const long = `Olá, ${'M'.repeat(30)}!`;
  assert.ok(panelFontSize(long) < 20 && panelFontSize(long) >= 11);
});

test('números e True ganham destaque, mas não dentro de textos', () => {
  const kinds = line => highlight(line).filter(p => p.kind !== 'plain').map(p => [p.text, p.kind]);
  assert.deepEqual(kinds('altura = 1.65'), [['1.65', 'number']]);
  assert.deepEqual(kinds('caloura = True'), [['True', 'number']]);
  assert.deepEqual(kinds('idade = "18"'), [['"18"', 'text']]);
  assert.deepEqual(kinds('2nome = "Ana"'), [['"Ana"', 'text']]);
  assert.equal(highlight('print(nome, idade)').map(p => p.text).join(''), 'print(nome, idade)');
});

test('a linha só é completada com outro número inteiro', () => {
  for (const value of ['19', ' 21 ', '120']) assert.equal(ageProblem(value), '');
  for (const value of ['', 'vinte', '19.5', '19,5', '0', '121', '18', '-1']) assert.ok(ageProblem(value), value);
});

test('o pagamento da cantina precisa cobrir o pedido', () => {
  for (const value of ['18', ' 20 ', '100']) assert.equal(paymentProblem(value), '');
  for (const [value, hint] of [['', 'Digite'], ['20,5', 'decimal'], ['vinte', 'só números'], ['R$ 20', 'só números'], ['17', 'não paga'], ['0', 'não paga'], ['101', 'até 100']]) assert.ok(paymentProblem(value).includes(hint), value);
});

const summary = (states, extra = {}) => ({ preview: false, activeModule: { moduleId: 'logic', title: 'Lógica' }, modules: [{ id: 'logic', lessons: logicTrail.map((l, i) => ({ id: l.id, state: states[i] || 'NOT_STARTED', locked: i > 0 && states[i - 1] !== 'COMPLETED' })) }], ...extra });
const kinds = state => state.rooms.map(room => room.kind);

test('o mapa lista as oito aulas previstas e abre só as liberadas pelo servidor', () => {
  assert.equal(logicRooms.length, 8); assert.deepEqual(logicTrail.map(l => l.title), logicRooms.slice(0, logicTrail.length).map(r => r.title));
  const start = journeyState(summary([]), 'ready');
  assert.deepEqual(kinds(start), ['current', 'locked', 'locked', 'soon', 'soon', 'soon', 'soon', 'soon']); assert.equal(start.here, 1); assert.equal(start.stop, 0);
  const middle = journeyState(summary(['COMPLETED', 'QUIZ_READY']), 'ready');
  assert.deepEqual(kinds(middle).slice(0, 3), ['done', 'quiz', 'locked']); assert.equal(middle.here, 2); assert.equal(middle.next.path, logicTrail[1].path);
  assert.ok(middle.rooms.filter(r => ['locked', 'soon'].includes(r.kind)).every(r => r.path === null));
});

test('com as aulas publicadas concluídas, o personagem espera a próxima sem pular para o GitHub', () => {
  const state = journeyState(summary(['COMPLETED', 'COMPLETED', 'COMPLETED'], { activeModule: null }), 'ready');
  assert.equal(state.done, 3); assert.equal(state.here, 3); assert.equal(state.stop, 0); assert.equal(state.caughtUp, true); assert.equal(state.blocked, '');
});

test('aula publicada depois da conclusão continua a mesma caminhada', () => {
  const value = summary(['COMPLETED', 'COMPLETED']), module = value.modules[0];
  module.additionalLessons = [{ ...module.lessons.pop(), locked: false }]; value.activeModule = { moduleId: 'backend', title: 'Backend' };
  const state = journeyState(value, 'ready'); assert.equal(state.here, 3); assert.equal(state.rooms[2].kind, 'current'); assert.equal(state.blocked, '');
});

test('outra trilha ativa explica o bloqueio; visitante, erro e administrador não recebem progresso', () => {
  const value = summary([], { activeModule: { moduleId: 'backend', title: 'Backend' } }); value.modules[0].lessons.forEach(l => { l.locked = true; });
  assert.equal(journeyState(value, 'ready').blocked, 'Backend');
  for (const [access, kind] of [['guest', 'guest'], ['error', 'pending'], ['loading', 'pending']]) { const state = journeyState(null, access); assert.equal(state.rooms[0].kind, kind); assert.ok(state.rooms.every(r => !r.path)); assert.equal(state.blocked, ''); }
  const admin = journeyState({ ...summary([]), preview: true }, 'ready'); assert.deepEqual(kinds(admin).slice(0, 4), ['open', 'open', 'open', 'soon']);
});

test('personagens do mapa são os mesmos do servidor e das simulações, com imagem e nome', async () => {
  assert.deepEqual(catalog.characters, people.map(p => p.id));
  for (const person of people) { assert.ok(person.name.trim()); await access(new URL(`../public/scenarios/people/${person.id}.webp`, import.meta.url)); }
  for (let i = 0; i < 9; i++) assert.notEqual(drawAnother(people, 'andre', () => i / 9), 'andre');
  assert.ok(learningRouteAllowed('/api/learning/character', 'GET') && learningRouteAllowed('/api/learning/character', 'POST')); assert.equal(learningRouteAllowed('/api/learning/character/outro', 'GET'), false);
});

test('a arte do mapa tem as quatro paradas nas duas versões e uma imagem por sala', async () => {
  for (const map of Object.values(journeyMaps)) { assert.deepEqual(map.stops.map(s => s.id), stops.map(s => s.id)); await access(new URL(`../public${map.src}`, import.meta.url)); }
  for (const room of logicRooms) await access(new URL(`../public${room.art}`, import.meta.url));
});
