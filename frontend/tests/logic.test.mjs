import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { logicQuizzes } from '../app/logic-quiz-data.mjs';
import { gitQuizzes } from '../app/git-quiz-data.mjs';
import { apiQuizzes } from '../app/api-quiz-data.mjs';
import { apiTrail, gitTrail, logicTrail, backendTrail, lessonByPath } from '../app/learning-catalog.mjs';
import { learningPages, protectedStatePaths, simulationPaths, safeReturnPath } from '../app/lib/access-policy.mjs';
import { people } from '../app/room-motion.mjs';
import { journeyState, apiRooms, gitRooms, logicRooms, stops, drawAnother } from '../app/modulos/nivelamento/journey-model.mjs';
import { journeyMaps } from '../app/modulos/nivelamento/journey-map.mjs';
import { learningRouteAllowed } from '../app/lib/access-policy.mjs';
import { splitCode, openingViewed, panelFontSize, highlight, ageProblem, paymentProblem, creditsProblem, rangeProblem, rangeText, queueProblem, positionProblem, orderProblem, gradesProblem, minimumProblem, sameNumber, batteryProblem, kindProblem, targetProblem, messageProblem, routeProblem, choiceProblem, addressProblem, patternProblem, receiveProblem, backProblem, mainProblem, lineProblem, describeProblem, fixProblem, sendProblem, revertProblem, stepDuration } from '../app/logic-model.mjs';
import { crowdPaths, walkFrame, walkTime } from '../app/logic-walk.mjs';
import { logicScenes } from '../app/logic-scenes.mjs';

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
  assert.equal(Object.keys(lessonByPath).length, backendTrail.length + logicTrail.length + gitTrail.length + apiTrail.length);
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

test('o cartão da catraca aceita de 0 a 10 créditos', () => {
  for (const value of ['0', ' 3 ', '10']) assert.equal(creditsProblem(value), '');
  for (const [value, hint] of [['', 'Digite'], ['1,5', 'decimal'], ['dois', 'só números'], ['-1', 'só números'], ['03', 'sem zero'], ['11', 'até 10']]) assert.ok(creditsProblem(value).includes(hint), value);
});

test('if, elif e else ganham destaque de comando, mas não dentro de textos', () => {
  const commands = line => highlight(line).filter(p => p.kind === 'command').map(p => p.text);
  assert.deepEqual(commands('if creditos >= 1:'), ['if']); assert.deepEqual(commands('elif a == b:'), ['elif']); assert.deepEqual(commands('else:'), ['else']);
  assert.deepEqual(commands('x = "if else"'), []); assert.equal(highlight('    print("Oi")').map(p => p.text).join(''), '    print("Oi")');
});

test('a caminhada sai de um ponto, chega ao outro e termina antes da etapa', () => {
  const scene = logicScenes.turnstile, { door, reader, back, recharge, inside } = scene.places;
  const start = walkFrame(scene, door, reader, 0), end = walkFrame(scene, door, reader, walkTime(scene, door, reader));
  assert.deepEqual([start.x, start.y], [door.x, door.y]); assert.deepEqual([end.x, end.y, end.stride, end.moving], [reader.x, reader.y, 0, false]);
  const middle = walkFrame(scene, reader, inside, walkTime(scene, reader, inside) / 2); assert.ok(middle.moving && middle.x > reader.x && middle.x < inside.x);
  assert.equal(walkFrame(scene, reader, reader, 0).moving, false); assert.equal(walkTime(scene, reader, reader), 0);
  // No instante zero ninguém se moveu, mas a caminhada ainda não acabou: a página precisa continuar desenhando.
  assert.equal(start.done, false); assert.equal(end.done, true); assert.equal(walkFrame(scene, reader, inside, 200, 300).done, false); assert.equal(walkFrame(scene, reader, reader, 0).done, true);
  // A espera inicial, usada enquanto a barra abre, mantém a pessoa parada.
  assert.deepEqual([walkFrame(scene, reader, inside, 200, 300).x, walkFrame(scene, reader, inside, 200, 300).moving], [reader.x, false]);
  for (const [id, from, to, delay] of [['card', door, reader, 0], ['allow', reader, inside, 350], ['else', reader, back, 0], ['recharge', back, recharge, 0], ['fixed-indent', door, inside, 350]])
    assert.ok(walkTime(scene, from, to) + delay + 400 <= stepDuration({ id }), `${id} acaba antes de a pessoa chegar`);
});

