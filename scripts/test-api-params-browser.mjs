import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { apiQuizzes } from '../frontend/app/api-quiz-data.mjs';
import { apiTrail, gitTrail, logicTrail } from '../frontend/app/learning-catalog.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, settle, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 2 de FastAPI em Chromium: livro pelo número, filtro pelo autor, 422, erros, Teoria, quiz e mapa. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=api-params. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/fastapi/parametros`, map = `${origin}/modulos/nivelamento`, { places } = logicScenes.shelves, errors = [];
  const emails = ['estante@example.com', 'celular@example.com', 'calma@example.com'], ids = []; for (const email of emails) ids.push(await createAccount(email));
  const version = async id => (await db.query('SELECT max(version) AS v FROM learning_courses WHERE module_id=$1', [id])).rows[0].v, versions = { logic: await version('logic'), github: await version('github'), fastapi: await version('fastapi') };
  const finish = (id, module, lessons) => Promise.all(lessons.map(({ id: lesson }) => db.query('INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,$2,$3,$4,now(),now(),6)', [id, module, versions[module], lesson])));
  const enroll = (id, module, state) => db.query('INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES ($1,$2,$3,$4,$5,now(),$6)', [randomUUID(), id, module, versions[module], state, state === 'COMPLETED' ? new Date() : null]);
  for (const id of ids) { await enroll(id, 'logic', 'COMPLETED'); await finish(id, 'logic', logicTrail); await enroll(id, 'github', 'COMPLETED'); await finish(id, 'github', gitTrail); await enroll(id, 'fastapi', 'ACTIVE'); }
  const [user, mobile, calm] = ids; for (const id of [mobile, calm]) await finish(id, 'fastapi', apiTrail.slice(0, 1));
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Abrir as estantes' }), send = page => page.getByRole('button', { name: 'Executar', exact: true }), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const number = /Qual número vai no endereço/, which = /qual livro volta/, author = /Qual autor vai no filtro/, amount = /quantos livros voltam/, text = /O que vai no lugar do número/, reply = /o que a API vai responder/;
  const group = (page, name) => page.getByRole('group', { name }), pick = (page, name, option) => group(page, name).getByRole('button', { name: option, exact: true }).click();
  const web = page => page.locator('.logic-memory .api-browser'), body = page => web(page).locator('pre').textContent(), badge = page => web(page).locator('.api-address b').textContent(), address = page => web(page).locator('.api-address code').textContent();
  const terminal = page => page.locator('.logic-terminal .git-terminal'), room = page => page.locator('.logic-room').getAttribute('aria-label'), current = page => page.locator('.logic-source .is-current code').textContent();
  const xs = async page => (await page.locator('.logic-walker').evaluateAll(list => list.map(e => e.dataset.x))).map(x => x ? Number(x) : null), spot = name => Number(places[name].x.toFixed(2));
  const still = page => page.waitForFunction(() => [...document.querySelectorAll('.logic-walker')].every(e => e.dataset.moving !== 'true')), walking = page => page.locator('.logic-walker[data-moving=true]').first().waitFor();
  const finished = page => page.getByText('Pedidos respondidos').waitFor({ timeout: 60000 }), alert = (page, message) => page.getByRole('alert').filter({ hasText: message }).waitFor(), said = (page, message) => page.locator('.logic-guess', { hasText: message }).waitFor({ timeout: 40000 }), turn = (page, message) => page.locator('.logic-caption', { hasText: message }).waitFor({ timeout: 40000 });
  const plain = async page => assert.deepEqual(await page.locator('.logic-theory .logic-code code').evaluateAll(list => [...new Set(list.map(e => getComputedStyle(e).backgroundColor))]).then(found => found.filter(color => color !== 'rgba(0, 0, 0, 0)')), []);
  const inScreen = async page => { const box = await web(page).boundingBox(); assert.ok(box.y > 0 && box.y + box.height <= 900, `Navegador fora da tela: ${box.y + box.height}`); };
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/fastapi-params`)).json(), runs = async id => Number((await db.query('SELECT count(*) AS n FROM learning_runs WHERE user_id=$1', [id])).rows[0].n);

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    // A aula 2 só abre depois da aprovação na aula 1.
    await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await finish(user, 'fastapi', apiTrail.slice(0, 1));
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('button', { name: /3\. FastAPI/ }).click(); await page.getByRole('heading', { name: '3. FastAPI' }).waitFor(); assert.equal(await page.locator('.nivel-trail li').count(), 5); assert.equal(await page.locator('.nivel-trail .is-soon').count(), 5 - apiTrail.length); await page.waitForTimeout(400); await shot(page, '01-mapa', true);
    await page.getByRole('link', { name: 'Abrir aula 2' }).click(); await run(page).waitFor(); await page.getByText('FastAPI · Aula 2 de 5').waitFor(); await fits(page); await shot(page, '02-inicio');

    // Parte 1: a atendente confere os números na ordem da lista e para no livro pedido.
    await speed(page, '2'); await run(page).click(); await turn(page, 'As chaves marcam'); assert.equal(await current(page), '@app.get("/livros/{livro_id}")'); await group(page, number).waitFor({ timeout: 30000 });
    assert.equal(await address(page), '127.0.0.1:8000/livros/__'); await send(page).click(); await alert(page, 'Escolha o número'); await pick(page, number, '3'); assert.equal(await address(page), '127.0.0.1:8000/livros/3'); await send(page).click(); await alert(page, 'palpite'); await pick(page, which, 'O Quinze'); await inScreen(page); await fits(page); await shot(page, '03-pergunta');
    const sent = page.waitForRequest(r => r.url().endsWith('/api/fastapi/params-path/simulations')); await send(page).click(); assert.deepEqual(JSON.parse((await sent).postData()), { book: 3 }, 'O palpite não vai ao servidor');
    await turn(page, 'No endereço, tudo é texto'); await still(page); assert.equal((await xs(page))[0], spot('desk')); await speed(page, '1');
    await turn(page, 'O id 1 é igual a 3'); await walking(page); await page.waitForTimeout(200); await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await xs(page); await page.waitForTimeout(400); assert.deepEqual(await xs(page), stopped); await page.getByRole('button', { name: 'Reproduzir' }).click();
    await still(page); assert.equal((await xs(page))[0], spot('b1')); assert.match(await room(page), /1 == 3; False.*confere o livro 1/); await shot(page, '04-confere-1'); await speed(page, '2');
    await turn(page, 'O id 3 é igual a 3? É: achou'); await still(page); assert.equal((await xs(page))[0], spot('b3')); assert.match(await room(page), /3 == 3; True.*Em destaque: Quincas Borba/); await shot(page, '05-achou');
    await said(page, 'Seu palpite: O Quinze. Apareceu: Quincas Borba.'); await still(page); assert.equal(await badge(page), '200 OK'); assert.equal(await body(page), '{"id":3,"titulo":"Quincas Borba","autor":"Machado"}'); assert.match(await terminal(page).locator('.is-staged').last().textContent(), /GET \/livros\/3 HTTP\/1\.1" 200 OK/); await inScreen(page); await shot(page, '06-resposta');

    // Parte 2: o filtro devolve sempre uma lista.
    await group(page, author).waitFor({ timeout: 30000 }); assert.equal(await runs(user), 0); assert.equal((await lesson(page)).quizUnlocked, false); await pick(page, author, 'Machado'); assert.equal(await address(page), '127.0.0.1:8000/livros?autor=Machado'); await pick(page, amount, '2 livros'); await inScreen(page); await fits(page); await shot(page, '07-filtro'); await send(page).click();
    await turn(page, 'O for passou por todos'); await still(page); assert.equal((await xs(page))[0], spot('b3')); assert.match(await room(page), /Em destaque: Dom Casmurro e Quincas Borba/); await shot(page, '08-achados');
    await said(page, 'Você acertou o palpite: 2 livros.'); assert.equal(await body(page), '[{"id":1,"titulo":"Dom Casmurro","autor":"Machado"},{"id":3,"titulo":"Quincas Borba","autor":"Machado"}]'); await still(page); await inScreen(page); await shot(page, '09-lista');

    // Parte 3: o tipo errado para no balcão.
    await group(page, text).waitFor({ timeout: 30000 }); await pick(page, text, 'dois'); await pick(page, reply, 'erro 404'); await shot(page, '10-tipo'); await send(page).click(); await turn(page, 'não sai do balcão'); await still(page); assert.equal((await xs(page))[0], spot('desk'));
    await said(page, 'Seu palpite: erro 404. Apareceu: erro 422.'); assert.equal(await badge(page), '422 Unprocessable Entity'); assert.match(await body(page), /"loc":\["path","livro_id"\]/); assert.match(await terminal(page).textContent(), /GET \/livros\/dois HTTP\/1\.1" 422/); await inScreen(page); await shot(page, '11-422');
    await finished(page); assert.equal(await runs(user), 1); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page);
    const calls = []; page.on('request', r => { if (r.url().includes('/api/fastapi/')) calls.push(r.url()); }); await page.getByRole('button', { name: 'Etapa anterior' }).click(); await page.getByRole('button', { name: 'Próxima etapa' }).click(); assert.equal(calls.length, 0, 'Voltar não refaz a chamada');
    await page.getByRole('button', { name: 'Trocar o último pedido' }).click(); await pick(page, text, '2.5'); await pick(page, reply, 'erro 422'); await send(page).click(); await said(page, 'Você acertou o palpite: erro 422.'); await finished(page);

    for (const [name, reached, picture, end] of [[/nomes diferentes/, 'Field required', '12-erro-nomes', '200 OK'], [/rotas na ordem errada/, '"input":"novos"', '13-erro-ordem', '200 OK'], [/livro que não existe/, 'null', '14-erro-null', '200 OK']]) { await page.getByRole('button', { name }).click(); await web(page).locator('pre', { hasText: reached }).waitFor({ timeout: 20000 }); await still(page); await shot(page, picture); await page.getByText('Pausado', { exact: true }).waitFor({ timeout: 30000 }); assert.equal(await badge(page), end); await fits(page); await page.getByRole('button', { name: 'Voltar à API certa' }).click(); }

    await page.getByRole('tab', { name: 'Teoria' }).click(); for (const name of ['O que é um parâmetro?', 'Os dois tipos: caminho e consulta', 'Como ler o endereço', 'Dois filtros juntos', 'Espaços e acentos no endereço', 'Os tipos', 'Obrigatório ou opcional?', 'Como ler o 422', '404 ou 422?', 'A ordem das rotas', 'Continua sendo GET', 'Continue sua API no computador', 'Erros comuns']) await page.getByRole('heading', { name, exact: true }).waitFor();
    await plain(page); assert.equal(await page.locator('.setup-steps > li').count(), 8); for (const command of ['.venv\\Scripts\\activate', 'source .venv/bin/activate', 'source .venv/Scripts/activate']) await page.locator('.setup-steps code', { hasText: command }).first().waitFor(); assert.match(await page.locator('.setup-steps').textContent(), /Command Prompt/); assert.equal(await page.locator('.logic-theory .api-docs p').count(), 2); await fits(page); await shot(page, '15-teoria', true);
    const solve = async wrong => { for (const [i, q] of apiQuizzes.params.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); await fits(page); await shot(page, '16-quiz', true); await solve(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await solve(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('button', { name: /3\. FastAPI/ }).click(); await page.locator('.nivel-trail .is-done').nth(1).waitFor(); await shot(page, '17-mapa-fim', true); await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, emails[1], { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await settle(page, run(page)); await run(page).click();
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Sala fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    const sizes = async name => { for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); const small = await page.locator('.logic-page button:visible, .logic-page input:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.placeholder)); assert.deepEqual(small, []); await shot(page, `${name}-${width}`); } };
    const inView = () => page.waitForFunction(() => { const box = document.querySelector('.logic-guess-field button')?.getBoundingClientRect(); return box && box.top > 60 && box.bottom <= innerHeight; }, null, { timeout: 8000 });
    await group(page, number).waitFor({ timeout: 30000 }); await inView(); await sizes('celular-numero'); await pick(page, number, '2'); await pick(page, which, 'O Quinze'); await send(page).click(); await visible('pedir o livro'); await turn(page, 'O id 2 é igual a 2'); await still(page); await shot(page, 'celular-estante'); await said(page, 'Você acertou o palpite: O Quinze.');
    await group(page, author).waitFor({ timeout: 40000 }); await inView(); await sizes('celular-autor'); await pick(page, author, 'Clarice'); await pick(page, amount, '1 livro'); await send(page).click(); await visible('filtrar'); await said(page, 'Seu palpite: 1 livro. Apareceu: nenhum livro.'); assert.equal(await body(page), '[]'); assert.equal(await badge(page), '200 OK'); await shot(page, 'celular-vazio');
    await group(page, text).waitFor({ timeout: 40000 }); await inView(); await pick(page, text, '2.5'); await pick(page, reply, 'erro 422'); await send(page).click(); await finished(page); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await shot(page, 'celular-inteiro', true);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); await shot(page, `celular-${width}-${String(name).slice(1, -1)}`, true); } }
    await page.context().close();
  };
  // Quem prefere menos movimento vê cada pessoa já no lugar final.
  const reduced = async () => {
    const page = watch(await login(browser, url, emails[2], { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); for (const node of document.querySelectorAll('.logic-walker')) new MutationObserver(() => node.dataset.x.split(' ').filter(Boolean).forEach(x => window.seen.add(Number(x)))).observe(node, { attributes: true }); });
    await run(page).click(); for (const [field, option, guess, answer] of [[number, '1', which, 'Dom Casmurro'], [author, 'Rachel', amount, '1 livro'], [text, 'dois', reply, 'o livro 2']]) { await group(page, field).waitFor({ timeout: 60000 }); await pick(page, field, option); await pick(page, guess, answer); await send(page).click(); } await finished(page);
    const allowed = new Set(Object.keys(places).map(spot)), seen = await page.evaluate(() => [...window.seen]); assert.ok(seen.length > 3); for (const x of seen) assert.ok(allowed.has(x), `Quadro intermediário em ${x}`); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: aula 2 de FastAPI abre após a aula 1; livro pelo número, conferido em ordem; filtro com dois livros e com lista vazia; 422 antes da função; três exemplos de erro; Teoria; quiz só depois das três partes; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
