import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { logicQuizzes } from '../frontend/app/logic-quiz-data.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 4 de Lógica em Chromium: os dois caminhos e a pessoa andando. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=conditionals. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/logica/condicionais`, { places } = logicScenes.turnstile, errors = [];
  const [user, mobile, calm] = [await createAccount('bia@example.com'), await createAccount('celular@example.com'), await createAccount('calma@example.com')];
  const version = (await db.query("SELECT max(version) AS v FROM learning_courses WHERE module_id='logic'")).rows[0].v;
  const finish = (id, ...lessons) => Promise.all(lessons.map(lesson => db.query("INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,'logic',$2,$3,now(),now(),6)", [id, version, lesson])));
  for (const id of [user, mobile, calm]) { await db.query("INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at) VALUES ($1,$2,'logic',$3,'ACTIVE',now())", [randomUUID(), id, version]); await finish(id, 'logic-print-input', 'logic-variables'); }
  await finish(mobile, 'logic-operators'); await finish(calm, 'logic-operators');
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Executar programa' }), field = page => page.getByLabel('Complete a linha: quantos créditos há no cartão?'), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const panel = page => page.locator('.logic-room text').allTextContents(), output = page => page.locator('.logic-screen p').allTextContents(), skipped = page => page.locator('.logic-code .is-skipped code').allTextContents();
  const walker = page => page.locator('.logic-walker'), x = async page => Number(await walker(page).getAttribute('data-x'));
  const walking = page => page.locator('.logic-walker[data-moving=true]').waitFor(), at = async (page, place) => page.locator(`.logic-walker[data-moving=false][data-x="${places[place].x.toFixed(2)}"]`).waitFor();
  const finished = page => page.getByText('Programa concluído').waitFor(), label = page => page.locator('.logic-room').getAttribute('aria-label');
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/logic-conditionals`)).json();

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, 'bia@example.com', { width: 1440, height: 900 }));
    await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await finish(user, 'logic-operators');
    await page.goto(url); await run(page).waitFor(); await page.getByText('Aula 4 de 8').waitFor(); await at(page, 'door'); await fits(page); await shot(page, '01-inicio');

    // Sem recuo o programa nem começa: ninguém sai da entrada. Corrigido, a pessoa atravessa.
    await speed(page, '2'); await page.getByRole('button', { name: /Experimente um erro/ }).click(); await page.locator('.logic-screen .is-error', { hasText: "IndentationError: expected an indented block after 'if' statement on line 2" }).waitFor(); await at(page, 'door'); await shot(page, '02-erro');
    await at(page, 'inside'); await page.getByText('Pausado', { exact: true }).waitFor(); assert.equal((await lesson(page)).quizUnlocked, false);

    // A pessoa anda até a catraca. Pausar congela no meio do caminho; continuar retoma do mesmo ponto.
    await speed(page, '0.5'); await page.getByRole('button', { name: 'Voltar ao programa certo' }).click(); await walking(page); await page.waitForFunction(from => Number(document.querySelector('.logic-walker').dataset.x) > from + 2, places.door.x);
    await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await x(page); assert.ok(stopped > places.door.x && stopped < places.reader.x, `Parou em ${stopped}`); await page.waitForTimeout(500); assert.equal(await x(page), stopped); await shot(page, '03-pausado-andando');
    await page.getByRole('button', { name: 'Reproduzir' }).click(); await walking(page); assert.ok(await x(page) >= stopped); await speed(page, '2'); await at(page, 'reader');
    await field(page).waitFor(); await page.waitForTimeout(1200); assert.equal(await page.getByText('2 / 8').count(), 1, 'O programa espera os créditos'); assert.equal(await field(page).evaluate(e => e === document.activeElement), true); await fits(page); await shot(page, '04-completar');
    for (const [value, message] of [['', 'Digite um número'], ['dois', 'só números'], ['1,5', 'número decimal'], ['11', 'até 10'], ['03', 'sem zero']]) { await field(page).fill(value); await page.keyboard.press('Enter'); await page.getByRole('alert').filter({ hasText: message }).waitFor(); }

    // Com crédito: a resposta é True, o else fica apagado e a pessoa atravessa com a barra aberta.
    await field(page).fill('3'); await page.keyboard.press('Enter'); await page.locator('.logic-room text', { hasText: 'True' }).waitFor(); assert.deepEqual(await panel(page), ['3 >= 1', 'True']); assert.deepEqual(await skipped(page), ['else:', '    print("Recarregue o cartão")']); await shot(page, '05-true');
    await page.locator('.logic-light.is-open').waitFor(); await walking(page); await page.waitForFunction(([from, to]) => Number(document.querySelector('.logic-walker').dataset.x) > (from + to) / 2, [places.reader.x, places.inside.x]); await shot(page, '06-atravessando'); await at(page, 'inside');
    await finished(page); assert.deepEqual(await output(page), ['Passe o cartão', 'Pode entrar', 'Créditos: 2']); assert.deepEqual(await panel(page), ['créditos', '2']); assert.match(await page.locator('.logic-memory li').textContent(), /creditos = 2/); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page); await shot(page, '07-entrou');
    // Voltar etapas leva ao lugar anterior, sem refazer a chamada.
    const calls = []; page.on('request', r => { if (r.url().includes('/api/logic/')) calls.push(r.url()); }); const back = page.getByRole('button', { name: 'Etapa anterior' });
    await back.click(); assert.deepEqual(await panel(page), ['3 - 1', '2']); await back.click(); await at(page, 'inside'); await back.click(); await at(page, 'reader'); assert.deepEqual(await panel(page), ['3 >= 1', 'True']); assert.equal(calls.length, 0);
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Próxima etapa' }).click(); await page.getByRole('button', { name: /Executar de novo/ }).waitFor();

    // Outro caminho: False, passo para trás e caminhada até a recarga.
    await page.getByRole('button', { name: 'Veja o outro caminho: 0 créditos' }).click(); await field(page).waitFor(); assert.equal(await field(page).inputValue(), '0'); await field(page).press('Enter'); await page.locator('.logic-room text', { hasText: 'False' }).waitFor(); await at(page, 'back'); assert.match(await label(page), /entrada negada/); await shot(page, '08-negada');
    await page.getByText('A recarga fica ali.').waitFor(); await at(page, 'recharge'); await shot(page, '09-recarga'); await finished(page); assert.deepEqual(await output(page), ['Passe o cartão', 'Recarregue o cartão', 'Créditos: 0']); assert.deepEqual(await skipped(page), ['    print("Pode entrar")', '    creditos = creditos - 1']);
    await page.getByRole('button', { name: 'Veja o outro caminho: 3 créditos' }).waitFor(); await fits(page); await shot(page, '10-recarga-fim');

    await page.getByRole('tab', { name: 'Teoria' }).click(); await page.getByRole('heading', { name: 'Um igual ou dois?' }).waitFor(); await fits(page); await shot(page, '11-teoria', true);
    const answer = async wrong => { for (const [i, q] of logicQuizzes.conditionals.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); await shot(page, '12-quiz', true); await answer(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await answer(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    assert.equal((await db.query("SELECT state FROM learning_enrollments WHERE user_id=$1 AND module_id='logic'", [user])).rows[0].state, 'ACTIVE');
    await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).click(); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state: 'hidden' }); await page.getByRole('link', { name: 'Abrir aula 5' }).waitFor(); assert.equal(await page.locator('.nivel-trail .is-done').count(), 4); await shot(page, '13-mapa', true); await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, 'celular@example.com', { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await run(page).click(); await walking(page);
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Portaria fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    await field(page).waitFor(); await page.waitForTimeout(900); const line = await field(page).boundingBox(); assert.ok(line.y > 60 && line.y + line.height <= 844 && line.height >= 44, `Linha a completar fora da tela: ${line.y}`); await shot(page, 'celular-completar');
    await field(page).fill('0'); await page.getByRole('button', { name: 'Enviar' }).click(); await visible('responder'); await page.getByText('A recarga fica ali.').waitFor(); await at(page, 'recharge'); await shot(page, 'celular-recarga'); await finished(page); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await shot(page, 'celular-inteiro', true);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); } const room = await page.locator('.logic-room').boundingBox(); for (const bubble of await page.locator('.logic-bubble').all()) { const b = await bubble.boundingBox(); assert.ok(b.x >= room.x && b.x + b.width <= room.x + room.width, 'Balão fora da sala'); } }
    const small = await page.locator('.logic-page button:visible, .logic-page a.logic-open:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent)); assert.deepEqual(small, []); await page.getByRole('tab', { name: /Teoria/ }).click(); await shot(page, 'celular-teoria', true); await page.context().close();
  };
  // Quem prefere menos movimento vê a pessoa já no lugar final, sem quadro intermediário.
  const reduced = async () => {
    const page = watch(await login(browser, url, 'calma@example.com', { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await at(page, 'door'); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); new MutationObserver(() => window.seen.add(document.querySelector('.logic-walker').dataset.x)).observe(document.querySelector('.logic-walker'), { attributes: true }); });
    await run(page).click(); await field(page).waitFor(); await field(page).fill('10'); await field(page).press('Enter'); await finished(page); await at(page, 'inside');
    assert.deepEqual((await page.evaluate(() => [...window.seen])).sort(), [places.reader, places.inside].map(p => p.x.toFixed(2)).sort()); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: trava pela aula 3; erro do recuo sem movimento; caminhada que pausa e continua; dois caminhos do if; voltar etapa sem nova chamada; quiz e aula 5 liberada; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
