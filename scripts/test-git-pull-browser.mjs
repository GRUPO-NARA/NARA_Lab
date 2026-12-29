import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { gitQuizzes } from '../frontend/app/git-quiz-data.mjs';
import { logicTrail } from '../frontend/app/learning-catalog.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, settle, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 5 de GitHub em Chromium: trava pela aula 4, issue, pull request, revisão, merge, erros, quiz e mapa. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=git-pull. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/github/pull-request`, map = `${origin}/modulos/nivelamento`, { places } = logicScenes.review, errors = [];
  const emails = ['bia@example.com', 'celular@example.com', 'calma@example.com'], [user, mobile, calm] = [await createAccount(emails[0]), await createAccount(emails[1]), await createAccount(emails[2])];
  const version = async id => (await db.query('SELECT max(version) AS v FROM learning_courses WHERE module_id=$1', [id])).rows[0].v, versions = { logic: await version('logic'), github: await version('github') };
  const finish = (id, module, lesson) => db.query('INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,$2,$3,$4,now(),now(),6)', [id, module, versions[module], lesson]);
  const enroll = (id, module, state) => db.query('INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES ($1,$2,$3,$4,$5,now(),$6)', [randomUUID(), id, module, versions[module], state, state === 'COMPLETED' ? new Date() : null]);
  for (const id of [user, mobile, calm]) { await enroll(id, 'logic', 'COMPLETED'); await Promise.all(logicTrail.map(lesson => finish(id, 'logic', lesson.id))); await enroll(id, 'github', 'ACTIVE'); }
  for (const id of [user, mobile, calm]) for (const lesson of ['github-commit', 'github-history', 'github-remote']) await finish(id, 'github', lesson);
  for (const id of [mobile, calm]) await finish(id, 'github', 'github-branches');
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Pegar a tarefa' }), send = page => page.getByRole('button', { name: 'Executar', exact: true }), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const pick = (page, group, name) => page.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click(), writes = /O que você escreve na descrição/, closes = /a issue #1 vai fechar sozinha/, sends = /Por onde vai a correção/, appears = /a correção aparece no pull request #2/;
  const terminal = page => page.locator('.logic-source .git-terminal'), commands = page => terminal(page).locator('p > code').allTextContents(), answer = page => terminal(page).locator('pre').last().textContent();
  const badges = page => page.locator('.git-pull .git-badge').allTextContents(), talk = page => page.locator('.git-talk li').count(), added = page => page.locator('.git-pull .git-file li.is-dicas code, .git-pull .git-file li.is-new code').allTextContents(), room = page => page.locator('.logic-room').getAttribute('aria-label').then(text => text || page.locator('.logic-room [aria-label]').first().getAttribute('aria-label'));
  const xs = async page => (await page.locator('.logic-walker').getAttribute('data-x')).split(' ').filter(Boolean).map(Number), still = page => page.locator('.logic-walker[data-moving=false]').waitFor(), walking = page => page.locator('.logic-walker[data-moving=true]').waitFor();
  const finished = page => page.getByText('Tarefa concluída').waitFor({ timeout: 60000 }), alert = (page, text) => page.getByRole('alert').filter({ hasText: text }).waitFor(), said = (page, text) => page.locator('.logic-guess', { hasText: text }).waitFor({ timeout: 40000 }), turn = (page, text) => page.locator('.logic-caption', { hasText: text }).waitFor({ timeout: 40000 }), asks = (page, group) => page.getByRole('group', { name: group }).waitFor({ timeout: 40000 });
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/github-pull`)).json(), runs = async id => Number((await db.query('SELECT count(*) AS n FROM learning_runs WHERE user_id=$1', [id])).rows[0].n);
  const spots = (...names) => names.map(name => Number(places[name].x.toFixed(2)));
  const atEnd = async page => assert.ok(await terminal(page).evaluate(e => e.scrollHeight - e.scrollTop - e.clientHeight < 4), 'Terminal não acompanhou o último comando');

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    // Sem a aula 4, a página não abre.
    await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await finish(user, 'github', 'github-branches');
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByText('próxima aula: Pull request').waitFor(); assert.equal(await page.locator('.nivel-trail .is-soon').count(), 0); await page.waitForTimeout(500); await fits(page); await shot(page, '01-mapa', true);
    await page.getByRole('link', { name: 'Abrir aula 5' }).click(); await run(page).waitFor(); await page.getByText('GitHub · Aula 5 de 5').waitFor(); await fits(page); await shot(page, '02-inicio');

    // Parte 1: da issue ao pull request; o git push sozinho não abre a página.
    await speed(page, '2'); await run(page).click(); await turn(page, 'A tarefa está na issue #1'); assert.deepEqual(await badges(page), ['Open · aberta']); await shot(page, '03-issue', true);
    await turn(page, 'git push leva a branch'); await page.getByText('Nenhum pull request aberto ainda.').waitFor(); await shot(page, '04-push', true);
    await asks(page, writes); await page.waitForTimeout(300); await atEnd(page); await send(page).click(); await alert(page, 'Escolha a descrição'); await pick(page, writes, 'Ajuda na tarefa #1'); assert.equal((await commands(page)).at(-1), '# descrição do pull request: Ajuda na tarefa #1'); await send(page).click(); await alert(page, 'palpite'); await pick(page, closes, 'sim'); await fits(page); await shot(page, '05-descricao');
    const sent = page.waitForRequest(r => r.url().endsWith('/api/git/pull-open/simulations')); await speed(page, '1'); await send(page).click(); assert.deepEqual(JSON.parse((await sent).postData()), { description: 'mentions' }, 'O palpite não vai ao servidor');
    await turn(page, 'Pull request #2 aberto'); await walking(page); await page.waitForTimeout(250); await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await xs(page); await page.waitForTimeout(400); assert.deepEqual(await xs(page), stopped); assert.ok(!spots('desk', 'table').includes(stopped[0]), 'Pausa no meio do caminho'); await page.getByRole('button', { name: 'Reproduzir' }).click(); await still(page); assert.deepEqual(await xs(page), spots('table', 'home')); assert.deepEqual(await badges(page), ['Open · aberta', 'Open · aberto']); assert.equal((await added(page)).length, 3); await shot(page, '06-aberto', true); await speed(page, '2');

    // Parte 2: o colega testa, pede mudança e a correção segue pelo caminho pior, para depois voltar.
    await turn(page, 'O colega vai até a mesa'); await page.getByRole('heading', { name: 'Terminal do colega' }).waitFor(); assert.match(await answer(page), /Tentativas: 2/); await still(page); assert.deepEqual(await xs(page), spots('table', 'review')); await shot(page, '07-revisao', true);
    await turn(page, 'Request changes'); assert.deepEqual(await badges(page), ['Open · aberta', 'Changes requested · mudança pedida']); await page.locator('.git-file li.is-new', { hasText: 'tentativas = 1' }).waitFor(); await shot(page, '08-mudanca', true);
    await asks(page, sends); await page.waitForTimeout(300); assert.equal(await runs(user), 0); assert.equal((await lesson(page)).quizUnlocked, false); await send(page).click(); await alert(page, 'Escolha por onde'); await pick(page, sends, 'outro pull request'); await pick(page, appears, 'sim'); await atEnd(page); await fits(page); await shot(page, '09-correcao'); await send(page).click();
    await said(page, 'Seu palpite: sim. Apareceu: não.'); await page.getByText('Pull request #3', { exact: true }).waitFor(); await page.locator('.git-pull-notice').waitFor(); assert.equal(await talk(page), 1); await still(page); await shot(page, '10-outro', true);
    await turn(page, 'Melhor voltar atrás'); await page.getByText('Pull request #2', { exact: true }).waitFor(); assert.equal(await talk(page), 3); await turn(page, 'marca Approve'); assert.deepEqual(await badges(page), ['Open · aberta', 'Approved · aprovado']); await still(page); await shot(page, '11-aprovado', true);
    // Sem palavra que fecha, a issue continua aberta depois do merge.
    await said(page, 'Seu palpite: sim. Apareceu: não.'); await turn(page, 'A issue continua aberta'); await still(page); assert.deepEqual(await xs(page), spots('wall', 'home')); assert.deepEqual(await badges(page), ['Open · aberta', 'Merged · unido']); assert.match(await room(page), /Na main: jogo e contador/); await shot(page, '12-merge', true); await turn(page, 'Close issue'); assert.equal((await badges(page))[0], 'Closed · fechada');
    await turn(page, 'git pull traz'); assert.match(await answer(page), /Fast-forward/); await shot(page, '13-pull'); await finished(page); assert.match(await answer(page), /origin\/tentativas-2/); assert.equal(await runs(user), 1); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page); await shot(page, '14-fim', true);
    const calls = []; page.on('request', r => { if (r.url().includes('/api/git/')) calls.push(r.url()); }); await page.getByRole('button', { name: 'Etapa anterior' }).click(); await page.getByRole('button', { name: 'Próxima etapa' }).click(); assert.equal(calls.length, 0);
    await page.getByRole('button', { name: 'Corrigir de outro jeito' }).click(); await pick(page, sends, 'mesma branch'); await pick(page, appears, 'sim'); await send(page).click(); await said(page, 'Você acertou o palpite: sim.'); assert.equal(await talk(page), 3); assert.ok((await added(page)).some(line => line.includes('tentativas = 0'))); await still(page); await shot(page, '15-mesma', true); await finished(page);
    // Com Closes #1, a issue fecha no merge.
    await page.getByRole('button', { name: 'Começar de novo' }).click(); await asks(page, writes); await pick(page, writes, 'Closes #1'); await pick(page, closes, 'sim'); await send(page).click(); await asks(page, sends); await pick(page, sends, 'mesma branch'); await pick(page, appears, 'sim'); await send(page).click(); await turn(page, 'a issue fechou sozinha'); await said(page, 'Você acertou o palpite: sim.'); assert.deepEqual(await badges(page), ['Closed · fechada', 'Merged · unido']); await finished(page);

    for (const [name, text, picture, fails] of [[/commit direto na main/, 'src refspec', '16-erro-main', true], [/pull request com conflito/, 'CONFLICT', '17-erro-conflito', true], [/esquecer o git pull/, 'Acertou!', '18-erro-pull', false]]) { await page.getByRole('button', { name }).click(); await terminal(page).locator(fails ? 'pre.has-error' : 'pre', { hasText: text }).first().waitFor({ timeout: 20000 }); await page.waitForTimeout(400); await shot(page, picture, true); await page.getByText('Pausado', { exact: true }).waitFor({ timeout: 30000 }); assert.equal(await terminal(page).locator('.is-current pre.has-error').count(), 0, 'O exemplo termina corrigido'); await still(page); await shot(page, `${picture}-fim`); await page.getByRole('button', { name: 'Voltar à tarefa' }).click(); }

    await page.getByRole('tab', { name: 'Teoria' }).click(); for (const name of ['O que é um pull request?', 'O que é uma issue?', 'Por que não só mandar mensagem?', 'Para que serve uma issue', 'Como abrir uma issue', 'A mesma issue, escrita de dois jeitos', 'Como organizar', 'Etiquetas mais usadas', 'Como ligar a issue ao pull request', 'Conversar em uma issue', 'Fechar uma issue', 'Como abrir um pull request', 'Como revisar', 'Como receber uma revisão', 'Três formas de fazer o merge', 'Proteger a main', 'Ajudar um projeto de outra pessoa', 'Erros comuns', 'O ciclo completo', 'Issues e pull requests pelo terminal']) await page.getByRole('heading', { name, exact: true }).waitFor();
    assert.deepEqual(await page.locator('.git-command h3 > code').allTextContents(), ['git push -u origin', 'git push', 'git fetch', 'git pull', 'git branch -d', 'git fetch --prune', 'git branch -f']); await fits(page); await shot(page, '19-teoria', true);
    const reply = async wrong => { for (const [i, q] of gitQuizzes.pull.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); await shot(page, '20-quiz', true); await reply(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await reply(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    // Com as cinco aulas, falta a prática para seguir para a próxima parada.
    await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).click(); await page.getByText('falta a prática').waitFor(); await page.waitForTimeout(500); await shot(page, '21-mapa-fim', true); await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, emails[1], { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await settle(page, run(page)); await run(page).click();
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Sala fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    const sizes = async name => { for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); const small = await page.locator('.logic-page button:visible, .logic-page input:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.placeholder)); assert.deepEqual(small, []); await shot(page, `${name}-${width}`); } };
    await asks(page, writes); await page.waitForTimeout(900); await sizes('celular-descricao'); await pick(page, writes, 'Closes #1'); await pick(page, closes, 'sim'); await send(page).click(); await visible('abrir'); await turn(page, 'Request changes'); await still(page); await shot(page, 'celular-mudanca', true);
    await asks(page, sends); await page.waitForTimeout(900); await sizes('celular-correcao'); await pick(page, sends, 'mesma branch'); await pick(page, appears, 'não'); await send(page).click(); await visible('corrigir'); await finished(page);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); await shot(page, `celular-fim-${width}`, true); for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); if (name.source !== 'Simulação') await shot(page, `celular-${width}-${name.source}`, true); } } await page.context().close();
  };
  // Quem prefere menos movimento vê cada pessoa já no lugar final.
  const reduced = async () => {
    const page = watch(await login(browser, url, emails[2], { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); const node = document.querySelector('.logic-walker'); new MutationObserver(() => node.dataset.x.split(' ').filter(Boolean).forEach(x => window.seen.add(Number(x)))).observe(node, { attributes: true }); });
    await run(page).click(); await asks(page, writes); await pick(page, writes, 'Atualiza o jogo'); await pick(page, closes, 'não'); await send(page).click(); await asks(page, sends); await pick(page, sends, 'mesma branch'); await pick(page, appears, 'sim'); await send(page).click(); await turn(page, 'nem cita o #1'); await said(page, 'Você acertou o palpite: não.'); await finished(page);
    const allowed = new Set(spots(...Object.keys(places))), seen = await page.evaluate(() => [...window.seen]); assert.ok(seen.length > 3); for (const x of seen) assert.ok(allowed.has(x), `Quadro intermediário em ${x}`); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: trava pela aula 4; issue, pull request, revisão, correção pelos dois caminhos e merge; a issue só fecha com Closes; quiz só depois das duas partes; três exemplos de erro; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
