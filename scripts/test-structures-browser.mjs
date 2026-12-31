import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { logicQuizzes } from '../frontend/app/logic-quiz-data.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, settle, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 6 de Lógica em Chromium: lista, dicionário, palpite, caixas e tupla. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=structures. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/logica/estruturas-de-dados`, { places } = logicScenes.storeroom, errors = [];
  const emails = ['bia@example.com', 'celular@example.com', 'calma@example.com'], [user, mobile, calm] = [await createAccount(emails[0]), await createAccount(emails[1]), await createAccount(emails[2])];
  const version = (await db.query("SELECT max(version) AS v FROM learning_courses WHERE module_id='logic'")).rows[0].v;
  const finish = (id, ...lessons) => Promise.all(lessons.map(lesson => db.query("INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,'logic',$2,$3,now(),now(),6)", [id, version, lesson])));
  for (const id of [user, mobile, calm]) { await db.query("INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at) VALUES ($1,$2,'logic',$3,'ACTIVE',now())", [randomUUID(), id, version]); await finish(id, 'logic-print-input', 'logic-variables', 'logic-operators', 'logic-conditionals'); }
  await finish(mobile, 'logic-loops'); await finish(calm, 'logic-loops');
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Executar programa' }), send = page => page.getByRole('button', { name: 'Executar', exact: true }), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const pick = (page, group, name) => page.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click(), position = /Qual posição/, order = /Qual peça/, guess = /Seu palpite/, amount = page => page.getByLabel('Quantas?');
  const panel = page => page.locator('.logic-room > svg > g:first-child text').allTextContents(), output = page => page.locator('.logic-screen p').allTextContents(), code = page => page.locator('.logic-code').first().locator('li > code').allTextContents();
  const xs = async page => (await page.locator('.logic-walker').getAttribute('data-x')).split(' ').filter(Boolean).map(Number), still = page => page.locator('.logic-walker[data-moving=false]').waitFor(), walking = page => page.locator('.logic-walker[data-moving=true]').waitFor();
  const shown = (page, text) => page.locator('.logic-room text', { hasText: text }).first().waitFor(), finished = page => page.getByText('Programa concluído').waitFor({ timeout: 60000 }), alert = (page, text) => page.getByRole('alert').filter({ hasText: text }).waitFor(), said = (page, text) => page.locator('.logic-guess', { hasText: text }).waitFor();
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/logic-structures`)).json(), runs = async id => Number((await db.query('SELECT count(*) AS n FROM learning_runs WHERE user_id=$1', [id])).rows[0].n);
  const place = name => Number(places[name].x.toFixed(2));

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await finish(user, 'logic-loops');
    await page.goto(url); await run(page).waitFor(); await page.getByText('Aula 6 de 8').waitFor(); await still(page); assert.deepEqual(await xs(page), [place('home')]); await fits(page); await shot(page, '01-inicio');

    // Parte 1: posição e palpite são pedidos; o palpite errado não bloqueia e aparece ao lado do resultado.
    await speed(page, '2'); await run(page).click(); await shown(page, 'append'); await walking(page); await shot(page, '02-append'); await page.getByRole('group', { name: position }).waitFor(); await page.waitForTimeout(700); await shot(page, '03-posicao');
    await send(page).click(); await alert(page, 'Escolha uma posição'); await pick(page, position, '1'); assert.ok((await code(page)).includes('print(pecas[1])')); await send(page).click(); await alert(page, 'palpite'); await pick(page, guess, 'cabo'); await fits(page); await shot(page, '04-palpite');
    const sent = page.waitForRequest(r => r.url().endsWith('/api/logic/structures-list/simulations')); await send(page).click(); assert.deepEqual(JSON.parse((await sent).postData()), { position: '1' }, 'O palpite não vai ao servidor');
    await shown(page, 'pecas[1]'); assert.deepEqual(await panel(page), ['pecas[1]', 'sensor']); await said(page, 'Seu palpite: cabo. Apareceu: sensor.');
    // Pausar congela Maria Eduarda no meio do caminho; continuar retoma do mesmo ponto.
    await walking(page); await page.waitForTimeout(200); await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await xs(page); await page.waitForTimeout(400); assert.deepEqual(await xs(page), stopped); assert.ok(stopped[0] < place('s3') && stopped[0] > place('s1'), `Parou em ${stopped[0]}`); await shot(page, '05-pausado');
    await page.getByRole('button', { name: 'Reproduzir' }).click(); await shown(page, 'len(pecas)'); await shown(page, 'for peca'); await page.locator('.logic-caption', { hasText: 'peca vale "placa"' }).waitFor(); await page.waitForTimeout(600); await shot(page, '06-for'); await page.getByRole('group', { name: order }).waitFor(); assert.equal(await runs(user), 0); assert.equal((await lesson(page)).quizUnlocked, false); await page.waitForTimeout(600); await fits(page); await shot(page, '07-pedido');

    // Parte 2: entrega; a caixa muda de mãos, e o dicionário perde a quantidade pedida.
    await pick(page, order, 'cabo'); for (const [value, message] of [['', 'Digite a quantidade'], ['10', 'de 1 a 9'], ['"2"', 'número inteiro']]) { await amount(page).fill(value); await page.keyboard.press('Enter'); await alert(page, message); }
    await amount(page).fill('2'); await pick(page, guess, 'Entregue'); assert.deepEqual((await code(page)).slice(1, 3), ['pedido = "cabo"', 'quantidade = 2']); await send(page).click(); await shown(page, 'pedido'); await walking(page); await page.waitForTimeout(600); await shot(page, '08-chegando'); await shown(page, '5 >= 2'); assert.deepEqual(await panel(page), ['5 >= 2', 'True']);
    await shown(page, '5 - 2'); await page.waitForTimeout(300); await shot(page, '09-retirada'); await shown(page, 'restam'); await page.waitForTimeout(1000); await shot(page, '10-entrega'); await finished(page); assert.deepEqual(await output(page), ['Entregue. Restam: 3']); await said(page, 'Você acertou o palpite: Entregue.'); await still(page); assert.deepEqual(await xs(page), ['desk', 'exit'].map(place), 'Quem recebeu foi até a porta'); assert.match(await page.locator('.logic-memory').textContent(), /"cabo": 3/); assert.equal(await runs(user), 1); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page); await shot(page, '11-fim');
    const calls = []; page.on('request', r => { if (r.url().includes('/api/logic/')) calls.push(r.url()); }); const back = page.getByRole('button', { name: 'Etapa anterior' }); await back.click(); assert.deepEqual(await panel(page), ['5 - 2', '3']); assert.deepEqual(await xs(page), ['s0', 'counter'].map(place)); assert.equal(calls.length, 0);

    // Outros pedidos refazem só a parte 2.
    for (const [piece, quantity, expected, text, name] of [['sensor', '4', 'Entregue', 'Só temos: 2', '12-pouco'], ['motor', '1', 'Peça não cadastrada', 'Peça não cadastrada', '13-sem-cadastro']]) {
      await page.getByRole('button', { name: 'Voltar ao início' }).click(); await page.getByRole('button', { name: 'Reproduzir' }).waitFor(); while (await page.getByRole('button', { name: 'Próxima etapa' }).isEnabled()) await page.getByRole('button', { name: 'Próxima etapa' }).click();
      await page.getByRole('button', { name: 'Fazer outro pedido' }).click(); await page.getByRole('group', { name: order }).waitFor(); await pick(page, order, piece); await amount(page).fill(quantity); await pick(page, guess, expected); await send(page).click(); await finished(page); assert.deepEqual(await output(page), [text]); await page.locator('.logic-guess').waitFor(); await still(page); await shot(page, name);
    }

    // Os três erros: posição, chave e tupla.
    for (const [name, message, picture] of [[/posição que não existe/, 'IndexError: list index out of range', '14-erro-posicao'], [/chave que não existe/, "KeyError: 'motor'", '15-erro-chave'], [/mudar uma tupla/, "TypeError: 'tuple' object does not support item assignment", '16-erro-tupla']]) { await page.getByRole('button', { name }).click(); await page.locator('.logic-screen .is-error', { hasText: message }).waitFor({ timeout: 20000 }); await still(page); await shot(page, picture); if (picture === '16-erro-tupla') { await shown(page, '[40, 20]'); assert.deepEqual(await output(page), ['Largura: 30', 'Nova largura: 40']); await still(page); await shot(page, '17-tupla-corrigida'); } await page.getByRole('button', { name: 'Voltar ao programa certo' }).click(); }

    await page.getByRole('tab', { name: 'Teoria' }).click(); for (const name of ['Mudar uma lista', 'Mudar um dicionário', 'E remover pelo índice?', 'Tupla: uma lista trancada']) await page.getByRole('heading', { name }).waitFor(); await fits(page); await shot(page, '18-teoria', true);
    const answer = async wrong => { for (const [i, q] of logicQuizzes.structures.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); assert.equal(await page.locator('.logic-quiz code.is-block').count(), 4); await shot(page, '19-quiz', true); await answer(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await answer(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    assert.equal((await db.query("SELECT state FROM learning_enrollments WHERE user_id=$1 AND module_id='logic'", [user])).rows[0].state, 'ACTIVE');
    await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).click(); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state: 'hidden' }); await page.getByRole('link', { name: 'Abrir aula 7' }).waitFor(); assert.equal(await page.locator('.nivel-trail .is-done').count(), 6); await shot(page, '20-mapa', true); await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, emails[1], { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await settle(page, run(page)); await run(page).click();
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Sala fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    const inView = () => page.waitForFunction(() => { const box = document.querySelector('.logic-guess-field button')?.getBoundingClientRect(); return box && box.top > 60 && box.bottom <= innerHeight; }, null, { timeout: 8000 });
    const sizes = async name => { for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); const small = await page.locator('.logic-page button:visible, .logic-page input:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.ariaLabel)); assert.deepEqual(small, []); await shot(page, `${name}-${width}`); } };
    await page.getByRole('group', { name: position }).waitFor(); await inView(); await sizes('celular-posicao'); await pick(page, position, '3'); await pick(page, guess, 'motor'); await send(page).click(); await visible('responder'); await said(page, 'Você acertou o palpite: motor.'); await shot(page, 'celular-resposta');
    await page.getByRole('group', { name: order }).waitFor(); await inView(); await sizes('celular-pedido'); await pick(page, order, 'placa'); await amount(page).fill('1'); await pick(page, guess, 'Só temos'); await send(page).click(); await visible('fazer o pedido'); await shown(page, '0 >= 1'); await shot(page, 'celular-zero'); await finished(page); assert.deepEqual(await output(page), ['Só temos: 0']); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await shot(page, 'celular-inteiro', true);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); if (width === 320) await shot(page, `celular-aba-${String(name).slice(1, -1)}`, true); } } await page.context().close();
  };
  // Quem prefere menos movimento vê cada pessoa já no lugar final, sem quadro intermediário.
  const reduced = async () => {
    const page = watch(await login(browser, url, emails[2], { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await still(page); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); const node = document.querySelector('.logic-walker'); new MutationObserver(() => node.dataset.x.split(' ').filter(Boolean).forEach(x => window.seen.add(Number(x)))).observe(node, { attributes: true }); });
    await run(page).click(); await page.getByRole('group', { name: position }).waitFor(); await pick(page, position, '0'); await pick(page, guess, 'cabo'); await send(page).click(); await page.getByRole('group', { name: order }).waitFor({ timeout: 60000 }); await pick(page, order, 'cabo'); await amount(page).fill('5'); await pick(page, guess, 'Só temos'); await send(page).click(); await finished(page); assert.deepEqual(await output(page), ['Entregue. Restam: 0']);
    const allowed = new Set(Object.keys(places).map(place)); for (const x of await page.evaluate(() => [...window.seen])) assert.ok(allowed.has(x), `Quadro intermediário em ${x}`); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: trava pela aula 5; posição, pedido e palpite; quiz só depois das duas partes; pausa no meio da caminhada; três caminhos do dicionário; três erros, com tupla; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
