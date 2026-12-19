import test from 'node:test';
import assert from 'node:assert/strict';
import { mapLandmarks, checkpointState } from '../app/modulos/backend/backend-map-model.mjs';

test('o caminho segue as dez aulas: ida inferior e volta superior', () => {
  assert.equal(mapLandmarks.length, 10);
  assert.equal(new Set(mapLandmarks.map(l => l.id)).size, 10);
  assert.deepEqual(mapLandmarks.map(l => l.position), [1,2,3,4,5,6,7,8,9,10]);
  for (let i=1;i<5;i++) assert.ok(mapLandmarks[i].x > mapLandmarks[i-1].x);
  for (let i=6;i<10;i++) assert.ok(mapLandmarks[i].x < mapLandmarks[i-1].x);
  assert.equal(mapLandmarks[0].slug, 'api-http');
  assert.equal(mapLandmarks[9].slug, 'spring-security');
});
test('visitantes, carregamento e falha nunca concedem acesso local', () => {
  for (const access of ['guest','loading','error']) assert.equal(checkpointState(mapLandmarks[0], null, access).open, false);
});
test('bloqueio, revisão, quiz e exploração refletem somente o resumo do servidor', () => {
  const lesson = mapLandmarks[0];
  const summary = saved => ({ modules: [{id:'backend', lessons:[{id:lesson.id, ...saved}]}] });
  assert.equal(checkpointState(lesson, summary({locked:true,state:'NOT_STARTED'}), 'ready').kind, 'locked');
  assert.equal(checkpointState(lesson, summary({locked:false,state:'COMPLETED'}), 'ready').kind, 'completed');
  assert.equal(checkpointState(lesson, summary({locked:false,state:'QUIZ_READY'}), 'ready').label, 'Quiz disponível');
  assert.equal(checkpointState(lesson, {preview:true, ...summary({locked:false,state:'PREVIEW'})}, 'ready').open, true);
  assert.equal(checkpointState(mapLandmarks[1], summary({locked:false}), 'ready').open, false);
});