const summary = (states, extra = {}) => ({ preview: false, activeModule: { moduleId: 'logic', title: 'Lógica' }, modules: [{ id: 'logic', lessons: logicTrail.map((l, i) => ({ id: l.id, state: states[i] || 'NOT_STARTED', locked: i > 0 && states[i - 1] !== 'COMPLETED' })) }], ...extra });
const kinds = (state, stop = 0) => state.trails[stop].rooms.map(room => room.kind);

test('o mapa lista as oito aulas previstas e abre só as liberadas pelo servidor', () => {
  assert.equal(logicRooms.length, 8); assert.deepEqual(logicTrail.map(l => l.title), logicRooms.slice(0, logicTrail.length).map(r => r.title));
  const start = journeyState(summary([]), 'ready');
  assert.deepEqual(kinds(start), ['current', 'locked', 'locked', 'locked', 'locked', 'locked', 'locked', 'locked']); assert.equal(start.trails[0].here, 1); assert.equal(start.stop, 0);
  const middle = journeyState(summary(['COMPLETED', 'QUIZ_READY']), 'ready');
  assert.deepEqual(kinds(middle).slice(0, 3), ['done', 'quiz', 'locked']); assert.equal(middle.trails[0].here, 2); assert.equal(middle.next.path, logicTrail[1].path);
  assert.ok(middle.trails[0].rooms.filter(r => ['locked', 'soon'].includes(r.kind)).every(r => r.path === null));
});

/** Lógica concluída e a situação da aula 1 de GitHub que o servidor informou. */
const afterLogic = (lesson, extra) => { const value = summary(logicTrail.map(() => 'COMPLETED'), { activeModule: null, ...extra }); value.modules.push({ id: 'fastapi', lessons: apiTrail.map(({ id }) => ({ id, state: 'NOT_STARTED', locked: false })) }, { id: 'github', lessons: gitTrail.map(({ id }, i) => i ? { id, state: 'NOT_STARTED', locked: i > 1 || lesson?.state !== 'COMPLETED' } : { id, state: 'NOT_STARTED', locked: false, ...lesson }) }); return value; };

test('com Lógica concluída, o personagem segue para o GitHub e a primeira aula abre', () => {
  assert.equal(gitRooms.length, 5); assert.deepEqual(gitTrail.map(l => l.title), gitRooms.slice(0, gitTrail.length).map(r => r.title));
  const state = journeyState(afterLogic(), 'ready');
  assert.equal(state.trails[0].done, 8); assert.equal(state.trails[0].here, 8); assert.equal(state.stop, 1); assert.equal(state.caughtUp, false); assert.equal(state.blocked, '');
  assert.deepEqual(kinds(state, 1), ['current', 'locked', 'locked', 'locked', 'locked', 'locked']); assert.equal(state.next.path, '/modulos/github/primeiro-commit');
  const done = journeyState(afterLogic({ state: 'COMPLETED' }), 'ready'); assert.equal(done.stop, 1); assert.equal(done.next.path, '/modulos/github/historico-e-desfazer');
  const value = afterLogic(); value.modules.at(-1).lessons.forEach(lesson => Object.assign(lesson, { state: 'COMPLETED', locked: false }));
  // Aulas concluídas ainda não fecham a parada: falta a prática, que só o servidor libera e conclui.
  value.modules.at(-1).practice = 'AVAILABLE'; const almost = journeyState(value, 'ready'); assert.equal(almost.stop, 1); assert.equal(almost.next.path, '/modulos/github/pratica'); assert.equal(almost.trails[1].here, 6); assert.deepEqual(almost.trails[1].lessons, { done: 5, total: 5 }); assert.equal(almost.blocked, '');
  value.activeModule = { moduleId: 'backend', title: 'Backend' }; assert.equal(journeyState(value, 'ready').blocked, ''); value.activeModule = null;
  value.modules.at(-1).practice = 'COMPLETED'; const end = journeyState(value, 'ready'); assert.equal(end.stop, 2); assert.equal(end.caughtUp, false); assert.equal(end.next.path, '/modulos/fastapi/primeira-api'); assert.equal(end.blocked, '');
  value.modules.find(m => m.id === 'fastapi').lessons.forEach(l => { l.state = 'COMPLETED'; }); const last = journeyState(value, 'ready'); assert.equal(last.stop, 2); assert.equal(last.caughtUp, true);
  const other = journeyState(afterLogic({ locked: true }, { activeModule: { moduleId: 'backend', title: 'Backend' } }), 'ready'); assert.equal(other.blocked, 'Backend');
});

