import test from 'node:test';
import assert from 'node:assert/strict';
import { securityCast, securityFrame, securityTiming, securityPoints, securityRooms } from '../app/security-scene.mjs';

test('elenco distinto sem repetição imediata em cada papel', () => {
  const first = securityCast({}, () => 0), next = securityCast(first, () => 0);
  assert.notEqual(first.person.id, first.guard.id);
  assert.notEqual(next.person.id, first.person.id);
  assert.notEqual(next.guard.id, first.guard.id);
  assert.notEqual(next.person.id, next.guard.id);
});
test('movimentos passam pela catraca e chegam aos destinos também na revisão', () => {
  for (const target of Object.keys(securityRooms)) {
    const step = { from: 'reception', to: 'door', motion: 'walk', action: 'corridor', state: { policy: { target } } };
    assert.deepEqual(securityFrame(step, 0).person, securityPoints.reception);
    assert.equal(securityFrame(step, 0).speaking, false);
    assert.deepEqual(securityFrame(step, securityTiming(step).travel).person, securityRooms[target].door);
    assert.deepEqual(securityFrame(step, 0, false).person, securityRooms[target].door);
    const denied = { ...step, from: 'door', to: 'door', motion: 'idle', action: 'result' };
    assert.deepEqual(securityFrame(denied, 10000).person, securityRooms[target].door);
  }
});
test('tempo de leitura cresce com a fala e só começa depois do deslocamento', () => {
  const short = { motion: 'walk', dialogue: 'Vou entrar.' }, long = { ...short, dialogue: 'Explicação importante '.repeat(30) };
  assert.ok(securityTiming(long).total > securityTiming(short).total);
  assert.equal(securityTiming(long).travel, securityTiming(short).travel);
  assert.equal(securityFrame({ ...short, state: { policy: { target: 'nara' } } }, securityTiming(short).travel).speaking, true);
});
