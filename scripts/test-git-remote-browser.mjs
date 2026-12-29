import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { gitQuizzes } from '../frontend/app/git-quiz-data.mjs';
import { logicTrail } from '../frontend/app/learning-catalog.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, settle, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 3 de GitHub em Chromium: trava pela aula 2, push, clone, fetch, pull, envio recusado, erros, quiz e mapa. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=git-remote. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/github/enviar-e-baixar`, map = `${origin}/modulos/nivelamento`, { places } = logicScenes.post, errors = [];
  const emails = ['bia@example.com', 'celular@example.com', 'calma@example.com'], [user, mobile, calm] = [await createAccount(emails[0]), await createAccount(emails[1]), await createAccount(emails[2])];
  const version = async id => (await db.query('SELECT max(version) AS v FROM learning_courses WHERE module_id=$1', [id])).rows[0].v, versions = { logic: await version('logic'), github: await version('github') };
  const finish = (id, module, lesson) => db.query('INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,$2,$3,$4,now(),now(),6)', [id, module, versions[module], lesson]);
  const enroll = (id, module, state) => db.query('INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES ($1,$2,$3,$4,$5,now(),$6)', [randomUUID(), id, module, versions[module], state, state === 'COMPLETED' ? new Date() : null]);
  for (const id of [user, mobile, calm]) { await enroll(id, 'logic', 'COMPLETED'); await Promise.all(logicTrail.map(lesson => finish(id, 'logic', lesson.id))); await enroll(id, 'github', 'ACTIVE'); }
  for (const id of [user, mobile, calm]) await finish(id, 'github', 'github-commit');
  for (const id of [mobile, calm]) await finish(id, 'github', 'github-history');
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Abrir o terminal' }), send = page => page.getByRole('button', { name: 'Executar', exact: true }), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const pick = (page, group, name) => page.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click(), amount = /Quantos commits você faz/, arrive = /quantos pacotes chegam/, command = /Qual comando você usa primeiro/, folder = /o README\.md aparece/;
  const terminal = page => page.locator('.logic-source .git-terminal'), commands = page => terminal(page).locator('p > code').allTextContents(), answer = page => terminal(page).locator('pre').last().textContent();
  /** Linhas da tabela: código do commit e a situação em cada lugar. */
  const panel = page => page.locator('.git-places tbody tr').evaluateAll(rows => Object.fromEntries(rows.map(row => [row.querySelector('code').textContent, [...row.querySelectorAll('td')].map(cell => cell.textContent).join(' ')])));
  const files = page => page.locator('.git-places dl > div').first().locator('code').allTextContents(), heading = page => page.locator('#logic-code-title').textContent();
  const xs = async page => (await page.locator('.logic-walker').getAttribute('data-x')).split(' ').filter(Boolean).map(Number), still = page => page.locator('.logic-walker[data-moving=false]').waitFor(), walking = page => page.locator('.logic-walker[data-moving=true]').waitFor();
  const finished = page => page.getByText('Comandos concluídos').waitFor({ timeout: 60000 }), alert = (page, text) => page.getByRole('alert').filter({ hasText: text }).waitFor(), said = (page, text) => page.locator('.logic-guess', { hasText: text }).waitFor({ timeout: 40000 }), turn = (page, text) => page.locator('.logic-caption', { hasText: text }).waitFor({ timeout: 40000 }), asks = (page, group) => page.getByRole('group', { name: group }).waitFor({ timeout: 40000 });
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/github-remote`)).json(), runs = async id => Number((await db.query('SELECT count(*) AS n FROM learning_runs WHERE user_id=$1', [id])).rows[0].n);
  const spots = (...names) => names.map(name => Number(places[name].x.toFixed(2)));
  const atEnd = async page => assert.ok(await terminal(page).evaluate(e => e.scrollHeight - e.scrollTop - e.clientHeight < 4), 'Terminal não acompanhou o último comando');

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    // Sem a aula 2, a página não abre.
    await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await finish(user, 'github', 'github-history');
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByText('próxima aula: Enviar e baixar').waitFor(); assert.equal(await page.locator('.nivel-trail .is-soon').count(), 0); await page.waitForTimeout(500); await fits(page); await shot(page, '01-mapa', true);
    await page.getByRole('link', { name: 'Abrir aula 3' }).click(); await run(page).waitFor(); await page.getByText('GitHub · Aula 3 de 5').waitFor(); await fits(page); await shot(page, '02-inicio');

    // Parte 1: cadastrar não envia; o push leva os pacotes e o colega clona.
    await speed(page, '2'); await run(page).click(); await turn(page, 'só no seu computador'); assert.deepEqual(await panel(page), { e25a9c3: 'sim não não', b4ce1d7: 'sim não não', '7c1f0a2': 'sim não não' }); assert.equal(await heading(page), 'Seu terminal');
    await turn(page, 'cadastra o endereço'); await speed(page, '1'); assert.equal((await panel(page)).e25a9c3, 'sim não não'); await page.locator('.git-places dd', { hasText: 'https://github.com/seu-usuario/jogo.git' }).waitFor(); await shot(page, '03-endereco', true);
    await turn(page, 'leva os commits até o GitHub'); await walking(page); await page.waitForTimeout(250); await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await xs(page); await page.waitForTimeout(400); assert.deepEqual(await xs(page), stopped); assert.ok(!spots('desk', 'counter').includes(stopped[0]), 'Pausa no meio do caminho'); await shot(page, '04-push-caminho'); await page.getByRole('button', { name: 'Reproduzir' }).click(); await still(page); assert.deepEqual(await xs(page), spots('counter', 'window')); assert.equal((await panel(page)).e25a9c3, 'sim sim não'); await shot(page, '05-push'); await speed(page, '2');
    await turn(page, 'recebe o projeto inteiro'); assert.equal(await heading(page), 'Terminal do colega'); await still(page); assert.deepEqual(await xs(page), spots('home', 'desk')); assert.equal((await panel(page)).e25a9c3, 'sim sim sim'); await shot(page, '06-clone', true);
    await asks(page, amount); await page.waitForTimeout(300); await atEnd(page); await send(page).click(); await alert(page, 'Escolha quantos commits'); await pick(page, amount, '2'); assert.equal((await commands(page)).at(-1), '# commits novos antes do git push: 2'); await send(page).click(); await alert(page, 'palpite'); await pick(page, arrive, '1 pacote'); await fits(page); await shot(page, '07-quantos');
    const sent = page.waitForRequest(r => r.url().endsWith('/api/git/remote-push/simulations')); await send(page).click(); assert.deepEqual(JSON.parse((await sent).postData()), { commits: '2' }, 'O palpite não vai ao servidor');
    await turn(page, '2 commits à frente'); assert.equal((await panel(page)).a81c3e6, 'sim não não'); await page.waitForTimeout(300); await shot(page, '08-a-frente', true);
    await said(page, 'Seu palpite: 1 pacote. Apareceu: 2 pacotes.'); await still(page); assert.equal((await panel(page)).a81c3e6, 'sim sim não'); await shot(page, '09-enviados');

    // Parte 2: a novidade chega ao GitHub, mas não à sua pasta.
    await turn(page, 'escreveu o README.md'); assert.equal((await panel(page)).c47d9e2, 'não não sim'); await still(page); await shot(page, '10-colega');
    await turn(page, 'o commit dele chega ao GitHub'); assert.equal((await panel(page)).c47d9e2, 'não sim sim'); assert.deepEqual(await files(page), ['.gitignore', 'jogo.py']);
    await asks(page, command); await page.waitForTimeout(300); assert.equal(await runs(user), 0); assert.equal((await lesson(page)).quizUnlocked, false); await send(page).click(); await alert(page, 'Escolha o comando'); await pick(page, command, 'git fetch'); assert.equal((await commands(page)).at(-1), 'git fetch'); await pick(page, folder, 'sim'); await atEnd(page); await fits(page); await shot(page, '11-comando'); await send(page).click();
    await said(page, 'Seu palpite: sim. Apareceu: não.'); await still(page); assert.deepEqual(await xs(page), spots('shelf', 'home')); assert.equal((await panel(page)).c47d9e2, 'baixado, fora da pasta sim sim'); assert.deepEqual(await files(page), ['.gitignore', 'jogo.py']); await shot(page, '12-fetch', true);
    await turn(page, 'você está 1 commit atrás'); assert.match(await answer(page), /behind 'origin\/main' by 1 commit/); await turn(page, 'abriu o pacote'); await still(page); assert.deepEqual(await files(page), ['.gitignore', 'README.md', 'jogo.py']); await shot(page, '13-pull', true);
    await finished(page); assert.deepEqual([...new Set(Object.values(await panel(page)))], ['sim sim sim']); assert.equal(await runs(user), 1); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page); await shot(page, '14-fim');
    const calls = []; page.on('request', r => { if (r.url().includes('/api/git/')) calls.push(r.url()); }); await page.getByRole('button', { name: 'Etapa anterior' }).click(); await page.getByRole('button', { name: 'Próxima etapa' }).click(); assert.equal(calls.length, 0);
    // Os outros dois comandos: pull resolve de uma vez, e push é recusado até baixar.
    await page.getByRole('button', { name: 'Usar outro comando' }).click(); await pick(page, command, 'git push'); await pick(page, folder, 'não'); await send(page).click(); await said(page, 'Você acertou o palpite: não.'); await terminal(page).locator('pre.has-error', { hasText: '[rejected]' }).waitFor(); await still(page); assert.deepEqual(await xs(page), spots('counter', 'home')); await shot(page, '15-recusado'); await finished(page); assert.equal((await panel(page)).c47d9e2, 'sim sim sim');
    await page.getByRole('button', { name: 'Usar outro comando' }).click(); await pick(page, command, 'git pull'); await pick(page, folder, 'sim'); await send(page).click(); await said(page, 'Você acertou o palpite: sim.'); assert.match(await answer(page), /origin\/main\nUpdating/); await finished(page);

    // Sem commit novo, o push não leva nada.
    await page.getByRole('button', { name: 'Começar de novo' }).click(); await asks(page, amount); await pick(page, amount, '0'); await pick(page, arrive, 'nenhum'); await send(page).click(); await said(page, 'Você acertou o palpite: nenhum.'); assert.equal((await answer(page)).trim(), 'Everything up-to-date'); assert.equal(Object.keys(await panel(page)).length, 3); await still(page); await shot(page, '16-nada');

    for (const [name, text, picture] of [[/push sem endereço/, 'No configured push destination', '17-erro-endereco'], [/cadastrado duas vezes/, 'remote origin already exists', '18-erro-repetido'], [/os dois fizeram commits/, '[rejected]', '19-erro-dois']]) { await page.getByRole('button', { name }).click(); await terminal(page).locator('pre.has-error', { hasText: text }).waitFor({ timeout: 20000 }); await page.waitForTimeout(400); await shot(page, picture); await page.getByText('Pausado', { exact: true }).waitFor({ timeout: 30000 }); assert.equal(await terminal(page).locator('.is-current pre.has-error').count(), 0, 'O exemplo termina corrigido'); await still(page); await shot(page, `${picture}-fim`, true); await page.getByRole('button', { name: 'Voltar aos comandos certos' }).click(); }

    await page.getByRole('tab', { name: 'Teoria' }).click(); for (const name of ['Pense em um correio', 'As palavras desta aula', 'Qual é a diferença?', 'Cada comando desta aula', 'O que o git status diz sobre o GitHub', 'Envie seu primeiro projeto', 'Público ou privado?', 'O que nunca enviar', 'Como entrar na sua conta', 'A rotina de cada dia', 'Erros comuns', 'git push --force: por que evitar']) await page.getByRole('heading', { name, exact: true }).waitFor();
    assert.deepEqual(await page.locator('.git-command h3 > code').allTextContents(), ['git remote add', 'git remote -v', 'git remote set-url', 'git push -u origin main', 'git push', 'git clone', 'git fetch', 'git pull', 'git pull --no-rebase']); await fits(page); await shot(page, '20-teoria', true);
    const reply = async wrong => { for (const [i, q] of gitQuizzes.remote.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); await shot(page, '21-quiz', true); await reply(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await reply(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).click(); await page.getByText('próxima aula: Branches e conflitos').waitFor(); assert.equal(await page.locator('.nivel-trail .is-done').count(), 3); await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, emails[1], { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await settle(page, run(page)); await run(page).click();
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Sala fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    const sizes = async name => { for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); const small = await page.locator('.logic-page button:visible, .logic-page input:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.placeholder)); assert.deepEqual(small, []); await shot(page, `${name}-${width}`); } };
    await turn(page, 'recebe o projeto inteiro'); await page.waitForTimeout(500); await shot(page, 'celular-clone', true); await asks(page, amount); await page.waitForTimeout(900); await sizes('celular-quantos'); await pick(page, amount, '1'); await pick(page, arrive, '1 pacote'); await send(page).click(); await visible('responder'); await said(page, 'Você acertou o palpite: 1 pacote.'); await still(page); await shot(page, 'celular-enviado');
    await asks(page, command); await page.waitForTimeout(900); await sizes('celular-comando'); await pick(page, command, 'git fetch'); await pick(page, folder, 'não'); await send(page).click(); await visible('baixar'); await still(page); await shot(page, 'celular-fetch', true); await finished(page); await shot(page, 'celular-inteiro', true);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); await shot(page, `celular-${width}-${String(name).slice(1, -1)}`, true); } } await page.context().close();
  };
  // Quem prefere menos movimento vê cada pessoa já no lugar final.
  const reduced = async () => {
    const page = watch(await login(browser, url, emails[2], { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); const node = document.querySelector('.logic-walker'); new MutationObserver(() => node.dataset.x.split(' ').filter(Boolean).forEach(x => window.seen.add(Number(x)))).observe(node, { attributes: true }); });
    await run(page).click(); await asks(page, amount); await pick(page, amount, '2'); await pick(page, arrive, '2 pacotes'); await send(page).click(); await asks(page, command); await pick(page, command, 'git pull'); await pick(page, folder, 'sim'); await send(page).click(); await finished(page);
    const allowed = new Set(spots(...Object.keys(places))), seen = await page.evaluate(() => [...window.seen]); assert.ok(seen.length > 3); for (const x of seen) assert.ok(allowed.has(x), `Quadro intermediário em ${x}`); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: trava pela aula 2; endereço, push, clone, fetch e pull com as respostas do Git; três quantidades e três comandos; envio recusado; quiz só depois das duas partes; três exemplos de erro; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
