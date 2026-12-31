import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { apiQuizzes } from '../frontend/app/api-quiz-data.mjs';
import { apiTrail, gitTrail, logicTrail } from '../frontend/app/learning-catalog.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, settle, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 1 de FastAPI em Chromium: pré-requisito sem a prática, rota do aluno, pedido e resposta, 404, erros, quiz, mapa e as instalações nas Teorias. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=api-first. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/fastapi/primeira-api`, map = `${origin}/modulos/nivelamento`, { places } = logicScenes.library, errors = [];
  const emails = ['livros@example.com', 'celular@example.com', 'calma@example.com'], ids = []; for (const email of emails) ids.push(await createAccount(email));
  const version = async id => (await db.query('SELECT max(version) AS v FROM learning_courses WHERE module_id=$1', [id])).rows[0].v, versions = { logic: await version('logic'), github: await version('github') };
  const finish = (id, module, lessons) => Promise.all(lessons.map(({ id: lesson }) => db.query('INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,$2,$3,$4,now(),now(),6)', [id, module, versions[module], lesson])));
  const enroll = (id, module, state) => db.query('INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES ($1,$2,$3,$4,$5,now(),$6)', [randomUUID(), id, module, versions[module], state, state === 'COMPLETED' ? new Date() : null]);
  for (const id of ids) { await enroll(id, 'logic', 'COMPLETED'); await finish(id, 'logic', logicTrail); await finish(id, 'github', gitTrail.slice(0, 4)); }
  const [user, mobile, calm] = ids; await enroll(user, 'github', 'ACTIVE'); for (const id of [mobile, calm]) { await enroll(id, 'github', 'COMPLETED'); await finish(id, 'github', gitTrail.slice(4)); }
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Abrir a biblioteca' }), send = page => page.getByRole('button', { name: 'Executar', exact: true }), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const route = page => page.getByLabel('Endereço que vai mostrar os livros'), pick = (page, group, name) => page.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click(), show = /o que o navegador vai mostrar/, target = /Qual endereço você vai pedir/, reply = /o que a API vai responder/;
  const web = page => page.locator('.logic-memory .api-browser'), body = page => web(page).locator('pre').textContent(), badge = page => web(page).locator('.api-address b').textContent(), address = page => web(page).locator('.api-address code').textContent();
  const terminal = page => page.locator('.logic-terminal .git-terminal'), room = page => page.locator('.logic-room').getAttribute('aria-label'), current = page => page.locator('.logic-source .is-current code').textContent();
  const xs = async page => (await page.locator('.logic-walker').evaluateAll(list => list.map(e => e.dataset.x))).map(x => x ? Number(x) : null), spot = name => Number(places[name].x.toFixed(2));
  const still = page => page.waitForFunction(() => [...document.querySelectorAll('.logic-walker')].every(e => e.dataset.moving !== 'true')), walking = page => page.locator('.logic-walker[data-moving=true]').first().waitFor();
  const finished = page => page.getByText('Pedidos respondidos').waitFor({ timeout: 60000 }), alert = (page, text) => page.getByRole('alert').filter({ hasText: text }).waitFor(), said = (page, text) => page.locator('.logic-guess', { hasText: text }).waitFor({ timeout: 40000 }), turn = (page, text) => page.locator('.logic-caption', { hasText: text }).waitFor({ timeout: 40000 });
  // O destaque dos comandos no texto não pode cobrir os blocos de código escuros.
  const plain = async page => assert.deepEqual(await page.locator('.logic-theory .logic-code code').evaluateAll(list => [...new Set(list.map(e => getComputedStyle(e).backgroundColor))]).then(found => found.filter(color => color !== 'rgba(0, 0, 0, 0)')), []);
  const inScreen = async page => { const box = await web(page).boundingBox(); assert.ok(box.y > 0 && box.y + box.height <= 900, `Navegador fora da tela: ${box.y + box.height}`); };
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/fastapi-first`)).json(), runs = async id => Number((await db.query('SELECT count(*) AS n FROM learning_runs WHERE user_id=$1', [id])).rows[0].n);

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    // Com quatro aulas de GitHub, FastAPI continua fechado; a quinta abre a parada, mesmo sem a prática.
    await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await page.getByText('Conclua GitHub para abrir esta trilha.').waitFor(); await fits(page);
    await finish(user, 'github', gitTrail.slice(4)); await db.query("UPDATE learning_enrollments SET state='COMPLETED',completed_at=now() WHERE user_id=$1 AND module_id='github'", [user]);
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('button', { name: /3\. FastAPI/ }).click(); await page.getByRole('heading', { name: '3. FastAPI' }).waitFor(); assert.equal(await page.locator('.nivel-trail li').count(), 5); assert.equal(await page.locator('.nivel-trail .is-soon').count(), 5 - apiTrail.length); await page.waitForTimeout(400); await fits(page); await shot(page, '01-mapa', true);
    await page.getByRole('link', { name: 'Abrir aula 1' }).click(); await run(page).waitFor(); await page.getByText('FastAPI · Aula 1 de 5').waitFor(); await fits(page); await shot(page, '02-inicio');

    // Parte 1: sem servidor não há atendente; a rota é do aluno.
    await speed(page, '2'); await run(page).click(); await turn(page, 'Este é o main.py'); assert.match(await room(page), /fechada.*Não há atendente/); await turn(page, 'FastAPI() cria a API'); assert.equal(await current(page), 'app = FastAPI()');
    await route(page).waitFor({ timeout: 30000 }); await page.waitForTimeout(400); assert.equal(await route(page).evaluate(e => e === document.activeElement), true);
    for (const [text, problem] of [['', 'Escreva o endereço'], ['livros', 'começa com a barra'], ['/Livros', 'letras minúsculas'], ['/li', 'de 3 a 20'], ['/docs', 'já é do FastAPI'], ['/autores', 'A função devolve livros'], ['/acervo', 'palpite']]) { await route(page).fill(text); await page.keyboard.press('Enter'); await alert(page, problem); }
    await pick(page, show, 'o código da função'); assert.match(await current(page), /@app\.get\("\/acervo"\)/); await fits(page); await shot(page, '03-rota');
    const sent = page.waitForRequest(r => r.url().endsWith('/api/fastapi/first-route/simulations')); await send(page).click(); assert.deepEqual(JSON.parse((await sent).postData()), { route: '/acervo' }, 'O palpite não vai ao servidor');
    await turn(page, 'A biblioteca abriu'); await speed(page, '1'); await still(page); assert.equal((await xs(page))[0], spot('desk')); assert.match(await terminal(page).textContent(), /Server started at http:\/\/127\.0\.0\.1:8000/); await shot(page, '04-servidor');
    await turn(page, 'Ele faz um pedido GET'); await walking(page); await page.waitForTimeout(200); await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await xs(page); await page.waitForTimeout(400); assert.deepEqual(await xs(page), stopped); assert.ok(![spot('home'), spot('counter')].includes(stopped[1]), 'Pausa no meio do caminho'); await shot(page, '05-pedido'); await page.getByRole('button', { name: 'Reproduzir' }).click(); await speed(page, '2');
    await turn(page, 'procura uma rota'); assert.equal(await current(page), '@app.get("/acervo")'); assert.equal(await web(page).locator('b').count(), 0, 'Ainda sem resposta');
    await turn(page, 'Só agora a função é executada'); await walking(page); await still(page); assert.equal((await xs(page))[0], spot('shelf')); await shot(page, '06-estante');
    await said(page, 'Seu palpite: o código da função. Apareceu: a lista de livros.'); await still(page); assert.equal(await address(page), '127.0.0.1:8000/acervo'); assert.equal(await badge(page), '200 OK'); assert.equal(await body(page), '["Dom Casmurro","O Quinze","Vidas Secas"]'); assert.match(await terminal(page).locator('.is-staged').last().textContent(), /GET \/acervo HTTP\/1\.1" 200 OK/); await inScreen(page); await shot(page, '07-resposta');

    // Parte 2: a pergunta fica no navegador, e o 404 não derruba o servidor.
    await page.getByRole('group', { name: target }).waitFor({ timeout: 30000 }); assert.equal(await runs(user), 0); assert.equal((await lesson(page)).quizUnlocked, false); await send(page).click(); await alert(page, 'Escolha o endereço'); await pick(page, target, '/autores'); assert.equal(await address(page), '127.0.0.1:8000/autores'); await send(page).click(); await alert(page, 'palpite'); await pick(page, reply, 'nada, ela desliga'); await fits(page); await shot(page, '08-outro'); await send(page).click();
    await said(page, 'Seu palpite: nada, ela desliga. Apareceu: erro 404.'); assert.equal(await badge(page), '404 Not Found'); assert.equal(await body(page), '{"detail":"Not Found"}'); assert.match(await room(page), /Biblioteca aberta/); assert.match(await terminal(page).locator('.is-pending').textContent(), /GET \/autores HTTP\/1\.1" 404/); await inScreen(page); await shot(page, '09-404');
    await finished(page); await web(page).locator('.api-docs code', { hasText: '/acervo' }).waitFor(); assert.equal(await runs(user), 1); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page); await shot(page, '10-docs');
    const calls = []; page.on('request', r => { if (r.url().includes('/api/fastapi/')) calls.push(r.url()); }); await page.getByRole('button', { name: 'Etapa anterior' }).click(); assert.equal(await badge(page), '404 Not Found'); await page.getByRole('button', { name: 'Próxima etapa' }).click(); assert.equal(calls.length, 0, 'Voltar não refaz a chamada');
    await page.getByRole('button', { name: 'Pedir outro endereço' }).click(); await pick(page, target, '/filmes'); await pick(page, reply, 'erro 404'); await send(page).click(); await said(page, 'Você acertou o palpite: erro 404.'); await finished(page);

    for (const [name, text, picture] of [[/esquecer o @app\.get/, '404 Not Found', '11-erro-rota'], [/endereço digitado errado/, '404 Not Found', '12-erro-endereco'], [/servidor desligado/, 'ERR_CONNECTION_REFUSED', '13-erro-desligado']]) { await page.getByRole('button', { name }).click(); await web(page).getByText(text).waitFor({ timeout: 20000 }); await still(page); if (text.startsWith('ERR')) assert.match(await room(page), /fechada.*Não há atendente/); await shot(page, picture); await page.getByText('Pausado', { exact: true }).waitFor({ timeout: 30000 }); assert.equal(await badge(page), '200 OK', 'O exemplo termina corrigido'); await page.getByRole('button', { name: 'Voltar à API certa' }).click(); }

    await page.getByRole('tab', { name: 'Teoria' }).click(); for (const name of ['O que é uma API?', 'O caminho de um pedido', 'Os códigos de resposta', 'O que é JSON?', 'O que é o FastAPI?', 'O código, linha por linha', 'Crie sua API no computador', 'Cada comando desta aula', 'A página /docs', 'Erros comuns']) await page.getByRole('heading', { name, exact: true }).waitFor();
    await plain(page); assert.equal(await page.locator('.setup-steps > li').count(), 8); for (const command of ['.venv\\Scripts\\activate', 'source .venv/bin/activate', 'source .venv/Scripts/activate']) await page.locator('.setup-steps code', { hasText: command }).first().waitFor(); assert.match(await page.locator('.setup-steps').textContent(), /Command Prompt/); assert.deepEqual(await page.locator('.git-command h3 > code').allTextContents(), ['python -m venv', 'activate', 'pip install', 'fastapi dev']); await fits(page); await shot(page, '14-teoria', true);
    const solve = async wrong => { for (const [i, q] of apiQuizzes.first.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); await shot(page, '15-quiz', true); await solve(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await solve(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('button', { name: /3\. FastAPI/ }).click(); await page.locator('.nivel-trail .is-done').waitFor(); assert.equal(await page.locator('.nivel-trail .is-soon').count(), 5 - apiTrail.length); await shot(page, '16-mapa-fim', true);

    // As primeiras aulas de Lógica e de GitHub ensinam a instalar as ferramentas, só na Teoria.
    for (const [lessonPath, heading, count, name] of [['/modulos/logica/print-e-input', 'Programe no seu computador', 7, '17-instalar-python'], ['/modulos/github/primeiro-commit', 'Instale o Git', 6, '18-instalar-git']]) {
      await page.goto(origin + lessonPath); await page.getByRole('tab', { name: 'Teoria' }).click(); const title = page.getByRole('heading', { name: heading, exact: true }); await title.waitFor(); await plain(page); assert.equal(await page.locator('.setup-steps > li').count(), count); await fits(page); if (shots) await page.locator('section', { has: title }).last().screenshot({ path: path.join(shots, `${name}.png`) });
    }
    await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, emails[1], { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await settle(page, run(page)); await run(page).click();
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Sala fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    const sizes = async name => { for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); const small = await page.locator('.logic-page button:visible, .logic-page input:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.placeholder)); assert.deepEqual(small, []); await shot(page, `${name}-${width}`); } };
    const inView = selector => page.waitForFunction(css => { const box = document.querySelector(css)?.getBoundingClientRect(); return box && box.top > 60 && box.bottom <= innerHeight; }, `.logic-guess-field ${selector}`, { timeout: 8000 });
    await route(page).waitFor({ timeout: 30000 }); await inView('input'); await sizes('celular-rota'); await route(page).fill('/livros'); await pick(page, show, 'a lista de livros'); await send(page).click(); await visible('responder'); await said(page, 'Você acertou o palpite: a lista de livros.');
    await page.getByRole('group', { name: target }).waitFor({ timeout: 40000 }); await inView('button'); await sizes('celular-outro'); await pick(page, target, '/revistas'); await pick(page, reply, 'erro 404'); await send(page).click(); await visible('pedir outro endereço'); await finished(page); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await shot(page, 'celular-inteiro', true);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); await shot(page, `celular-${width}-${String(name).slice(1, -1)}`, true); } }
    for (const lessonPath of ['/modulos/logica/print-e-input', '/modulos/github/primeiro-commit']) for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await page.goto(origin + lessonPath); await page.getByRole('tab', { name: 'Teoria' }).click(); await fits(page); if (shots) await page.locator('section', { has: page.locator('.setup-steps') }).last().screenshot({ path: path.join(shots, `celular-${width}-${lessonPath.split('/')[2]}.png`) }); }
    await page.context().close();
  };
  // Quem prefere menos movimento vê cada pessoa já no lugar final.
  const reduced = async () => {
    const page = watch(await login(browser, url, emails[2], { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); for (const node of document.querySelectorAll('.logic-walker')) new MutationObserver(() => node.dataset.x.split(' ').filter(Boolean).forEach(x => window.seen.add(Number(x)))).observe(node, { attributes: true }); });
    await run(page).click(); await route(page).waitFor({ timeout: 30000 }); await route(page).fill('/livros'); await pick(page, show, 'uma página vazia'); await send(page).click(); await page.getByRole('group', { name: target }).waitFor({ timeout: 60000 }); await pick(page, target, '/filmes'); await pick(page, reply, 'erro 404'); await send(page).click(); await finished(page);
    const allowed = new Set(Object.keys(places).map(spot)), seen = await page.evaluate(() => [...window.seen]); assert.ok(seen.length > 3); for (const x of seen) assert.ok(allowed.has(x), `Quadro intermediário em ${x}`); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: FastAPI abre com as cinco aulas de GitHub, sem a prática; rota do aluno; pedido, função e resposta em JSON; 404 com o servidor ligado; /docs; três exemplos de erro; quiz só depois das duas partes; instalações nas Teorias de Lógica, GitHub e FastAPI; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
