import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { logicQuizzes } from '../frontend/app/logic-quiz-data.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 5 de Lógica em Chromium: as duas partes (for e while) e a fila andando. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=loops. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/logica/repeticao`, { places } = logicScenes.printer, errors = [];
  const emails = ['bia@example.com', 'celular@example.com', 'calma@example.com'], [user, mobile, calm] = [await createAccount(emails[0]), await createAccount(emails[1]), await createAccount(emails[2])];
  const version = (await db.query("SELECT max(version) AS v FROM learning_courses WHERE module_id='logic'")).rows[0].v;
  const finish = (id, ...lessons) => Promise.all(lessons.map(lesson => db.query("INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,'logic',$2,$3,now(),now(),6)", [id, version, lesson])));
  for (const id of [user, mobile, calm]) { await db.query("INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at) VALUES ($1,$2,'logic',$3,'ACTIVE',now())", [randomUUID(), id, version]); await finish(id, 'logic-print-input', 'logic-variables', 'logic-operators'); }
  await finish(mobile, 'logic-conditionals'); await finish(calm, 'logic-conditionals');
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Executar programa' }), send = page => page.getByRole('button', { name: 'Executar', exact: true }), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const number = (page, name) => page.getByLabel(name, { exact: true }), queue = page => page.getByLabel('Complete a linha: quantas pessoas entram na fila?');
  const panel = page => page.locator('.logic-room > svg > g:first-child text').allTextContents(), output = page => page.locator('.logic-screen p').allTextContents(), current = page => page.locator('.logic-code .is-current code').textContent();
  const crowd = page => page.locator('.logic-walker'), xs = async page => (await crowd(page).getAttribute('data-x')).split(' ').filter(Boolean).map(Number), still = page => page.locator('.logic-walker[data-moving=false]').waitFor(), walking = page => page.locator('.logic-walker[data-moving=true]').waitFor();
  const shown = (page, text) => page.locator('.logic-room text', { hasText: text }).first().waitFor(), finished = page => page.getByText('Programa concluído').waitFor({ timeout: 60000 });
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/logic-loops`)).json(), runs = async id => Number((await db.query('SELECT count(*) AS n FROM learning_runs WHERE user_id=$1', [id])).rows[0].n);
  const place = name => Number(places[name].x.toFixed(2));

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await finish(user, 'logic-conditionals');
    await page.goto(url); await run(page).waitFor(); await page.getByText('Aula 5 de 8').waitFor(); await still(page); assert.deepEqual(await xs(page), ['p0', 'p1', 'p2', 'p3'].map(place)); await fits(page); await shot(page, '01-inicio');

    // Parte 1: o range pode receber um, dois ou três números, e a linha do código mostra o que está sendo montado.
    await speed(page, '2'); await run(page).click(); await number(page, 'fim').waitFor(); await page.waitForTimeout(900); assert.equal(await page.getByText('Etapa 2').count(), 1, 'O programa espera o range'); assert.equal(await number(page, 'fim').evaluate(e => e === document.activeElement), true);
    for (const [value, message] of [['', 'Digite o fim'], ['5', 'fim vai até 4'], ['"3"', 'número inteiro']]) { await number(page, 'fim').fill(value); await page.keyboard.press('Enter'); await page.getByRole('alert').filter({ hasText: message }).waitFor(); }
    await number(page, 'fim').fill('4'); await page.getByRole('button', { name: '3 números' }).click(); assert.equal(await number(page, 'começo').inputValue(), '0'); assert.equal(await number(page, 'fim').inputValue(), '4'); assert.equal(await current(page), 'for numero in range(0, 4, ?):'); await fits(page); await shot(page, '02-range');
    await number(page, 'pulo').fill('0'); await send(page).click(); await page.getByRole('alert').filter({ hasText: 'pulo não pode ser 0' }).waitFor(); await number(page, 'pulo').fill('2'); assert.equal(await current(page), 'for numero in range(0, 4, 2):'); await send(page).click();
    await shown(page, 'range(0, 4, 2)'); assert.deepEqual(await panel(page), ['range(0, 4, 2)', '0, 2']); await shown(page, 'volta 1 de 2'); await page.locator('.logic-tile.is-called', { hasText: '0' }).waitFor();
    // Pausar congela a pessoa no meio do caminho; continuar retoma do mesmo ponto.
    await shown(page, 'crachá 0'); await walking(page); await page.waitForTimeout(350); await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await xs(page); await page.waitForTimeout(400); assert.deepEqual(await xs(page), stopped); assert.ok(stopped[0] > place('p0') && stopped[0] < place('printer'), `Parou em ${stopped[0]}`); assert.deepEqual(stopped.slice(1), ['p1', 'p2', 'p3'].map(place), 'Só quem foi chamado anda'); await shot(page, '03-pausado');
    await page.getByRole('button', { name: 'Reproduzir' }).click(); await shown(page, 'volta 2 de 2'); assert.equal(await current(page), 'for numero in range(0, 4, 2):', 'O destaque sobe de volta para o for'); await walking(page); await shot(page, '04-volta-2'); await shown(page, 'crachá 2'); await walking(page); await page.waitForTimeout(500); assert.equal((await xs(page)).length, 3, 'Quem recebeu o crachá e saiu não volta'); await shot(page, '05-busca'); await shown(page, '2 crachás'); assert.deepEqual(await output(page), ['Impressora ligada', 'Crachá 0', 'Crachá 2', 'Fim da impressão']);

    // Parte 2: a primeira parte sozinha não cria execução nem libera o quiz.
    await queue(page).waitFor(); assert.equal(await runs(user), 0); assert.equal((await lesson(page)).quizUnlocked, false); assert.equal(await page.locator('.logic-tile').count(), 0); await fits(page); await shot(page, '06-fila');
    for (const [value, message] of [['', 'Digite um número'], ['5', 'até 4 pessoas'], ['02', 'sem zero']]) { await queue(page).fill(value); await page.keyboard.press('Enter'); await page.getByRole('alert').filter({ hasText: message }).waitFor(); }
    await queue(page).fill('3'); await page.keyboard.press('Enter'); await page.locator('.logic-code .is-current', { hasText: 'fila = 3' }).waitFor(); await walking(page); await page.waitForTimeout(900); await shot(page, '07-entrando'); await shown(page, '3 > 0'); assert.deepEqual(await panel(page), ['3 > 0', 'True']); assert.deepEqual(await xs(page), ['p0', 'p1', 'p2'].map(place)); assert.equal(await runs(user), 1);
    await shown(page, '3 - 1'); await walking(page); await page.waitForTimeout(450); await shot(page, '08-fila-anda'); await still(page); assert.deepEqual(await xs(page), ['printer', 'p0', 'p1'].map(place)); await shown(page, '0 > 0'); assert.deepEqual(await panel(page), ['0 > 0', 'False']); await finished(page);
    assert.deepEqual(await output(page), ['Na fila: 3', 'Na fila: 2', 'Na fila: 1', 'Fila vazia']); assert.match(await page.locator('.logic-memory li').textContent(), /fila = 0/); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page); await shot(page, '09-fim');
    const calls = []; page.on('request', r => { if (r.url().includes('/api/logic/')) calls.push(r.url()); }); const back = page.getByRole('button', { name: 'Etapa anterior' });
    await back.click(); assert.deepEqual(await panel(page), ['0 > 0', 'False']); await back.click(); assert.deepEqual(await panel(page), ['1 - 1', '0']); assert.deepEqual(await xs(page), [place('printer')]); assert.equal(calls.length, 0);
    await page.getByRole('button', { name: 'Voltar ao início' }).click(); assert.deepEqual(await panel(page), ['Impressora', 'ligada']);

    // Os dois erros: o texto no range e o while que não acaba.
    await page.getByRole('button', { name: /aspas no range/ }).click(); await page.locator('.logic-screen .is-error', { hasText: "TypeError: 'str' object cannot be interpreted as an integer" }).waitFor(); await shot(page, '10-erro-range'); await page.getByRole('button', { name: 'Voltar ao programa certo' }).click();
    await page.getByRole('button', { name: /while sem fim/ }).click(); await page.locator('.logic-screen .is-error', { hasText: 'KeyboardInterrupt' }).waitFor({ timeout: 20000 }); assert.deepEqual(await output(page), ['Na fila: 3', 'Na fila: 3', 'Na fila: 3', 'KeyboardInterrupt']); await shot(page, '11-erro-while');

    await page.getByRole('tab', { name: 'Teoria' }).click(); await page.getByRole('heading', { name: 'range com 1, 2 ou 3 números' }).waitFor(); await fits(page); await shot(page, '12-teoria', true);
    const answer = async wrong => { for (const [i, q] of logicQuizzes.loops.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); await shot(page, '13-quiz', true); await answer(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await answer(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    assert.equal((await db.query("SELECT state FROM learning_enrollments WHERE user_id=$1 AND module_id='logic'", [user])).rows[0].state, 'ACTIVE');
    await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).click(); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state: 'hidden' }); await page.getByRole('link', { name: 'Abrir aula 6' }).waitFor(); assert.equal(await page.locator('.nivel-trail .is-done').count(), 5); await shot(page, '14-mapa', true); await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, emails[1], { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await run(page).click();
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Sala fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    await number(page, 'fim').waitFor(); const inView = name => page.waitForFunction(label => { const box = document.querySelector(`.logic-range input[aria-label="${label}"]`)?.getBoundingClientRect(); return box && box.top > 60 && box.bottom <= innerHeight && box.height >= 44; }, name, { timeout: 8000 }); await inView('fim'); await page.getByRole('button', { name: '3 números' }).click(); await inView('começo'); await shot(page, 'celular-range');
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); const small = await page.locator('.logic-page button:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent)); assert.deepEqual(small, []); if (width === 320) await shot(page, 'celular-320'); }
    // Nenhum número: o for não repete e todos continuam na sala.
    await page.getByRole('button', { name: '2 números' }).click(); await number(page, 'começo').fill('3'); await number(page, 'fim').fill('1'); await send(page).click(); await visible('responder'); await shown(page, 'nenhum'); await shown(page, '0 crachás'); assert.deepEqual(await page.locator('.logic-code .is-skipped code').allTextContents(), ['    print("Crachá", numero)']); assert.equal((await xs(page)).length, 4); await shot(page, 'celular-nenhum');
    await queue(page).waitFor(); await queue(page).fill('4'); await page.getByRole('button', { name: 'Enviar' }).click(); await visible('informar a fila'); await shown(page, '4 > 0'); await shot(page, 'celular-fila'); await finished(page); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await shot(page, 'celular-inteiro', true);
    await page.getByRole('button', { name: 'Agora tente range(0, 4, 2)' }).click(); await number(page, 'pulo').waitFor(); assert.equal(await number(page, 'pulo').inputValue(), '2');
    for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); } await page.getByRole('tab', { name: /Teoria/ }).click(); await shot(page, 'celular-teoria', true); await page.context().close();
  };
  // Quem prefere menos movimento vê cada pessoa já no lugar final, sem quadro intermediário.
  const reduced = async () => {
    const page = watch(await login(browser, url, emails[2], { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await still(page); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); const node = document.querySelector('.logic-walker'); new MutationObserver(() => node.dataset.x.split(' ').filter(Boolean).forEach(x => window.seen.add(Number(x)))).observe(node, { attributes: true }); });
    await run(page).click(); await number(page, 'fim').waitFor(); await number(page, 'fim').fill('1'); await number(page, 'fim').press('Enter'); await queue(page).waitFor(); await queue(page).fill('0'); await queue(page).press('Enter'); await finished(page); assert.deepEqual(await output(page), ['Fila vazia']);
    const allowed = new Set(Object.keys(places).map(place)); for (const x of await page.evaluate(() => [...window.seen])) assert.ok(allowed.has(x), `Quadro intermediário em ${x}`); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: trava pela aula 4; range com 1, 2 e 3 números; quiz só depois das duas partes; pausa no meio da caminhada; fila que anda; for e while sem nenhuma volta; dois erros; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
