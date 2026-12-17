import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseBridgePerson, bridgeFrame, bridgeTiming } from '../app/api-bridge-scene.mjs';

test('o sorteio muda o personagem sem depender dos dados consultados', () => {
  const first = chooseBridgePerson(null, () => 0);
  assert.notEqual(chooseBridgePerson(first.id, () => 0).id, first.id);
});
test('revisar reconstrói a ponte e a resposta percorre a direção contrária', () => {
  const build = { motion: 'build', state: { bridgeSegments: 2 } };
  assert.equal(bridgeFrame(build, 0).segments, 1);
  assert.equal(bridgeFrame(build, bridgeTiming(build).travel).segments, 2);
  assert.equal(bridgeFrame(build, 0, false).segments, 2);
  for (const motion of ['request', 'response']) {
    const step = { motion, state: { bridgeSegments: 3 } };
    assert.equal(bridgeFrame(step, 0).envelope.direction, motion);
    assert.equal(bridgeFrame(step, 0).speaking, false);
    assert.equal(bridgeFrame(step, bridgeTiming(step).travel).envelope, null);
    assert.equal(bridgeFrame(step, 0, false).speaking, true);
    assert.equal(bridgeFrame(step, 500).segments, 3);
  }
  assert.equal(bridgeFrame(null, 0).segments, 0);
});
