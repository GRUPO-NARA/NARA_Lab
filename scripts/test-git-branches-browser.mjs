import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { gitQuizzes } from '../frontend/app/git-quiz-data.mjs';
import { logicTrail } from '../frontend/app/learning-catalog.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, settle, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 4 de GitHub em Chromium: trava pela aula 3, branch, merge, conflito, erros, quiz e mapa. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=git-branches. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/github/branches-e-conflitos`, map = `${origin}/modulos/nivelamento`, { places } = logicScenes.benches, errors = [];
  const emails = ['bia@example.com', 'celular@example.com', 'calma@example.com'], [user, mobile, calm] = [await createAccount(emails[0]), await createAccount(emails[1]), await createAccount(emails[2])];
  const version = async id => (await db.query('SELECT max(version) AS v FROM learning_courses WHERE module_id=$1', [id])).rows[0].v, versions = { logic: await version('logic'), github: await version('github') };
  const finish = (id, module, lesson) => db.query('INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,$2,$3,$4,now(),now(),6)', [id, module, versions[module], lesson]);
  const enroll = (id, module, state) => db.query('INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES ($1,$2,$3,$4,$5,now(),$6)', [randomUUID(), id, module, versions[module], state, state === 'COMPLETED' ? new Date() : null]);
  for (const id of [user, mobile, calm]) { await enroll(id, 'logic', 'COMPLETED'); await Promise.all(logicTrail.map(lesson => finish(id, 'logic', lesson.id))); await enroll(id, 'github', 'ACTIVE'); }
  for (const id of [user, mobile, calm]) for (const lesson of ['github-commit', 'github-history']) await finish(id, 'github', lesson);
  for (const id of [mobile, calm]) await finish(id, 'github', 'github-remote');
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Abrir o terminal' }), send = page => page.getByRole('button', { name: 'Executar', exact: true }), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const pick = (page, group, name) => page.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click(), stays = /na main, a pergunta continua/, happened = /O que aconteceu na main/, joins = /vai criar um commit de união/, keeps = /Qual linha fica/, knows = /o Git já sabe que o conflito acabou/;
  const terminal = page => page.locator('.logic-source .git-terminal'), commands = page => terminal(page).locator('p > code').allTextContents(), answer = page => terminal(page).locator('pre').last().textContent();
  const file = page => page.locator('.git-lines .git-file code').allTextContents(), history = page => page.locator('.git-graph li p:first-child code').allTextContents(), tags = page => page.locator('.git-graph .git-branch').allTextContents();
  const xs = async page => (await page.locator('.logic-walker').getAttribute('data-x')).split(' ').filter(Boolean).map(Number), still = page => page.locator('.logic-walker[data-moving=false]').waitFor(), walking = page => page.locator('.logic-walker[data-moving=true]').waitFor();
  const finished = page => page.getByText('Comandos concluídos').waitFor({ timeout: 60000 }), alert = (page, text) => page.getByRole('alert').filter({ hasText: text }).waitFor(), said = (page, text) => page.locator('.logic-guess', { hasText: text }).waitFor({ timeout: 40000 }), turn = (page, text) => page.locator('.logic-caption', { hasText: text }).waitFor({ timeout: 40000 }), asks = (page, group) => page.getByRole('group', { name: group }).waitFor({ timeout: 40000 });
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/github-branches`)).json(), runs = async id => Number((await db.query('SELECT count(*) AS n FROM learning_runs WHERE user_id=$1', [id])).rows[0].n);
  const spots = (...names) => names.map(name => Number(places[name].x.toFixed(2)));
  const atEnd = async page => assert.ok(await terminal(page).evaluate(e => e.scrollHeight - e.scrollTop - e.clientHeight < 4), 'Terminal não acompanhou o último comando');
  const [asked, ranged] = ['Palpite: ', 'De 1 a 10: '].map(text => `palpite = int(input("${text}"))`);

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    // Sem a aula 3, a página não abre.
    await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await finish(user, 'github', 'github-remote');
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByText('próxima aula: Branches e conflitos').waitFor(); assert.equal(await page.locator('.nivel-trail .is-soon').count(), 0); await page.waitForTimeout(500); await fits(page); await shot(page, '01-mapa', true);
    await page.getByRole('link', { name: 'Abrir aula 4' }).click(); await run(page).waitFor(); await page.getByText('GitHub · Aula 4 de 5').waitFor(); await fits(page); await shot(page, '02-inicio');

    // Parte 1: a pessoa troca de bancada, e o arquivo troca junto.
    await speed(page, '2'); await run(page).click(); await turn(page, 'O jogo funciona'); assert.deepEqual(await tags(page), ['main · você']); await speed(page, '1');
    await turn(page, 'cria a branch dicas'); await walking(page); await page.waitForTimeout(250); await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await xs(page); await page.waitForTimeout(400); assert.deepEqual(await xs(page), stopped); assert.ok(!spots('main', 'dicas').includes(stopped[0]), 'Pausa no meio do caminho'); await page.getByRole('button', { name: 'Reproduzir' }).click(); await still(page); assert.deepEqual(await xs(page), spots('dicas', 'home')); assert.deepEqual(await tags(page), ['main', 'dicas · você']); await shot(page, '03-criar', true); await speed(page, '2');
    await turn(page, 'faz um commit'); assert.equal((await file(page))[1], ranged); assert.deepEqual(await history(page), ['8d3f6a1', 'c47d9e2']); await shot(page, '04-commit', true);
    // O primeiro palpite não chama o servidor.
    const calls = []; page.on('request', r => { if (r.url().includes('/api/git/')) calls.push(r.url()); });
    await asks(page, stays); await page.waitForTimeout(300); await send(page).click(); await alert(page, 'palpite'); await pick(page, stays, 'sim'); await fits(page); await shot(page, '05-palpite'); await send(page).click();
    await said(page, 'Seu palpite: sim. Apareceu: não.'); assert.equal(calls.length, 0); await still(page); assert.deepEqual(await xs(page), spots('main', 'home')); assert.equal((await file(page))[1], asked); await shot(page, '06-volta', true);
    await asks(page, happened); await page.waitForTimeout(300); await atEnd(page); await send(page).click(); await alert(page, 'Escolha o que aconteceu'); await pick(page, happened, 'mudou o README.md'); assert.equal((await commands(page)).at(-1), '# enquanto isso, na main: mudou o README.md'); await pick(page, joins, 'sim'); await fits(page); await shot(page, '07-escolha');
    const sent = page.waitForRequest(r => r.url().endsWith('/api/git/branches-merge/simulations')); await send(page).click(); assert.deepEqual(JSON.parse((await sent).postData()), { main: 'other' }, 'O palpite não vai ao servidor');
    await said(page, 'Você acertou o palpite: sim.'); await still(page); assert.deepEqual(await xs(page), spots('deliver', 'main')); assert.match(await answer(page), /Merge made by the 'ort' strategy/); assert.deepEqual(await history(page), ['b6a5d08', '8d3f6a1', '2c9e7b4', 'c47d9e2']); assert.equal((await file(page))[1], ranged); await shot(page, '08-uniao', true);

    // Parte 2: a mesma linha muda nas duas, e o merge para.
    await turn(page, 'Parte 2'); await still(page); await shot(page, '09-dicas'); await turn(page, 'a mesma linha muda de outro jeito'); await turn(page, 'Conflito.'); await still(page); assert.deepEqual((await file(page)).slice(3), ['<<<<<<< HEAD', '    print("Errou, tente outra vez")', '=======', '    print("Dica: menor que 10")', '>>>>>>> dicas']); await page.getByRole('img', { name: /disputam o mesmo encaixe/ }).waitFor(); await shot(page, '10-conflito', true);
    await turn(page, 'escreveu as duas versões'); assert.match(await answer(page), /both modified: {3}jogo\.py/); await page.waitForTimeout(300); await shot(page, '11-marcas');
    await asks(page, keeps); await page.waitForTimeout(300); assert.equal(await runs(user), 0); assert.equal((await lesson(page)).quizUnlocked, false); await send(page).click(); await alert(page, 'Escolha a linha'); await pick(page, keeps, 'as duas combinadas'); await pick(page, knows, 'sim'); await atEnd(page); await fits(page); await shot(page, '12-resolver'); await send(page).click();
    await said(page, 'Seu palpite: sim. Apareceu: não.'); assert.equal((await file(page)).at(-1), '    print("Errou. Dica: menor que 10")'); assert.equal((await file(page)).length, 4); await shot(page, '13-salvo', true); await turn(page, 'Falta só concluir'); assert.match(await answer(page), /All conflicts fixed/); await shot(page, '14-add');
    await finished(page); assert.match(await answer(page), /d05b8a6 \(HEAD -> main\)/); assert.deepEqual(await tags(page), ['main · você']); assert.equal((await history(page)).length, 7); assert.equal(await runs(user), 1); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page); await shot(page, '15-fim', true);
    calls.length = 0; await page.getByRole('button', { name: 'Etapa anterior' }).click(); await page.getByRole('button', { name: 'Próxima etapa' }).click(); assert.equal(calls.length, 0);
    // As outras linhas; ficar com a da main deixa o git status sem mudança na lista.
    await page.getByRole('button', { name: 'Escolher outra linha' }).click(); await pick(page, keeps, 'a da main'); await pick(page, knows, 'não'); await send(page).click(); await said(page, 'Você acertou o palpite: não.'); await turn(page, 'não lista nenhuma mudança'); assert.doesNotMatch(await answer(page), /Changes to be committed/); await finished(page);
    await page.getByRole('button', { name: 'Escolher outra linha' }).click(); await pick(page, keeps, 'a de dicas'); await pick(page, knows, 'não'); await send(page).click(); await finished(page); assert.equal((await file(page)).at(-1), '    print("Dica: menor que 10")');

    // Com a main parada, ela só avança.
    await page.getByRole('button', { name: 'Começar de novo' }).click(); await asks(page, stays); await pick(page, stays, 'não'); await send(page).click(); await asks(page, happened); await pick(page, happened, 'nada mudou'); await pick(page, joins, 'não'); await send(page).click(); await said(page, 'Você acertou o palpite: não.'); await turn(page, 'Fast-forward'); assert.match(await answer(page), /Fast-forward/); await still(page); assert.deepEqual(await tags(page), ['main · você', 'dicas']); await shot(page, '16-avancou', true);

    for (const [name, text, picture] of [[/trocar de branch sem guardar/, 'would be overwritten', '17-erro-troca'], [/conflito aberto/, 'unmerged files', '18-erro-commit'], [/marca esquecida/, 'SyntaxError', '19-erro-marca']]) { await page.getByRole('button', { name }).click(); await terminal(page).locator('pre.has-error', { hasText: text }).waitFor({ timeout: 20000 }); await page.waitForTimeout(400); await shot(page, picture, true); await page.getByText('Pausado', { exact: true }).waitFor({ timeout: 30000 }); assert.equal(await terminal(page).locator('.is-current pre.has-error').count(), 0, 'O exemplo termina corrigido'); await still(page); await shot(page, `${picture}-fim`); await page.getByRole('button', { name: 'Voltar aos comandos certos' }).click(); }

    await page.getByRole('tab', { name: 'Teoria' }).click(); for (const name of ['O que é uma branch?', 'Pense em duas bancadas', 'Quando criar uma branch', 'Cada comando desta aula', 'O que é um conflito?', 'Quando ele acontece', 'Como ler as marcas', 'Como resolver, passo a passo', 'No VS Code', 'Conflito no git pull', 'Como evitar conflitos', 'Bons nomes de branch', 'A branch no GitHub', 'Erros comuns', 'git stash e git rebase']) await page.getByRole('heading', { name, exact: true }).waitFor();
    assert.deepEqual(await page.locator('.git-command h3 > code').allTextContents(), ['git branch', 'git switch', 'git switch -c', 'git merge', 'git merge --no-edit', 'git merge --abort', 'git branch -d', 'git log --oneline --graph']); await fits(page); await shot(page, '20-teoria', true);
    const reply = async wrong => { for (const [i, q] of gitQuizzes.branches.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); await shot(page, '21-quiz', true); await reply(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await reply(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).click(); await page.getByText('próxima aula: Pull request').waitFor(); assert.equal(await page.locator('.nivel-trail .is-done').count(), 4); await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, emails[1], { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await settle(page, run(page)); await run(page).click();
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Sala fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    const sizes = async name => { for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); const small = await page.locator('.logic-page button:visible, .logic-page input:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.placeholder)); assert.deepEqual(small, []); await shot(page, `${name}-${width}`); } };
    await asks(page, stays); await page.waitForTimeout(900); await sizes('celular-palpite'); await pick(page, stays, 'não'); await send(page).click(); await visible('voltar'); await asks(page, happened); await page.waitForTimeout(900); await sizes('celular-escolha'); await pick(page, happened, 'mudou o README.md'); await pick(page, joins, 'sim'); await send(page).click(); await visible('juntar'); await turn(page, 'Conflito.'); await still(page); await shot(page, 'celular-conflito', true);
    await asks(page, keeps); await page.waitForTimeout(900); await sizes('celular-resolver'); await pick(page, keeps, 'as duas combinadas'); await pick(page, knows, 'não'); await send(page).click(); await visible('resolver'); await finished(page);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); assert.ok(await page.locator('.git-graph li').evaluateAll(rows => rows.every(row => row.scrollHeight <= row.clientHeight + 1)), 'Commit maior que a linha do desenho'); await shot(page, `celular-fim-${width}`, true); for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); if (name.source !== 'Simulação') await shot(page, `celular-${width}-${name.source}`, true); } } await page.context().close();
  };
  // Quem prefere menos movimento vê cada pessoa já no lugar final.
  const reduced = async () => {
    const page = watch(await login(browser, url, emails[2], { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); const node = document.querySelector('.logic-walker'); new MutationObserver(() => node.dataset.x.split(' ').filter(Boolean).forEach(x => window.seen.add(Number(x)))).observe(node, { attributes: true }); });
    await run(page).click(); await asks(page, stays); await pick(page, stays, 'não'); await send(page).click(); await asks(page, happened); await pick(page, happened, 'nada mudou'); await pick(page, joins, 'não'); await send(page).click(); await asks(page, keeps); await pick(page, keeps, 'a de dicas'); await pick(page, knows, 'não'); await send(page).click(); await finished(page);
    const allowed = new Set(spots(...Object.keys(places))), seen = await page.evaluate(() => [...window.seen]); assert.ok(seen.length > 3); for (const x of seen) assert.ok(allowed.has(x), `Quadro intermediário em ${x}`); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: trava pela aula 3; branch, commit, volta e merge com as respostas do Git; união e fast-forward; conflito com as três escolhas; quiz só depois das duas partes; três exemplos de erro; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
