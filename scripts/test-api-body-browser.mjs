import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { apiQuizzes } from '../frontend/app/api-quiz-data.mjs';
import { apiTrail, gitTrail, logicTrail } from '../frontend/app/learning-catalog.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, settle, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 3 de FastAPI em Chromium: ficha certa, ficha com problema, lista, erros, Teoria, quiz e mapa. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=api-body. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/fastapi/receber-dados`, map = `${origin}/modulos/nivelamento`, { places } = logicScenes.receiving, errors = [];
  const emails = ['recebe@example.com', 'celular@example.com', 'calma@example.com'], ids = []; for (const email of emails) ids.push(await createAccount(email));
  const version = async id => (await db.query('SELECT max(version) AS v FROM learning_courses WHERE module_id=$1', [id])).rows[0].v, versions = { logic: await version('logic'), github: await version('github'), fastapi: await version('fastapi') };
  const finish = (id, module, lessons) => Promise.all(lessons.map(({ id: lesson }) => db.query('INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,$2,$3,$4,now(),now(),6)', [id, module, versions[module], lesson])));
  const enroll = (id, module, state) => db.query('INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES ($1,$2,$3,$4,$5,now(),$6)', [randomUUID(), id, module, versions[module], state, state === 'COMPLETED' ? new Date() : null]);
  for (const id of ids) { await enroll(id, 'logic', 'COMPLETED'); await finish(id, 'logic', logicTrail); await enroll(id, 'github', 'COMPLETED'); await finish(id, 'github', gitTrail); await enroll(id, 'fastapi', 'ACTIVE'); }
  const [user, mobile, calm] = ids; for (const id of [mobile, calm]) await finish(id, 'fastapi', apiTrail.slice(0, 2));
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Abrir o recebimento' }), send = page => page.getByRole('button', { name: 'Executar', exact: true }), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const gift = /Qual livro você vai doar/, code = /qual código volta/, wrong = /Qual é o problema da ficha/, enters = /o livro entra na estante/, amount = /quantos livros há na lista/;
  const group = (page, name) => page.getByRole('group', { name }), pick = (page, name, option) => group(page, name).getByRole('button', { name: option, exact: true }).click();
  const web = page => page.locator('.logic-memory .api-browser'), form = page => web(page).locator('.api-sent > pre').first().textContent(), body = page => web(page).locator('pre').last().textContent(), badge = page => web(page).locator('.is-good, .is-bad').textContent(), address = page => web(page).locator('.api-address code').textContent();
  const terminal = page => page.locator('.logic-terminal .git-terminal'), room = page => page.locator('.logic-room').getAttribute('aria-label'), current = page => page.locator('.logic-source .is-current code').textContent();
  const xs = async page => (await page.locator('.logic-walker').evaluateAll(list => list.map(e => e.dataset.x))).map(x => x ? Number(x) : null), spot = name => Number(places[name].x.toFixed(2));
  const still = page => page.waitForFunction(() => [...document.querySelectorAll('.logic-walker')].every(e => e.dataset.moving !== 'true')), walking = page => page.locator('.logic-walker[data-moving=true]').first().waitFor();
  const finished = page => page.getByText('Livros conferidos').waitFor({ timeout: 60000 }), alert = (page, message) => page.getByRole('alert').filter({ hasText: message }).waitFor(), said = (page, message) => page.locator('.logic-guess', { hasText: message }).waitFor({ timeout: 40000 }), turn = (page, message) => page.locator('.logic-caption', { hasText: message }).waitFor({ timeout: 40000 });
  const plain = async page => assert.deepEqual(await page.locator('.logic-theory .logic-code code').evaluateAll(list => [...new Set(list.map(e => getComputedStyle(e).backgroundColor))]).then(found => found.filter(color => color !== 'rgba(0, 0, 0, 0)')), []);
  const inScreen = async page => { const box = await web(page).boundingBox(); assert.ok(box.y > 0 && box.y + box.height <= 900, `Navegador fora da tela: ${box.y + box.height}`); };
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/fastapi-body`)).json(), runs = async id => Number((await db.query('SELECT count(*) AS n FROM learning_runs WHERE user_id=$1', [id])).rows[0].n);

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    // A aula 3 só abre depois da aprovação na aula 2.
    await finish(user, 'fastapi', apiTrail.slice(0, 1)); await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await finish(user, 'fastapi', apiTrail.slice(1, 2));
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('button', { name: /3\. FastAPI/ }).click(); await page.getByRole('heading', { name: '3. FastAPI' }).waitFor(); assert.equal(await page.locator('.nivel-trail .is-soon').count(), 5 - apiTrail.length); await page.waitForTimeout(400); await shot(page, '01-mapa', true);
    await page.getByRole('link', { name: 'Abrir aula 3' }).click(); await run(page).waitFor(); await page.getByText('FastAPI · Aula 3 de 5').waitFor(); await fits(page); await shot(page, '02-inicio');

    // Parte 1: a ficha certa é conferida no balcão e só depois o livro vai para a estante.
    await speed(page, '2'); await run(page).click(); await turn(page, 'Livro é um modelo'); assert.equal(await current(page), 'class Livro(BaseModel):'); await group(page, gift).waitFor({ timeout: 40000 });
    assert.equal(await address(page), '127.0.0.1:8000/docs'); await send(page).click(); await alert(page, 'Escolha o livro'); await pick(page, gift, 'Vidas Secas'); await send(page).click(); await alert(page, 'palpite'); await pick(page, code, '200 OK'); await inScreen(page); await fits(page); await shot(page, '03-pergunta');
    const sent = page.waitForRequest(r => r.url().endsWith('/api/fastapi/body-send/simulations')); await send(page).click(); assert.deepEqual(JSON.parse((await sent).postData()), { title: 'Vidas Secas' }, 'O palpite não vai ao servidor');
    await turn(page, 'O pedido leva duas coisas'); assert.equal(await form(page), '{"titulo": "Vidas Secas", "autor": "Graciliano", "ano": 1938}'); await still(page); await shot(page, '04-envio');
    await turn(page, 'confere a ficha com o modelo'); await still(page); assert.equal((await xs(page))[0], spot('desk')); assert.match(await room(page), /um lugar vazio/); await inScreen(page); await shot(page, '05-confere'); await speed(page, '1');
    await turn(page, 'O append guarda'); await walking(page); await page.waitForTimeout(200); await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await xs(page); await page.waitForTimeout(400); assert.deepEqual(await xs(page), stopped); await shot(page, '06-caminho'); await page.getByRole('button', { name: 'Reproduzir' }).click();
    await still(page); assert.equal((await xs(page))[0], spot('b4')); assert.match(await room(page), /o último é Vidas Secas/); await inScreen(page); await shot(page, '07-estante'); await speed(page, '2');
    await said(page, 'Seu palpite: 200 OK. Apareceu: 201 Created.'); await still(page); assert.equal(await badge(page), '201 Created'); assert.equal(await body(page), '{"id":4,"titulo":"Vidas Secas","autor":"Graciliano","ano":1938}'); assert.match(await terminal(page).locator('.is-staged').last().textContent(), /POST \/livros HTTP\/1\.1" 201 Created/); await inScreen(page); await shot(page, '08-resposta');

    // Parte 2: a ficha com problema volta, e a estante não muda.
    await group(page, wrong).waitFor({ timeout: 40000 }); assert.equal(await runs(user), 0); assert.equal((await lesson(page)).quizUnlocked, false); await pick(page, wrong, 'sem o ano'); await pick(page, enters, 'não entra'); await inScreen(page); await fits(page); await shot(page, '09-problema'); await send(page).click();
    await turn(page, 'O modelo pede o ano'); await still(page); assert.equal((await xs(page))[0], spot('desk')); assert.equal((await current(page)).trim(), 'ano: int'); assert.equal(await web(page).locator('mark').textContent(), 'falta "ano"');
    await said(page, 'Você acertou o palpite: não entra.'); assert.equal(await badge(page), '422 Unprocessable Entity'); assert.match(await body(page), /"loc":\["body","ano"\],"msg":"Field required"/); assert.match(await room(page), /o último é Vidas Secas/); await still(page); await inScreen(page); await shot(page, '10-422');

    // Parte 3: a lista confirma o que entrou.
    await group(page, amount).waitFor({ timeout: 40000 }); assert.equal(await address(page), '127.0.0.1:8000/livros'); await send(page).click(); await alert(page, 'Dê seu palpite'); await pick(page, amount, '5 livros'); await shot(page, '11-lista'); await send(page).click();
    await said(page, 'Seu palpite: 5 livros. Apareceu: 4 livros.'); assert.equal(await badge(page), '200 OK'); const list = JSON.parse(await body(page)); assert.deepEqual(list.map(b => b.id), [1, 2, 3, 4]); assert.equal(list[3].titulo, 'Vidas Secas'); await still(page); await inScreen(page); await shot(page, '12-quatro');
    await finished(page); assert.equal(await runs(user), 1); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page);
    const calls = []; page.on('request', r => { if (r.url().includes('/api/fastapi/')) calls.push(r.url()); }); await page.getByRole('button', { name: 'Etapa anterior' }).click(); await page.getByRole('button', { name: 'Próxima etapa' }).click(); assert.equal(calls.length, 0, 'Voltar não refaz a chamada');

    for (const [name, reached, picture] of [[/get no lugar de post/, 'Method Not Allowed', '13-erro-405'], [/sem o BaseModel/, '"loc":["query","ano"]', '14-erro-modelo'], [/vírgula sobrando/, 'JSON decode error', '15-erro-virgula']]) { await page.getByRole('button', { name }).click(); await web(page).locator('pre', { hasText: reached }).waitFor({ timeout: 20000 }); await still(page); await inScreen(page); await shot(page, picture); await page.getByText('Pausado', { exact: true }).waitFor({ timeout: 30000 }); assert.equal(await badge(page), '201 Created'); await fits(page); await page.getByRole('button', { name: 'Voltar à API certa' }).click(); }

    await page.getByRole('tab', { name: 'Teoria' }).click(); for (const name of ['O que é receber dados?', 'O corpo do pedido', 'O modelo, linha por linha', 'A rota, linha por linha', 'Como escrever o JSON', 'Campos obrigatórios e opcionais', 'O que o modelo aceita e o que recusa', 'Como ler o 422 do corpo', 'GET e POST comparados', 'Por que o navegador só faz GET?', 'Os códigos desta aula', 'Os livros somem?', 'Continue sua API no computador', 'Erros comuns']) await page.getByRole('heading', { name, exact: true }).waitFor();
    await plain(page); assert.equal(await page.locator('.setup-steps > li').count(), 8); for (const command of ['.venv\\Scripts\\activate', 'source .venv/bin/activate', 'source .venv/Scripts/activate']) await page.locator('.setup-steps code', { hasText: command }).first().waitFor(); assert.match(await page.locator('.setup-steps').textContent(), /Command Prompt.*Command\+S/s); await fits(page); await shot(page, '16-teoria', true);
    const solve = async wrong => { for (const [i, q] of apiQuizzes.body.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); await fits(page); await shot(page, '17-quiz', true); await solve(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await solve(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('button', { name: /3\. FastAPI/ }).click(); await page.locator('.nivel-trail .is-done').nth(2).waitFor(); await shot(page, '18-mapa-fim', true); await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, emails[1], { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await settle(page, run(page)); await run(page).click();
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Sala fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    const sizes = async name => { for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); const small = await page.locator('.logic-page button:visible, .logic-page input:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.placeholder)); assert.deepEqual(small, []); await shot(page, `${name}-${width}`); } };
    const inView = () => page.waitForFunction(() => { const box = document.querySelector('.logic-guess-field button')?.getBoundingClientRect(); return box && box.top > 60 && box.bottom <= innerHeight; }, null, { timeout: 8000 });
    await group(page, gift).waitFor({ timeout: 40000 }); await inView(); await sizes('celular-ficha'); await pick(page, gift, 'Capitães da Areia'); await pick(page, code, '201 Created'); await send(page).click(); await visible('enviar a ficha'); await turn(page, 'O append guarda'); await still(page); await shot(page, 'celular-estante'); await said(page, 'Você acertou o palpite: 201 Created.');
    await group(page, wrong).waitFor({ timeout: 40000 }); await inView(); await sizes('celular-problema'); await pick(page, wrong, 'ano: "mil"'); await pick(page, enters, 'entra'); await send(page).click(); await visible('enviar a ficha errada'); await said(page, 'Seu palpite: entra. Apareceu: não entra.'); assert.equal(await web(page).locator('mark').textContent(), '"ano": "mil"'); assert.match(await body(page), /"input":"mil"/); await shot(page, 'celular-422');
    await group(page, amount).waitFor({ timeout: 40000 }); await inView(); await pick(page, amount, '4 livros'); await send(page).click(); await finished(page); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await shot(page, 'celular-inteiro', true);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); await shot(page, `celular-${width}-${String(name).slice(1, -1)}`, true); } }
    await page.context().close();
  };
  // Quem prefere menos movimento vê cada pessoa já no lugar final.
  const reduced = async () => {
    const page = watch(await login(browser, url, emails[2], { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); for (const node of document.querySelectorAll('.logic-walker')) new MutationObserver(() => node.dataset.x.split(' ').filter(Boolean).forEach(x => window.seen.add(Number(x)))).observe(node, { attributes: true }); });
    await run(page).click(); for (const [field, option, guess, answer] of [[gift, 'Iracema', code, '201 Created'], [wrong, 'sem o ano', enters, 'não entra'], [null, null, amount, '3 livros']]) { await group(page, guess).waitFor({ timeout: 60000 }); if (field) await pick(page, field, option); await pick(page, guess, answer); await send(page).click(); } await finished(page);
    const allowed = new Set(Object.keys(places).map(spot)), seen = await page.evaluate(() => [...window.seen]); assert.ok(seen.length >= 3); for (const x of seen) assert.ok(allowed.has(x), `Quadro intermediário em ${x}`); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: aula 3 de FastAPI abre após a aula 2; ficha certa vira o quarto livro; ficha com problema recebe 422 e não entra; lista com quatro livros; três exemplos de erro; Teoria; quiz só depois das três partes; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