test('prática de GitHub: endereço de retorno e rotas fechadas', () => {
  const base = '/api/learning/practices/github'; assert.equal(safeReturnPath('/modulos/github/pratica'), '/modulos/github/pratica');
  assert.ok(learningRouteAllowed(base, 'GET') && learningRouteAllowed(`${base}/check`, 'POST'));
  for (const [path, method] of [[base, 'POST'], [`${base}/check`, 'GET'], [`${base}/reset`, 'POST'], ['/api/learning/practices/outra', 'GET'], [`${base}/check/x`, 'POST']]) assert.equal(learningRouteAllowed(path, method), false, `${method} ${path}`);
});

test('GitHub fica bloqueado enquanto faltar uma aula de Lógica', () => {
  const value = summary(['COMPLETED']); value.modules.push({ id: 'github', requires: 'Lógica de Programação', lessons: [{ id: gitTrail[0].id, state: 'NOT_STARTED', locked: true }] });
  const state = journeyState(value, 'ready'); assert.equal(state.stop, 0); assert.equal(kinds(state, 1)[0], 'locked'); assert.equal(state.next.position, 2);
  assert.equal(catalog.modules.find(m => m.id === 'github').requires, 'logic');
});

test('aula 5 de GitHub: escolhas, palpites, quadro e caminhadas que cabem na etapa', () => {
  assert.equal(describeProblem({ description: 'closes', guess: 'sim' }), ''); assert.ok(describeProblem({ description: '', guess: 'sim' })); assert.ok(describeProblem({ description: 'none', guess: '' }));
  assert.equal(fixProblem({ fix: 'same', guess: 'não' }), ''); assert.ok(fixProblem({ fix: '', guess: 'não' })); assert.ok(fixProblem({ fix: 'new', guess: '' }));
  const { places, rows, slots } = logicScenes.review; assert.equal(rows.length, 4); assert.ok(slots.length >= 2);
  const fits = (from, to, ids) => ids.forEach(id => assert.ok(walkTime(logicScenes.review, places[from], places[to]) + 400 <= stepDuration({ id }), id));
  fits('desk', 'table', ['pr-open', 'blocked-error', 'blocked-fixed']); fits('home', 'review', ['pr-review', 'pr-fix', 'pr-return', 'pr-approve', 'pr-merge']); fits('table', 'wall', ['pr-merge']); fits('wall', 'desk', ['pr-pull']);
  assert.equal(gitTrail.length, 5);
});

test('aula 4 de GitHub: três palpites, escolhas e caminhadas que cabem na etapa', () => {
  assert.equal(backProblem({ guess: 'não' }), ''); assert.ok(backProblem({ guess: '' }));
  assert.equal(mainProblem({ main: 'same', guess: 'não' }), ''); assert.ok(mainProblem({ main: '', guess: 'não' })); assert.ok(mainProblem({ main: 'other', guess: '' }));
  assert.equal(lineProblem({ line: 'both', guess: 'sim' }), ''); assert.ok(lineProblem({ line: '', guess: 'sim' })); assert.ok(lineProblem({ line: 'main', guess: '' }));
  const { places, slots } = logicScenes.benches; assert.equal(slots.main.length, 4); assert.equal(slots.dicas.length, 4);
  const time = (from, to) => walkTime(logicScenes.benches, places[from], places[to]);
  for (const id of ['branch-create', 'branch-back', 'branch-dicas', 'branch-main', 'dirty-fixed']) assert.ok(time('main', 'dicas') + 400 <= stepDuration({ id }), id);
  for (const id of ['branch-merge', 'branch-dicas', 'branch-conflict', 'branch-marks']) assert.ok(time('home', 'deliver') + 400 <= stepDuration({ id }), id);
});

