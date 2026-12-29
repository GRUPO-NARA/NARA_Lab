import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { gitQuizzes } from '../frontend/app/git-quiz-data.mjs';
import { logicTrail } from '../frontend/app/learning-catalog.mjs';
import { logicScenes } from '../frontend/app/logic-scenes.mjs';
import { chromium, createAccount, db, login, origin, settle, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aula 1 de GitHub em Chromium: pré-requisito, terminal, as três áreas, os dois commits, erros, quiz e mapa. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=git-commit. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/github/primeiro-commit`, map = `${origin}/modulos/nivelamento`, { places } = logicScenes.studio, errors = [];
  const emails = ['bia@example.com', 'celular@example.com', 'calma@example.com'], [user, mobile, calm] = [await createAccount(emails[0]), await createAccount(emails[1]), await createAccount(emails[2])];
  const version = (await db.query("SELECT max(version) AS v FROM learning_courses WHERE module_id='logic'")).rows[0].v;
  const finish = (id, lessons) => Promise.all(lessons.map(({ id: lesson }) => db.query("INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,'logic',$2,$3,now(),now(),6)", [id, version, lesson])));
  const enroll = (id, state) => db.query("INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES ($1,$2,'logic',$3,$4,now(),$5)", [randomUUID(), id, version, state, state === 'COMPLETED' ? new Date() : null]);
  await enroll(user, 'ACTIVE'); await finish(user, logicTrail.slice(0, 7)); for (const id of [mobile, calm]) { await enroll(id, 'COMPLETED'); await finish(id, logicTrail); }
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const run = page => page.getByRole('button', { name: 'Abrir o terminal' }), send = page => page.getByRole('button', { name: 'Executar', exact: true }), speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const pick = (page, group, name) => page.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click(), target = /O que você quer preparar/, count = /quantos arquivos/, photo = /o que acontece com a primeira foto/, message = page => page.getByLabel('Mensagem do commit');
  const terminal = page => page.locator('.logic-source .git-terminal'), commands = page => terminal(page).locator('p > code').allTextContents(), answer = page => terminal(page).locator('pre').last().textContent();
  const areas = async page => { const list = page.locator('.git-areas section'); return { staged: await list.nth(1).locator('code').allTextContents(), history: await list.nth(2).locator('strong').allTextContents(), status: await list.nth(0).locator('small').allTextContents() }; };
  const xs = async page => (await page.locator('.logic-walker').getAttribute('data-x')).split(' ').filter(Boolean).map(Number), still = page => page.locator('.logic-walker[data-moving=false]').waitFor(), walking = page => page.locator('.logic-walker[data-moving=true]').waitFor();
  const finished = page => page.getByText('Comandos concluídos').waitFor({ timeout: 90000 }), alert = (page, text) => page.getByRole('alert').filter({ hasText: text }).waitFor(), said = (page, text) => page.locator('.logic-guess', { hasText: text }).waitFor({ timeout: 60000 }), turn = (page, text) => page.locator('.logic-caption', { hasText: text }).waitFor({ timeout: 40000 });
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/github-commit`)).json(), runs = async id => Number((await db.query('SELECT count(*) AS n FROM learning_runs WHERE user_id=$1', [id])).rows[0].n);
  const spots = (...names) => names.map(name => Number(places[name].x.toFixed(2)));
  /** O que acabou de ser digitado ou respondido precisa estar visível dentro do terminal. */
  const atEnd = async page => assert.ok(await terminal(page).evaluate(e => e.scrollHeight - e.scrollTop - e.clientHeight < 4), 'Terminal não acompanhou o último comando');

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    // Com sete aulas de Lógica, GitHub continua fechado; a oitava abre a parada.
    await page.goto(url); await page.waitForURL('**/meu-aprendizado**'); await page.getByText('Conclua Lógica de Programação para abrir esta trilha.').waitFor(); await fits(page); await shot(page, '00-bloqueado', true);
    await finish(user, logicTrail.slice(7)); await db.query("UPDATE learning_enrollments SET state='COMPLETED',completed_at=now() WHERE user_id=$1", [user]);
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('heading', { name: '2. GitHub' }).waitFor(); assert.equal(await page.locator('.nivel-trail li').count(), 6); assert.equal(await page.locator('.nivel-trail .is-soon').count(), 0); await page.waitForTimeout(500); await fits(page); await shot(page, '01-mapa', true);
    await page.getByRole('link', { name: 'Abrir aula 1' }).click(); await run(page).waitFor(); await page.getByText('GitHub · Aula 1 de 5').waitFor(); await fits(page); await shot(page, '02-inicio');

    // Parte 1: o Git só responde depois do init, e o add leva o arquivo escolhido ao palco.
    await speed(page, '2'); await run(page).click(); await turn(page, 'Você tem uma pasta com três arquivos'); await page.locator('.logic-room text', { hasText: 'fechado' }).first().waitFor(); assert.deepEqual((await areas(page)).status, ['sem Git', 'sem Git', 'sem Git']);
    await turn(page, 'Agora ela é um repositório'); await page.locator('.logic-room text', { hasText: 'vazio' }).first().waitFor(); assert.match(await answer(page), /^Initialized empty Git repository/); await turn(page, 'Untracked'); assert.match(await answer(page), /No commits yet/); await shot(page, '03-status');
    await page.getByRole('group', { name: target }).waitFor({ timeout: 30000 }); await page.waitForTimeout(300); await atEnd(page); await send(page).click(); await alert(page, 'depois de git add'); await pick(page, target, 'jogo.py'); assert.equal((await commands(page)).at(-1), 'git add jogo.py'); await send(page).click(); await alert(page, 'palpite'); await pick(page, count, '3 arquivos'); await fits(page); await shot(page, '04-add');
    const sent = page.waitForRequest(r => r.url().endsWith('/api/git/commit-first/simulations')); await send(page).click(); assert.deepEqual(JSON.parse((await sent).postData()), { target: 'jogo.py' }, 'O palpite não vai ao servidor');
    await walking(page); await page.waitForTimeout(250); await page.getByRole('button', { name: 'Pausar' }).click(); const stopped = await xs(page); await page.waitForTimeout(400); assert.deepEqual(await xs(page), stopped); assert.ok(!spots('f1', 's1').includes(stopped[1]), 'Pausa no meio do caminho'); await shot(page, '05-andando'); await page.getByRole('button', { name: 'Reproduzir' }).click();
    await still(page); assert.deepEqual(await xs(page), spots('f0', 's1', 'f2')); assert.deepEqual((await areas(page)).staged, ['jogo.py']); await turn(page, 'Changes to be committed'); assert.match(await answer(page), /new file: {3}jogo\.py/); await atEnd(page); await shot(page, '06-palco');
    await turn(page, 'Clique!'); await page.locator('.git-flash').waitFor({ state: 'attached' }); await said(page, 'Seu palpite: 3 arquivos. Apareceu: 1 arquivo.'); await page.waitForTimeout(800); assert.deepEqual((await areas(page)).history, ['Primeira versão do jogo']); await shot(page, '07-commit');
    await turn(page, 'a foto ficou no histórico'); await walking(page); await still(page); assert.deepEqual(await xs(page), spots('f0', 'f1', 'f2')); assert.deepEqual((await areas(page)).status, ['não acompanhado', 'guardado', 'não acompanhado']);

    // Parte 2: a mudança passa pelo palco de novo, e a mensagem é do aluno.
    await turn(page, 'O Git percebeu a mudança'); assert.deepEqual((await areas(page)).status, ['não acompanhado', 'mudou', 'não acompanhado']); await shot(page, '08-mudou');
    await message(page).waitFor({ timeout: 30000 }); await page.waitForTimeout(400); assert.equal(await message(page).evaluate(e => e === document.activeElement), true); assert.equal(await runs(user), 0); assert.equal((await lesson(page)).quizUnlocked, false);
    for (const [text, problem] of [['', 'Escreva a mensagem'], ['oi', 'pelo menos 3 letras'], ['usa "aspas"', 'pontuação simples'], ['12345', 'Use palavras'], ['Limita os palpites', 'palpite']]) { await message(page).fill(text); await page.keyboard.press('Enter'); await alert(page, problem); }
    await pick(page, photo, 'é substituída'); assert.equal((await commands(page)).at(-1), 'git commit -m "Limita os palpites"'); await atEnd(page); await fits(page); await shot(page, '09-mensagem'); await send(page).click(); await turn(page, 'Outra foto'); assert.match(await answer(page), /\[main b4ce1d7\] Limita os palpites/); await page.waitForTimeout(800); await shot(page, '10-segundo');
    await finished(page); await said(page, 'Seu palpite: é substituída. Apareceu: continua guardada.'); assert.equal(await answer(page), 'b4ce1d7 (HEAD -> main) Limita os palpites\n7c1f0a2 Primeira versão do jogo\n'); assert.deepEqual((await areas(page)).history, ['Limita os palpites', 'Primeira versão do jogo']); assert.equal(await runs(user), 1); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await fits(page); await shot(page, '11-fim');
    const calls = []; page.on('request', r => { if (r.url().includes('/api/git/')) calls.push(r.url()); }); await page.getByRole('button', { name: 'Etapa anterior' }).click(); assert.deepEqual(await xs(page), spots('f0', 's1', 'f2')); assert.equal(await page.locator('.git-flash').count(), 0, 'Navegar não repete o clarão'); await page.getByRole('button', { name: 'Próxima etapa' }).click(); assert.equal(calls.length, 0);
    await page.getByRole('button', { name: 'Escrever outra mensagem' }).click(); await message(page).fill('Mostra a pontuação no fim'); await pick(page, photo, 'continua guardada'); await send(page).click(); await finished(page); await said(page, 'Você acertou o palpite: continua guardada.');

    // O ponto leva os três arquivos, com o aviso sobre a senha.
    await page.getByRole('button', { name: 'Começar de novo' }).click(); await page.getByRole('group', { name: target }).waitFor({ timeout: 30000 }); await pick(page, target, '. (tudo da pasta)'); await pick(page, count, '3 arquivos'); await send(page).click(); await turn(page, 'senha não deve entrar em commit'); await still(page); assert.deepEqual(await xs(page), spots('s0', 's1', 's2')); await shot(page, '12-ponto'); await said(page, 'Você acertou o palpite: 3 arquivos.');

    for (const [name, text, picture] of [[/commit sem git add/, 'nothing added to commit', '13-erro-add'], [/pasta sem git init/, 'fatal: not a git repository', '14-erro-init'], [/Git sem seu nome/, 'Please tell me who you are', '15-erro-nome']]) { await page.getByRole('button', { name }).click(); await terminal(page).locator('pre.has-error', { hasText: text }).waitFor({ timeout: 20000 }); await shot(page, picture); await page.getByText('Pausado', { exact: true }).waitFor({ timeout: 30000 }); assert.equal(await terminal(page).locator('.is-current pre.has-error').count(), 0, 'O exemplo termina corrigido'); await page.getByRole('button', { name: 'Voltar aos comandos certos' }).click(); }

    await page.getByRole('tab', { name: 'Teoria' }).click(); for (const name of ['O que é o Git?', 'O que é o GitHub?', 'Como o GitHub funciona', 'As três áreas do Git', 'Cada comando desta aula', 'Instale o Git', 'Crie sua conta no GitHub', 'Nunca faça commit de senhas', 'Erros comuns']) await page.getByRole('heading', { name, exact: true }).waitFor();
    assert.deepEqual(await page.locator('.git-command h3 > code').allTextContents(), ['ls', 'git init', 'git status', 'git add', 'git commit', 'git log', 'git config']); assert.deepEqual(await page.locator('.logic-theory .git-terminal pre').evaluateAll(list => [...new Set(list.map(e => getComputedStyle(e).backgroundColor))]), ['rgba(0, 0, 0, 0)'], 'Respostas do terminal sem o fundo dos cartões'); await fits(page); await shot(page, '16-teoria', true);
    const reply = async wrong => { for (const [i, q] of gitQuizzes.commit.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };
    await page.getByRole('tab', { name: /Quiz/ }).click(); await shot(page, '17-quiz', true); await reply(2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await reply(1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true);
    await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).click(); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByText('Parada 2 de 4 · próxima aula: Histórico e desfazer').waitFor(); assert.equal(await page.locator('.nivel-trail .is-done').count(), 1);
    // A quinta sala fica abaixo da quarta, na segunda fileira do caminho.
    for (const width of [800, 1100, 1440]) { await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(200); await fits(page); const [fourth, fifth] = [await page.locator('.nivel-trail li').nth(3).boundingBox(), await page.locator('.nivel-trail li').nth(4).boundingBox()]; assert.ok(Math.abs(fourth.x - fifth.x) < 2 && fifth.y > fourth.y, `Quinta sala fora do caminho em ${width}`); } await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, url, emails[1], { width: 390, height: 844 })); await run(page).waitFor(); await speed(page, '2'); await settle(page, run(page)); await run(page).click();
    const visible = async when => { await page.waitForTimeout(900); const box = await page.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Sala fora da tela ao ${when}: ${box.y}`); }; await visible('executar');
    const sizes = async name => { for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await fits(page); const small = await page.locator('.logic-page button:visible, .logic-page input:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.placeholder)); assert.deepEqual(small, []); await shot(page, `${name}-${width}`); } };
    const inView = selector => page.waitForFunction(css => { const box = document.querySelector(css)?.getBoundingClientRect(); return box && box.top > 60 && box.bottom <= innerHeight; }, `.logic-guess-field ${selector}`, { timeout: 8000 });
    await page.getByRole('group', { name: target }).waitFor({ timeout: 30000 }); await inView('button'); await sizes('celular-add'); await pick(page, target, 'README.md'); await pick(page, count, '1 arquivo'); await send(page).click(); await visible('responder'); await still(page); await shot(page, 'celular-palco'); await said(page, 'Você acertou o palpite: 1 arquivo.');
    await message(page).waitFor({ timeout: 40000 }); await inView('input'); await sizes('celular-mensagem'); await message(page).fill('Explica como jogar'); await pick(page, photo, 'continua guardada'); await send(page).click(); await visible('escrever a mensagem'); await finished(page); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await shot(page, 'celular-inteiro', true);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); for (const name of [/Teoria/, /Quiz/, /Simulação/]) { await page.getByRole('tab', { name }).click(); await fits(page); await shot(page, `celular-${width}-${String(name).slice(1, -1)}`, true); } }
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.getByRole('heading', { name: '2. GitHub' }).waitFor(); await page.waitForTimeout(400); await fits(page); await shot(page, 'celular-mapa', true); await page.context().close();
  };
  // Quem prefere menos movimento vê cada arquivo já no lugar final e não recebe o clarão.
  const reduced = async () => {
    const page = watch(await login(browser, url, emails[2], { width: 1280, height: 800 }, { reducedMotion: 'reduce' })); await run(page).waitFor(); await speed(page, '2');
    await page.evaluate(() => { window.seen = new Set(); const node = document.querySelector('.logic-walker'); new MutationObserver(() => node.dataset.x.split(' ').filter(Boolean).forEach(x => window.seen.add(Number(x)))).observe(node, { attributes: true }); });
    await run(page).click(); await page.getByRole('group', { name: target }).waitFor({ timeout: 30000 }); await pick(page, target, 'jogo.py'); await pick(page, count, '1 arquivo'); await send(page).click(); await turn(page, 'Clique!'); const flash = page.locator('.git-flash'); await flash.waitFor({ state: 'attached' }); assert.deepEqual(await flash.evaluate(e => [getComputedStyle(e).animationName, getComputedStyle(e).opacity]), ['none', '0']);
    await message(page).waitFor({ timeout: 60000 }); await message(page).fill('Limita os palpites'); await pick(page, photo, 'é apagada'); await send(page).click(); await finished(page);
    const allowed = new Set(spots(...Object.keys(places))), seen = await page.evaluate(() => [...window.seen]); assert.ok(seen.length > 3); for (const x of seen) assert.ok(allowed.has(x), `Quadro intermediário em ${x}`); await page.context().close();
  };
  await Promise.all([desktop(), phone(), reduced()]);
  assert.deepEqual(errors, []);
  console.log('PASS: GitHub abre só depois das oito aulas de Lógica; terminal com as respostas do Git; arquivo escolhido vai ao palco e volta; dois commits no histórico; mensagem validada; quiz só depois das duas partes; três exemplos de erro; mapa com cinco salas; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
