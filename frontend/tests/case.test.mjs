import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { caseMap } from '../app/modulos/backend/projeto-final/case-map-layers.mjs';
import { scenes, wings, focusTransform, readyToSend, initialAnswer, moveItem, assign, formatPause, mergeFiles, groupFiles, caseEntry } from '../app/modulos/backend/projeto-final/case-model.mjs';
import { learningRouteAllowed, safeReturnPath } from '../app/lib/access-policy.mjs';

test('cada estágio tem sala e ala, com todas as imagens publicadas', () => {
  assert.equal(scenes.length, 6); assert.equal(caseMap.wings.length, 6);
  const images = [caseMap.ground, caseMap.front, ...caseMap.scenes, ...caseMap.wings.flatMap(w => [w.built, w.current, w.locked])].map(i => i.src);
  for (const src of [...images, ...scenes.map(s => `/scenarios/people/${s.visitorName}.webp`)]) assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src);
});
test('o mapa mostra só o que o servidor confirmou', () => {
  const looks = wings(['COMPLETED', 'PAUSED', 'LOCKED', 'LOCKED', 'LOCKED', 'LOCKED'].map((state, i) => ({ id: i, state })));
  assert.deepEqual([0, 1, 2].map(id => looks.find(w => w.id === id).look), ['built', 'current', 'locked']);
  assert.deepEqual(looks.map(w => w.z), [1, 2, 3, 4, 5, 6]);
});
test('a aproximação nunca mostra área fora do mapa', () => {
  for (const wing of caseMap.wings) { const t = focusTransform(wing.focus, 2.2); for (const v of [t.x, t.y]) assert.ok(v <= 0 && v >= 100 - 220); }
  assert.deepEqual(focusTransform(null, 1), { scale: 1, x: 0, y: 0 });
  assert.equal(focusTransform(null, 1, 1.4).y > 0, true, 'No celular o mapa inteiro fica centralizado');
});
test('só envia resposta completa e ainda não testada', () => {
  const choice = { type: 'choice', options: [{}, {}, {}] }, match = { type: 'match', lefts: ['a', 'b', 'c'] }, order = { type: 'order', items: [{}, {}, {}] };
  assert.equal(readyToSend(choice, initialAnswer(choice)), false); assert.equal(readyToSend(choice, [1]), true); assert.equal(readyToSend(choice, [1], [[1]]), false);
  assert.equal(readyToSend(match, initialAnswer(match)), false); assert.equal(readyToSend(match, [2, 0, 1]), true);
  assert.equal(readyToSend(order, initialAnswer(order)), true); assert.equal(readyToSend(order, [0, 1, 2], [[0, 1, 2]]), false);
});
test('ordenar e ligar preservam cada item uma única vez', () => {
  assert.deepEqual(moveItem([0, 1, 2], 2, 0), [2, 0, 1]); assert.deepEqual(moveItem([0, 1], 0, -1), [0, 1]);
  assert.deepEqual(assign([1, null, null], 2, 1), [null, null, 1]);
});
test('pausa e arquivos da API', () => {
  assert.equal(formatPause(900), '15:00'); assert.equal(formatPause(9), '00:09');
  const files = mergeFiles([{ file: 'A.java', layer: 'Service', code: '1' }], [{ file: 'A.java', layer: 'Service', code: '2' }, { file: 'B.java', layer: 'DTO', code: '3' }]);
  assert.equal(files.length, 2); assert.equal(files[0].code, '2'); assert.deepEqual(groupFiles(files).map(g => g.layer), ['Service', 'DTO']);
});
test('o cartão do projeto final só abre com a trilha concluída', () => {
  const summary = state => ({ modules: [{ id: 'backend', state }] });
  assert.equal(caseEntry(null, 'guest').open, false); assert.equal(caseEntry(null, 'loading').open, false);
  for (const state of ['ACTIVE', 'PAUSED', 'NOT_STARTED']) assert.equal(caseEntry(summary(state), 'ready').open, false);
  assert.equal(caseEntry(summary('COMPLETED'), 'ready').open, true); assert.equal(caseEntry({ preview: true }, 'ready').open, true);
});
test('o BFF publica somente as três rotas do case', () => {
  const base = '/api/learning/cases/backend';
  assert.equal(learningRouteAllowed(base, 'GET'), true); assert.equal(learningRouteAllowed(`${base}/start`, 'POST'), true); assert.equal(learningRouteAllowed(`${base}/answers`, 'POST'), true);
  for (const [path, method] of [[base, 'POST'], [`${base}/answers`, 'GET'], [`${base}/reset`, 'POST'], [`${base}/answers/x`, 'POST'], ['/api/learning/cases/../admin', 'GET']]) assert.equal(learningRouteAllowed(path, method), false);
  assert.equal(safeReturnPath('/modulos/backend/projeto-final'), '/modulos/backend/projeto-final');
});