test('aula 3 de GitHub: escolha, palpite e caminhadas que cabem na etapa', () => {
  assert.equal(sendProblem({ commits: '0', guess: 'nenhum' }), ''); assert.ok(sendProblem({ commits: '', guess: 'nenhum' })); assert.ok(sendProblem({ commits: '2', guess: '' }));
  assert.equal(receiveProblem({ command: 'fetch', guess: 'não' }), ''); assert.ok(receiveProblem({ command: '', guess: 'não' })); assert.ok(receiveProblem({ command: 'pull', guess: '' }));
  const { places, piles } = logicScenes.post;
  // O maior histórico tem seis commits: três do começo, dois do aluno e um do colega. Nos exemplos de erro, a união também cabe.
  for (const name of ['computer', 'github', 'friend']) assert.equal(piles[name].length, 6, name);
  const slow = Math.max(...[['desk', 'counter'], ['counter', 'desk'], ['counter', 'shelf'], ['shelf', 'desk'], ['home', 'window'], ['window', 'home']].map(([from, to]) => walkTime(logicScenes.post, places[from], places[to])));
  for (const id of ['remote-first', 'remote-clone', 'remote-send', 'remote-colleague', 'remote-news', 'remote-choose', 'remote-fetch', 'remote-pull', 'address-fixed', 'repeated-fixed', 'diverged-error', 'diverged-join', 'diverged-fixed']) assert.ok(slow + 400 <= stepDuration({ id }), `${id} acaba antes de a pessoa chegar`);
});

test('aula 2 de GitHub: escolha, palpite e caminhadas que cabem na etapa', () => {
  assert.equal(patternProblem({ pattern: '*.txt', guess: 'nenhum' }), ''); assert.ok(patternProblem({ pattern: '', guess: 'nenhum' })); assert.ok(patternProblem({ pattern: '*.py', guess: '' }));
  assert.equal(revertProblem({ commit: 'b4ce1d7', guess: '4 fotos' }), ''); assert.ok(revertProblem({ commit: '', guess: '4 fotos' })); assert.ok(revertProblem({ commit: 'b4ce1d7', guess: '' }));
  const { places } = logicScenes.archive; assert.equal(logicScenes.archive.frames.length, 4);
  // As fotos ocupam a parede até uns 47% da altura; quem é ignorado fica à frente, com a cabeça abaixo delas.
  for (const name of ['g1', 'g2']) assert.ok(places[name].y - 27 > 47, `${name} cobre as fotos`);
  // A cabeça de quem está à frente não encosta na etiqueta de quem ficou na pasta.
  for (const [front, back] of [['g2', 'f0'], ['g2', 'f1'], ['g1', 'f0']]) assert.ok(places[front].y - places[back].y > 21 || Math.abs(places[front].x - places[back].x) > 9.5, `${front} cobre a etiqueta de ${back}`);
  for (const [id, from, to] of [['history-edit', 'f0', 'd0'], ['history-restore', 'd0', 'f0'], ['history-ignore', 'f1', 'g1'], ['history-ignore', 'f2', 'g2'], ['history-revert', 'g2', 'f2'], ['unsaved-fixed', 'd0', 'f0']])
    assert.ok(walkTime(logicScenes.archive, places[from], places[to]) + 400 <= stepDuration({ id }), `${id} acaba antes de a pessoa chegar`);
});

test('aula 1 de GitHub: arquivo, mensagem e quiz seguem as regras do servidor', () => {
  assert.equal(targetProblem({ target: '.', guess: '3 arquivos' }), ''); assert.ok(targetProblem({ target: '', guess: '1 arquivo' })); assert.ok(targetProblem({ target: '.', guess: '' }));
  assert.equal(messageProblem({ message: ' Limita os palpites ', guess: 'é apagada' }), '');
  for (const message of ['', 'oi', '123', 'com "aspas"', '$(whoami)', '`ls`', 'barra \\', 'urgente!', 'a'.repeat(51)]) assert.ok(messageProblem({ message, guess: 'é apagada' }), message);
  assert.ok(messageProblem({ message: 'Limita os palpites', guess: '' }));
  const course = catalog.courses.find(c => c.moduleId === 'github');
  assert.deepEqual(course.lessons.map(l => l.id), gitTrail.map(l => l.id));
  course.lessons.forEach((lesson, i) => assert.deepEqual(lesson.questions.map(({ id, ...q }) => q), gitQuizzes[gitTrail[i].scenario]));
  for (const lesson of gitTrail) { assert.equal(gitQuizzes[lesson.scenario].length, 6); assert.ok(learningPages.has(lesson.path)); assert.equal(lessonByPath[lesson.path], lesson.id); assert.ok(protectedStatePaths.has(lesson.stateEndpoint.slice(5))); assert.ok(simulationPaths.has(lesson.endpoint.slice(5))); }
});

