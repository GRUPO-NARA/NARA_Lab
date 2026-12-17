import test from 'node:test';
import assert from 'node:assert/strict';
import { bootScene, bootPositions, bootStepTiming, bootStepDuration, bootPathPoint, bootTableMeal } from '../app/boot-scene.mjs';

test('cliente chega pelo corredor e só se senta na entrega', () => {
  const arrival = { action: 'order', motion: 'arrive', dialogue: 'Pedido completo' };
  assert.deepEqual(bootPositions('simple', arrival, 0).client, bootScene.entrance);
  assert.deepEqual(bootPositions('simple', arrival, bootStepDuration(arrival)).client, bootScene.counter);
  assert.equal(bootPositions('simple', { action: 'service', motion: 'idle' }, 4000).seated, false);
  for (const profile of ['simple', 'complete']) {
    const delivery = { action: 'delivery', motion: 'deliver', dialogue: 'Pronto' };
    const final = bootPositions(profile, delivery, bootStepDuration(delivery));
    assert.equal(final.seated, true);
    assert.equal(final.client.x, bootScene.customerSeats[profile].x);
    assert.equal(bootPositions(profile, delivery, 0, false).seated, true);
  }
});

test('falha não entrega o pedido nem posiciona o cliente sentado', () => {
  const failed = bootPositions('complete', { action: 'failed', motion: 'idle' }, 8000);
  assert.equal(failed.seated, false);
  assert.deepEqual(failed.client, bootScene.counter);
});

test('André comunica pelo balcão sem entrar na cozinha e parte dali para a entrega', () => {
  const communication = { action: 'start', motion: 'to-kitchen' };
  let previousX = bootScene.waiter.x;
  for (let elapsed = 0; elapsed <= bootStepDuration(communication); elapsed += 250) {
    const { waiter } = bootPositions('simple', communication, elapsed);
    assert.ok(waiter.y >= 575, 'André permanece no corredor à frente do balcão');
    assert.ok(waiter.x >= previousX && waiter.x <= bootScene.communication.x);
    previousX = waiter.x;
  }
  const destination = bootPositions('simple', communication, 0, false).waiter;
  for (const action of ['repository', 'service', 'failed']) {
    assert.deepEqual(bootPositions('simple', { action, motion: 'idle' }, 0).waiter, destination);
  }
  for (const profile of ['simple', 'complete']) {
    assert.deepEqual(bootPositions(profile, { action: 'delivery', motion: 'deliver' }, 0).waiter, destination);
  }
});

test('tempo de leitura cresce para a comanda completa e interpolação respeita distâncias', () => {
  assert.ok(bootStepDuration({ dialogue: 'pedido completo '.repeat(40) }) > bootStepDuration({ dialogue: 'Curta' }));
  assert.ok(bootStepTiming({ action: 'order', dialogue: 'Pedido curto' }).reading >= 11000);
  assert.ok(bootStepTiming({ action: 'receipt', dialogue: 'Registrado' }).reading >= 4200);
  assert.deepEqual(bootPathPoint([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 300 }], .5), { x: 100, y: 100 });
});

test('balões aguardam a chegada, preservam toda a leitura e aparecem na revisão estática', () => {
  for (const profile of ['simple', 'complete']) {
    for (const motion of ['arrive', 'to-kitchen', 'deliver']) {
      const step = { action: motion === 'arrive' ? 'order' : 'start', motion, dialogue: 'Quero meu pedido completo com salada e refrigerante.' };
      const { travel, reading, total } = bootStepTiming(step);
      assert.equal(bootPositions(profile, step, 0).speaking, false);
      assert.equal(bootPositions(profile, step, travel - 1).speaking, false);
      assert.equal(bootPositions(profile, step, travel).speaking, true);
      assert.equal(bootPositions(profile, step, total - 1).speaking, true);
      assert.equal(total - travel, reading);
      assert.equal(bootPositions(profile, step, 0, false).speaking, true);
      assert.equal(bootStepTiming({ ...step, dialogue: 'Pedido muito longo '.repeat(60) }).travel, travel);
    }
  }
  assert.equal(bootPositions('simple', { action: 'service', motion: 'idle' }, 0).speaking, true);
  assert.equal(bootPositions('simple', null, 0).speaking, true);
});

test('lanche só chega com a entrega, respeita escolhas e desaparece ao revisar a mesa ativa', () => {
  const food = { salad: false, accompaniment: 'sem acompanhamento', drink: 'água' };
  const delivery = { action: 'delivery', state: { order: { food } } };
  const completedTables = { simple: { startupResult: { status: 'READY' }, finalState: { order: { food } } } };
  assert.equal(bootTableMeal('simple', 'simple', delivery, false, completedTables), null);
  assert.deepEqual(bootTableMeal('simple', 'simple', delivery, true, completedTables), food);
  assert.equal(bootTableMeal('simple', 'simple', { action: 'order' }, false, completedTables), null);
  assert.equal(bootTableMeal('simple', 'simple', { action: 'failed' }, false, completedTables), null);
  assert.deepEqual(bootTableMeal('simple', 'complete', null, false, completedTables), food);
  assert.equal(bootTableMeal('complete', 'simple', null, false, completedTables), null);
});
