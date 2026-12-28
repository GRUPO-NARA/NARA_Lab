import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { gitQuizzes } from '../frontend/app/git-quiz-data.mjs';
import { logicTrail } from '../frontend/app/learning-catalog.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, settle, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 2 de GitHub em Chromium: trava pela aula 1, comparação, .gitignore, git revert, erros, quiz e mapa. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=git-history. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/github/historico-e-desfazer`, map = `${origin}/modulos/nivelamento`, { places } = logicScenes.archive, errors = [];
  const emails = ['bia@example.com', 'celular@example.com', 'calma@example.com'], [user, mobile, calm] = [await createAccount(emails[0]), await createAccount(emails[1]), await createAccount(emails[2])];
  const version = async id => (await db.query('SELECT max(version) AS v FROM learning_courses WHERE module_id=$1', [id])).rows[0].v, versions = { logic: await version('logic'), github: await version('github') };
  const finish = (id, module, lesson) => db.query('INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,$2,$3,$4,now(),now(),6)', [id, module, versions[module], lesson]);
  const enroll = (id, module, state) => db.query('INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES ($1,$2,$3,$4,$5,now(),$6)', [randomUUID(), id, module, versions[module], state, state === 'COMPLETED' ? new Date() : null]);
  for (const id of [user, mobile, calm]) { await enroll(id, 'logic', 'COMPLETED'); await Promise.all(logicTrail.map(lesson => finish(id, 'logic', lesson.id))); await enroll(id, 'github', 'ACTIVE'); }
  for (const id of [mobile, calm]) await finish(id, 'github', 'github-commit');
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Abrir o terminal' }), send = page => page.getByRole('button', { name: 'Executar', exact: true }), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const pick = (page, group, name) => page.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click(), pattern = /Que linha você quer/, count = /quantos arquivos novos/, commit = /Qual commit você quer desfazer/, photos = /quantas fotos ficam/, limit = 'b4ce1d7 · Limita os palpites', ignore = 'e25a9c3 · Ignora as senhas';
  const terminal = page => page.locator('.logic-source .git-terminal'), commands = page => terminal(page).locator('p > code').allTextContents(), answer = page => terminal(page).locator('pre').last().textContent();
  const panel = async page => { const list = page.locator('.git-areas section'); return { status: await list.nth(0).locator('small').allTextContents(), ignore: await list.nth(1).locator('code').allTextContents(), history: await list.nth(2).locator('strong').allTextContents() }; };
  const xs = async page => (await page.locator('.logic-walker').getAttribute('data-x')).split(' ').filter(Boolean).map(Number), still = page => page.locator('.logic-walker[data-moving=false]').waitFor(), walking = page => page.locator('.logic-walker[data-moving=true]').waitFor();
  const finished = page => page.getByText('Comandos concluídos').waitFor({ timeout: 60000 }), alert = (page, text) => page.getByRole('alert').filter({ hasText: text }).waitFor(), said = (page, text) => page.locator('.logic-guess', { hasText: text }).waitFor({ timeout: 40000 }), turn = (page, text) => page.locator('.logic-caption', { hasText: text }).waitFor({ timeout: 40000 }), asks = (page, group) => page.getByRole('group', { name: group }).waitFor({ timeout: 40000 });
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/github-history`)).json(), runs = async id => Number((await db.query('SELECT count(*) AS n FROM learning_runs WHERE user_id=$1', [id])).rows[0].n);
  const spots = (...names) => names.map(name => Number(places[name].x.toFixed(2)));
  const atEnd = async page => assert.ok(await terminal(page).evaluate(e => e.scrollHeight - e.scrollTop - e.clientHeight < 4), 'Terminal não acompanhou o último comando');

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    // Sem a aula 1, a página não abre.
    await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await finish(user, 'github', 'github-commit');
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByText('próxima aula: Histórico e desfazer').waitFor(); assert.equal(await page.locator('.nivel-trail .is-soon').count(), 3); await page.waitForTimeout(500); await fits(page); await shot(page, '01-mapa', true);
    await page.getByRole('link', { name: 'Abrir aula 2' }).click(); await run(page).waitFor(); await page.getByText('GitHub · Aula 2 de 5').waitFor(); await fits(page); await shot(page, '02-inicio');

    // Parte 1: a mudança vai à mesa, aparece lado a lado e é descartada.
    await speed(page, '2'); await run(page).click(); await turn(page, 'já tem dois commits'); await speed(page, '1'); assert.deepEqual((await panel(page)).history, ['Limita os palpites', 'Primeira versão do jogo']); assert.equal(await page.locator('.git-photo').count(), 2);
    await turn(page, 'Sem querer'); await walking(page); await page.waitForTimeout(150); await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await xs(page); await page.waitForTimeout(400); assert.deepEqual(await xs(page), stopped); assert.ok(!spots('f0', 'd0').includes(stopped[0]), 'Pausa no meio do caminho'); await page.getByRole('button', { name: 'Reproduzir' }).click(); await still(page); assert.deepEqual(await xs(page), spots('d0', 'f1', 'f2')); await speed(page, '2');
    await turn(page, 'git diff compara'); assert.match(await answer(page), /-numero = 7\n\+numero = 70/); assert.deepEqual(await page.locator('.git-sheet').allTextContents(), ['- numero = 7', '+ numero = 70']); const sides = page.locator('.git-compare section'); assert.equal(await sides.nth(0).locator('.is-old').textContent(), '-numero = 7'); assert.equal(await sides.nth(1).locator('.is-new').textContent(), '+numero = 70'); const [before, after] = [await sides.nth(0).boundingBox(), await sides.nth(1).boundingBox()]; assert.equal(before.y, after.y, 'Antes e Depois lado a lado'); assert.ok(before.x + before.width <= after.x); await page.waitForTimeout(500); await shot(page, '03-diff', true);
    await turn(page, 'traz de volta a versão guardada'); await walking(page); await still(page); assert.deepEqual(await xs(page), spots('f0', 'f1', 'f2')); assert.equal(await page.locator('.git-compare').count(), 0); await shot(page, '04-restore');
    await asks(page, pattern); await page.waitForTimeout(300); await atEnd(page); await send(page).click(); await alert(page, 'Escolha a linha'); await pick(page, pattern, 'senhas.txt'); assert.equal((await commands(page)).at(-1), 'echo "senhas.txt" > .gitignore'); await send(page).click(); await alert(page, 'palpite'); await pick(page, count, '2 arquivos'); await fits(page); await shot(page, '05-gitignore');
    const sent = page.waitForRequest(r => r.url().endsWith('/api/git/history-ignore/simulations')); await send(page).click(); assert.deepEqual(JSON.parse((await sent).postData()), { pattern: 'senhas.txt' }, 'O palpite não vai ao servidor');
    await said(page, 'Seu palpite: 2 arquivos. Apareceu: 1 arquivo.'); await still(page); assert.deepEqual(await xs(page), spots('f0', 'f1', 'g2')); assert.deepEqual(await panel(page), { status: ['guardado', 'não acompanhado', 'ignorado'], ignore: ['senhas.txt'], history: ['Limita os palpites', 'Primeira versão do jogo'] }); assert.doesNotMatch(await answer(page), /senhas\.txt/); await shot(page, '06-ignorado');
    await turn(page, 'entra em um commit como qualquer arquivo'); await page.locator('.git-flash').waitFor({ state: 'attached' }); assert.equal(await page.locator('.git-photo').count(), 3);

    // Parte 2: desfazer acrescenta uma foto.
    await asks(page, commit); await page.waitForTimeout(300); assert.equal(await runs(user), 0); assert.equal((await lesson(page)).quizUnlocked, false); await send(page).click(); await alert(page, 'Escolha o commit'); await pick(page, commit, limit); assert.equal((await commands(page)).at(-1), 'git revert --no-edit b4ce1d7'); await pick(page, photos, '2 fotos'); await atEnd(page); await fits(page); await shot(page, '07-revert'); await send(page).click();
    await turn(page, 'sem a linha do limite'); assert.deepEqual(await page.locator('.git-sheet').allTextContents(), ['- limite = 10']); await page.locator('.git-compare .is-gone', { hasText: 'sem esta linha' }).waitFor(); await page.locator('.logic-room text', { hasText: 'desfaz b4ce1d7' }).waitFor(); await page.waitForTimeout(800); await shot(page, '08-desfeito', true);
    await finished(page); await said(page, 'Seu palpite: 2 fotos. Apareceu: 4 fotos.'); assert.equal(await page.locator('.git-photo').count(), 4); assert.equal((await panel(page)).history[0], 'Revert "Limita os palpites"'); assert.equal(await runs(user), 1); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page); await shot(page, '09-fim');
    const calls = []; page.on('request', r => { if (r.url().includes('/api/git/')) calls.push(r.url()); }); await page.getByRole('button', { name: 'Etapa anterior' }).click(); await page.getByRole('button', { name: 'Próxima etapa' }).click(); assert.equal(calls.length, 0); assert.equal(await page.locator('.git-flash').count(), 0, 'Navegar não repete o clarão');
    // Desfazer o .gitignore traz a senha de volta.
    await page.getByRole('button', { name: 'Desfazer outro commit' }).click(); await pick(page, commit, ignore); await pick(page, photos, '4 fotos'); await send(page).click(); await turn(page, 'a senha voltou para a lista'); await still(page); assert.deepEqual(await xs(page), spots('f0', 'f1', 'f2')); assert.deepEqual((await panel(page)).ignore, []); await shot(page, '10-senha-volta'); await finished(page); await said(page, 'Você acertou o palpite: 4 fotos.');

    // Os outros dois padrões: *.txt esconde dois; *.py, nenhum, e a aula corrige a linha.
    for (const [line, guess, picture] of [['*.txt', '2 arquivos', '11-todos-txt'], ['*.py', 'nenhum', '12-py']]) {
      await page.getByRole('button', { name: 'Começar de novo' }).click(); await asks(page, pattern); await pick(page, pattern, line); await pick(page, count, guess); await send(page).click(); await said(page, `Você acertou o palpite: ${guess}.`); await still(page); assert.deepEqual(await xs(page), line === '*.txt' ? spots('f0', 'g1', 'g2') : spots('f0', 'f1', 'f2')); await shot(page, picture);
    }
    await turn(page, 'A senha ainda estava à vista'); await still(page); assert.deepEqual((await panel(page)).status, ['guardado', 'não acompanhado', 'ignorado']);

    for (const [name, text, picture] of [[/nome do arquivo errado/, "pathspec 'jogos.py' did not match", '13-erro-nome'], [/revert com mudança/, 'would be overwritten by merge', '14-erro-revert']]) { await page.getByRole('button', { name }).click(); await terminal(page).locator('pre.has-error', { hasText: text }).waitFor({ timeout: 20000 }); await page.waitForTimeout(400); await shot(page, picture); await page.getByText('Pausado', { exact: true }).waitFor({ timeout: 30000 }); assert.equal(await terminal(page).locator('.is-current pre.has-error').count(), 0, 'O exemplo termina corrigido'); await page.getByRole('button', { name: 'Voltar aos comandos certos' }).click(); }
    await page.getByRole('button', { name: /tarde demais/ }).click(); await turn(page, 'só vale para arquivos que ele não acompanha'); assert.match(await answer(page), /modified: {3}senhas\.txt/); await page.waitForTimeout(400); await shot(page, '15-erro-tarde'); await turn(page, 'troque a senha'); await page.getByText('Pausado', { exact: true }).waitFor({ timeout: 30000 }); await shot(page, '16-erro-tarde-fim');

    await page.getByRole('tab', { name: 'Teoria' }).click(); for (const name of ['Qual comando usar?', 'Cada comando desta aula', 'Como ler o git diff', 'O arquivo .gitignore', 'Um modelo para Python', 'O .gitignore não esconde o que já entrou', 'Erros comuns', 'git reset e git commit --amend']) await page.getByRole('heading', { name, exact: true }).waitFor();
    assert.deepEqual(await page.locator('.git-command h3 > code').allTextContents(), ['git log', 'git diff', 'git show', 'git restore', 'git restore --staged', 'git revert', 'git rm --cached', 'echo']); assert.deepEqual(await page.locator('.logic-theory .git-terminal pre').evaluateAll(list => [...new Set(list.map(e => getComputedStyle(e).backgroundColor))]), ['rgba(0, 0, 0, 0)']); await fits(page); await shot(page, '17-teoria', true);
    const reply = async wrong => { for (const [i, q] of gitQuizzes.history.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); await shot(page, '18-quiz', true); await reply(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await reply(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).click(); await page.getByText('Você concluiu todas as aulas disponíveis. As próximas de GitHub chegam em breve.').waitFor(); assert.equal(await page.locator('.nivel-trail .is-done').count(), 2); await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, emails[1], { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await settle(page, run(page)); await run(page).click();
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Sala fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    const sizes = async name => { for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); const small = await page.locator('.logic-page button:visible, .logic-page input:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.placeholder)); assert.deepEqual(small, []); await shot(page, `${name}-${width}`); } };
    await turn(page, 'git diff compara'); await page.waitForTimeout(500); await shot(page, 'celular-diff', true); await asks(page, pattern); await page.waitForTimeout(900); await sizes('celular-gitignore'); await pick(page, pattern, '*.txt'); await pick(page, count, '2 arquivos'); await send(page).click(); await visible('responder'); await still(page); await shot(page, 'celular-ignorado'); await said(page, 'Você acertou o palpite: 2 arquivos.');
    await asks(page, commit); await page.waitForTimeout(900); await sizes('celular-revert'); await pick(page, commit, limit); await pick(page, photos, '4 fotos'); await send(page).click(); await visible('desfazer'); await finished(page); await shot(page, 'celular-inteiro', true);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); await shot(page, `celular-${width}-${String(name).slice(1, -1)}`, true); } } await page.context().close();
  };
  // Quem prefere menos movimento vê cada arquivo já no lugar final.
  const reduced = async () => {
    const page = watch(await login(browser, url, emails[2], { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); const node = document.querySelector('.logic-walker'); new MutationObserver(() => node.dataset.x.split(' ').filter(Boolean).forEach(x => window.seen.add(Number(x)))).observe(node, { attributes: true }); });
    await run(page).click(); await asks(page, pattern); await pick(page, pattern, 'senhas.txt'); await pick(page, count, '1 arquivo'); await send(page).click(); await asks(page, commit); await pick(page, commit, ignore); await pick(page, photos, '3 fotos'); await send(page).click(); await finished(page);
    const allowed = new Set(spots(...Object.keys(places))), seen = await page.evaluate(() => [...window.seen]); assert.ok(seen.length > 3); for (const x of seen) assert.ok(allowed.has(x), `Quadro intermediário em ${x}`); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: trava pela aula 1; comparação lado a lado; restore, .gitignore e revert com as respostas do Git; três padrões; senha que volta; quiz só depois das duas partes; três exemplos de erro; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