test('aula 1 de FastAPI: rota, endereço, quiz e caminhadas seguem as regras do servidor', () => {
  const guess = 'a lista de livros';
  for (const route of ['/livros', ' /acervo ', '/livros-2026']) assert.equal(routeProblem({ route, guess }), '', route);
  for (const route of ['', 'livros', '/', '/li', '/Livros', '/livros/', '/meus livros', '/livros")', '/ção', '/docs', '/redoc', '/autores', `/${'a'.repeat(21)}`]) assert.ok(routeProblem({ route, guess }), route);
  assert.ok(routeProblem({ route: '/livros', guess: '' })); assert.equal(addressProblem({ address: '/filmes', guess }), ''); assert.ok(addressProblem({ address: '', guess })); assert.ok(addressProblem({ address: '/filmes', guess: '' }));
  assert.equal(catalog.modules.find(m => m.id === 'fastapi').requires, 'github'); assert.equal(apiRooms.length, 5); assert.deepEqual(apiTrail.map(l => l.title), apiRooms.slice(0, apiTrail.length).map(r => r.title));
  const course = catalog.courses.find(c => c.moduleId === 'fastapi'); assert.deepEqual(course.lessons.map(l => l.id), apiTrail.map(l => l.id));
  for (const [i, lesson] of apiTrail.entries()) {
    const questions = apiQuizzes[lesson.scenario]; assert.deepEqual(course.lessons[i].questions.map(({ id, ...q }) => q), questions); assert.equal(questions.length, 6); assert.ok(new Set(questions.map(q => q.answer)).size >= 3);
    for (const q of questions) { assert.equal(new Set(q.options).size, 4); for (const text of [q.question, q.explanation, ...q.options]) assert.equal(text.split('`').length % 2, 1, text); }
    assert.ok(learningPages.has(lesson.path)); assert.equal(lessonByPath[lesson.path], lesson.id); assert.ok(protectedStatePaths.has(lesson.stateEndpoint.slice(5))); assert.ok(simulationPaths.has(lesson.endpoint.slice(5)));
  }
  assert.ok(simulationPaths.has('fastapi/first-route/simulations'));
  const { places } = logicScenes.library;
  for (const [id, from, to] of [['api-server', 'door', 'desk'], ['api-ask', 'home', 'counter'], ['api-run', 'desk', 'shelf'], ['api-answer', 'shelf', 'desk'], ['api-again', 'counter', 'home'], ['missing-ask', 'home', 'counter'], ['offline-error', 'home', 'counter'], ['offline-fixed', 'door', 'desk'], ['undecorated-error', 'home', 'counter'], ['typo-error', 'home', 'counter']])
    assert.ok(walkTime(logicScenes.library, places[from], places[to]) + 400 <= stepDuration({ id }), `${id} acaba antes de a pessoa chegar`);
});

test('aula 2 de FastAPI: escolhas e caminhadas cabem nas etapas', () => {
  const problem = choiceProblem('book', 'Escolha o número.', 'qual livro volta?');
  assert.equal(problem({ book: '2', guess: 'O Quinze' }), ''); assert.equal(problem({ book: '', guess: 'O Quinze' }), 'Escolha o número.'); assert.match(problem({ book: '2', guess: '' }), /qual livro volta\?/);
  for (const path of ['params-path', 'params-query', 'params']) assert.ok(simulationPaths.has(`fastapi/${path}/simulations`));
  const { places, books } = logicScenes.shelves; assert.equal(books.length, 3);
  for (const [id, from, to] of [['param-ask', 'home', 'counter'], ['param-check', 'desk', 'b1'], ['param-check-next', 'b1', 'b2'], ['param-check-next', 'b2', 'b3'], ['param-answer', 'b1', 'desk'], ['param-answer', 'b3', 'desk'], ['filter-route', 'counter', 'home'], ['filter-ask', 'home', 'counter'], ['filter-scan', 'desk', 'b1'], ['filter-run', 'b1', 'b3'], ['filter-answer', 'b3', 'desk'], ['type-again', 'counter', 'home'], ['type-ask', 'home', 'counter'], ['names-error', 'home', 'counter'], ['order-error', 'home', 'counter'], ['ghost-error', 'b3', 'desk']])
    assert.ok(walkTime(logicScenes.shelves, places[from], places[to]) + 400 <= stepDuration({ id }), `${id} acaba antes de a pessoa chegar`);
});

test('aula 3 de FastAPI: fichas, lugar vazio na estante e caminhadas cabem nas etapas', () => {
  for (const path of ['body-send', 'body-check', 'body']) assert.ok(simulationPaths.has(`fastapi/${path}/simulations`));
  const only = choiceProblem('guess', 'Dê seu palpite.', ''); assert.equal(only({ guess: '' }), 'Dê seu palpite.'); assert.equal(only({ guess: '4 livros' }), '');
  const { places, books } = logicScenes.receiving; assert.equal(books.length, 4); assert.equal(logicScenes.shelves.books.length, 3);
  for (const [id, from, to] of [['body-send', 'home', 'counter'], ['body-append', 'desk', 'b4'], ['body-answer', 'b4', 'desk'], ['wrong-send', 'home', 'counter'], ['list-send', 'home', 'counter'], ['verb-error', 'home', 'counter'], ['loose-error', 'home', 'counter']])
    assert.ok(walkTime(logicScenes.receiving, places[from], places[to]) + 400 <= stepDuration({ id }), `${id} acaba antes de a pessoa chegar`);
});

test('aula publicada depois da conclusão continua a mesma caminhada', () => {
  const value = summary(['COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED']), module = value.modules[0];
  module.additionalLessons = [{ ...module.lessons.pop(), locked: false }]; value.activeModule = { moduleId: 'backend', title: 'Backend' };
  const state = journeyState(value, 'ready'); assert.equal(state.trails[0].here, 8); assert.equal(state.stop, 0); assert.equal(state.trails[0].rooms[7].kind, 'current'); assert.equal(state.blocked, '');
});

test('outra trilha ativa explica o bloqueio; visitante, erro e administrador não recebem progresso', () => {
  const value = summary([], { activeModule: { moduleId: 'backend', title: 'Backend' } }); value.modules[0].lessons.forEach(l => { l.locked = true; });
  assert.equal(journeyState(value, 'ready').blocked, 'Backend');
  for (const [access, kind] of [['guest', 'guest'], ['error', 'pending'], ['loading', 'pending']]) { const state = journeyState(null, access); assert.equal(state.trails[0].rooms[0].kind, kind); assert.ok(state.trails.every(t => t.rooms.every(r => !r.path))); assert.equal(state.blocked, ''); }
  const admin = journeyState({ ...summary([]), preview: true }, 'ready'); assert.deepEqual(kinds(admin).slice(0, 8), ['open', 'open', 'open', 'open', 'open', 'open', 'open', 'open']);
});

test('personagens do mapa são os mesmos do servidor e das simulações, com imagem e nome', async () => {
  assert.deepEqual(catalog.characters, people.map(p => p.id));
  for (const person of people) { assert.ok(person.name.trim()); await access(new URL(`../public/scenarios/people/${person.id}.webp`, import.meta.url)); }
  for (let i = 0; i < 9; i++) assert.notEqual(drawAnother(people, 'andre', () => i / 9), 'andre');
  assert.ok(learningRouteAllowed('/api/learning/character', 'GET') && learningRouteAllowed('/api/learning/character', 'POST')); assert.equal(learningRouteAllowed('/api/learning/character/outro', 'GET'), false);
});

test('a arte do mapa tem as quatro paradas nas duas versões e uma imagem por sala', async () => {
  for (const map of Object.values(journeyMaps)) { assert.deepEqual(map.stops.map(s => s.id), stops.map(s => s.id)); await access(new URL(`../public${map.src}`, import.meta.url)); }
  for (const room of [...logicRooms, ...gitRooms, ...apiRooms]) await access(new URL(`../public${room.art}`, import.meta.url));
});

test('O range da aula 5 aceita de um a três números que cabem na sala', () => {
  for (const values of [['0'], ['4'], ['0', '2'], ['3', '1'], ['0', '4', '2'], [' 1 ', '4', '3']]) assert.equal(rangeProblem(values), '', values.join());
  for (const [values, message] of [[[''], /Digite o fim/], [['5'], /fim vai até 4/], [['dois'], /número inteiro/], [['', '2'], /Digite o começo/], [['4', '4'], /começo vai de 0 a 3/], [['0', '4', ''], /Digite o pulo/], [['0', '4', '0'], /pulo não pode ser 0/], [['0', '4', '4'], /pulo vai de 1 a 3/], [['1.5'], /número inteiro/]]) assert.match(rangeProblem(values), message, values.join());
  assert.equal(rangeText(['0', '', '2']), '0, ?, 2');
  for (const value of ['0', '4']) assert.equal(queueProblem(value), '');
  for (const value of ['', '5', '-1', 'duas', '02', '1.5']) assert.notEqual(queueProblem(value), '', value);
});

test('for, in, range e while aparecem como comandos, sem marcar partes de nomes', () => {
  const commands = line => highlight(line).filter(p => p.kind === 'command').map(p => p.text);
  assert.deepEqual(commands('for numero in range(0, 4, 2):'), ['for', 'in', 'range']);
  assert.deepEqual(commands('while fila > 0:'), ['while']);
  assert.deepEqual(commands('informe = "for in while"'), []);
});

test('Na sala da impressora cada pessoa anda do lugar anterior para o novo e chega antes do fim da etapa', () => {
  const scene = logicScenes.printer, { places } = scene, at = (person, place, badge = null) => ({ person, place, badge });
  assert.deepEqual(crowdPaths(places, [at(0, 'p0')], undefined).map(p => [p.from, p.arrives]), [[places.p0, false]], 'Sem etapa anterior, ninguém anda');
  const buy = crowdPaths(places, [at(0, 'printer', 0), at(1, 'p0')], [at(0, 'p0'), at(1, 'p1')]);
  assert.deepEqual(buy.map(p => [p.from, p.to, p.receiving]), [[places.p0, places.printer, true], [places.p1, places.p0, false]]);
  const enter = crowdPaths(places, [0, 1, 2, 3].map(n => at(n, `p${n}`)), []);
  assert.deepEqual(enter.map(p => p.delay), [0, 700, 1400, 2100]); assert.ok(enter.every(p => p.from === places.door && p.arrives));
  const part2 = crowdPaths(places, [], [at(0, 'exit', 0), at(3, 'p3')]);
  assert.deepEqual(part2.map(p => [p.person, p.to, p.leaves]), [[3, places.door, true]], 'Quem não foi chamado volta; quem já saiu não reaparece');
  const lasts = paths => Math.max(...paths.map(p => p.delay + walkTime(scene, p.from, p.to)));
  const all = [0, 1, 2, 3].map(n => at(n, `p${n}`)), fits = (id, paths) => assert.ok(lasts(paths) < stepDuration({ id }), `${id}: ${Math.round(lasts(paths))} ms`);
  fits('queue-in', enter); fits('queue-blank', crowdPaths(places, [], all));
  for (const n of [0, 1, 2, 3]) for (const id of ['badge', 'badge-next']) fits(id, crowdPaths(places, [at(n, 'printer', n)], [at(n, `p${n}`)]));
  for (const id of ['turn-next', 'range-end', 'while-again', 'while-false']) fits(id, crowdPaths(places, [at(0, 'exit', 0)], [at(0, 'printer', 0)]));
  for (const id of ['fixed-range', 'endless-fixed']) fits(id, crowdPaths(places, all.map(p => p.person < 3 ? at(p.person, 'exit', p.person) : p), all));
});

test('Aula 6: escolha e palpite são pedidos antes de executar, com o motivo', () => {
  assert.equal(positionProblem({ position: '0', guess: 'motor' }), ''); assert.match(positionProblem({ position: '', guess: 'cabo' }), /Escolha uma posição/); assert.match(positionProblem({ position: '2', guess: '' }), /palpite/);
  const order = { order: 'cabo', quantity: '2', guess: 'Entregue' }; assert.equal(orderProblem(order), '');
  for (const [change, message] of [[{ order: '' }, /Escolha a peça/], [{ quantity: '' }, /Digite a quantidade/], [{ quantity: '0' }, /de 1 a 9/], [{ quantity: '10' }, /de 1 a 9/], [{ quantity: 'dois' }, /número inteiro/], [{ guess: '' }, /palpite/]]) assert.match(orderProblem({ ...order, ...change }), message);
});

test('No almoxarifado, as caminhadas terminam antes de a etapa acabar', () => {
  const scene = logicScenes.storeroom, { places } = scene, time = (from, to) => walkTime(scene, places[from], places[to]), fits = (id, ms) => assert.ok(ms + 300 <= stepDuration({ id }), `${id}: ${Math.round(ms)} ms`);
  const slots = ['s0', 's1', 's2', 's3'];
  fits('list-append', time('home', 's3')); fits('order-set', time('door', 'counter')); fits('tuple-read', time('home', 's0'));
  for (const slot of slots) { fits('list-read', time('s3', slot)); fits('list-for', time(slot, 's0')); fits('check-key', time('s3', slot)); fits('order-deliver', time(slot, 'desk') + 250 + time('counter', 'exit')); }
  fits('list-item', time('s0', 's1')); fits('position-error', time('s0', 's3')); for (const id of ['order-short', 'order-missing']) fits(id, 250 + time('counter', 'exit'));
});

test('Aula 7: notas, nota mínima e palpite são conferidos, e a média aceita vírgula', () => {
  const grades = { first: '8', second: '6', guess: '7' }; assert.equal(gradesProblem(grades), ''); assert.equal(gradesProblem({ ...grades, guess: '7,5' }), '');
  for (const [change, message] of [[{ first: '' }, /duas notas/], [{ second: '11' }, /de 0 a 10/], [{ first: '7,5' }, /inteiras/], [{ guess: '' }, /palpite/], [{ guess: 'sete' }, /ser um número/]]) assert.match(gradesProblem({ ...grades, ...change }), message);
  assert.equal(minimumProblem({ minimum: '6', guess: '2' }), ''); assert.match(minimumProblem({ minimum: '', guess: '2' }), /nota mínima/); assert.match(minimumProblem({ minimum: '6', guess: '' }), /palpite/);
  assert.ok(sameNumber('7', '7.0') && sameNumber(' 7,5 ', '7.5')); assert.equal(sameNumber('8', '7.0'), false);
});

test('Na oficina, as caminhadas terminam antes de a etapa acabar', () => {
  const scene = logicScenes.workshop, { places } = scene, time = (from, to) => walkTime(scene, places[from], places[to]), fits = (id, ms) => assert.ok(ms + 300 <= stepDuration({ id }), `${id}: ${Math.round(ms)} ms`);
  fits('average-call', time('home', 'in')); fits('average-store', time('out', 'home')); fits('class-def', time('home', 'door')); fits('class-create', Math.max(...[0, 1, 2].map(n => 700 * n + time('door', `q${n}`)))); fits('class-turn', time('q0', 'in'));
  for (const place of ['q1', 'q2']) fits('class-turn-next', time(place, 'in')); for (const id of ['average-return', 'class-return']) fits(id, time('in', 'out')); for (const id of ['class-print', 'class-last']) fits(id, time('out', 'exit'));
  fits('missing-error', time('home', 'in')); for (const id of ['missing-fixed', 'printed-none', 'scope-back']) fits(id, time('in', 'home')); fits('printed-show', time('home', 'in'));
});

test('Aula 8: bateria, classe e palpite são conferidos antes de enviar', () => {
  const robot = { battery: '80', guess: '50' }; assert.equal(batteryProblem(robot), ''); assert.equal(batteryProblem({ battery: ' 100 ', guess: '100' }), '');
  for (const [change, message] of [[{ battery: '' }, /bateria da Lia/], [{ battery: '29' }, /de 30 a 100/], [{ battery: '101' }, /de 30 a 100/], [{ battery: '"80"' }, /aspas/], [{ guess: '' }, /palpite/], [{ guess: 'oitenta' }, /número inteiro/]]) assert.match(batteryProblem({ ...robot, ...change }), message);
  assert.equal(kindProblem({ kind: 'Pintor', guess: 'pinta' }), ''); assert.match(kindProblem({ kind: '', guess: 'pinta' }), /classe/); assert.match(kindProblem({ kind: 'Robo', guess: '' }), /palpite/);
});

test('Na fábrica, os robôs chegam ao posto antes de a etapa acabar', () => {
  const scene = logicScenes.factory, { places } = scene, time = (from, to) => walkTime(scene, places[from], places[to]), fits = (id, ms) => assert.ok(ms + 300 <= stepDuration({ id }), `${id}: ${Math.round(ms)} ms`);
  fits('object-new', time('door', 'q0')); fits('object-second', time('door', 'q1')); fits('object-call', time('q0', 'deliver0')); fits('family-class', Math.max(time('deliver0', 'door'), time('q1', 'door'))); fits('family-create', Math.max(...[0, 1, 2].map(n => 700 * n + time('door', `q${n}`))));
  for (const [from, to] of [['q0', 'paint0'], ['q1', 'deliver0'], ['q2', 'paint1'], ['q2', 'deliver1'], ['q2', 'wait']]) fits('family-work', time(from, to)); fits('self-fixed', time('q0', 'deliver0'));
});
