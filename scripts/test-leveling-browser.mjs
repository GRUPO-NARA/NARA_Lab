import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { logicQuizzes } from '../frontend/app/logic-quiz-data.mjs';
import { chromium, createAccount, db, login, origin, shots, startServices, stopServices } from './browser-environment.mjs';

/** Mapa do Nivelamento, escolha do personagem e aula 3 em Chromium. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=leveling. */
let browser;
try {
  await startServices();
  const map = `${origin}/modulos/nivelamento`, enterMap = `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, third = `${origin}/modulos/logica/operadores`, errors = [];
  const [user, busy, mobile] = [await createAccount('bia@example.com'), await createAccount('backend@example.com'), await createAccount('celular@example.com')];
  const version = (await db.query("SELECT max(version) AS v FROM learning_courses WHERE module_id='logic'")).rows[0].v;
  const enroll = (id, module, v, state) => db.query('INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at) VALUES ($1,$2,$3,$4,$5,now())', [randomUUID(), id, module, v, state]);
  const finish = async (id, ...lessons) => { for (const lesson of lessons) await db.query("INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,'logic',$2,$3,now(),now(),6)", [id, version, lesson]); };
  await enroll(busy, 'backend', 1, 'ACTIVE'); await enroll(mobile, 'logic', version, 'ACTIVE'); await finish(mobile, 'logic-print-input', 'logic-variables');
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); } };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const saved = async id => (await db.query('SELECT character_id FROM learning_characters WHERE user_id=$1', [id])).rows[0]?.character_id;
  const picker = page => page.getByRole('dialog', { name: 'Quem vai percorrer o mapa com você?' }), rooms = page => page.locator('.nivel-trail li'), walker = page => page.locator('.nivel-walker');
  // Sala (1 a 8) cujo cartão contém o centro do personagem, medida na tela.
  const standing = page => page.evaluate(() => { const w = document.querySelector('.nivel-walker').getBoundingClientRect(), x = w.x + w.width / 2, y = w.y + w.height / 2; return [...document.querySelectorAll('.nivel-trail li')].findIndex(li => { const r = li.getBoundingClientRect(); return x > r.x && x < r.right && y > r.y && y < r.bottom; }) + 1; });
  const answer = async (page, wrong) => { for (const [i, q] of logicQuizzes.operators.entries()) await page.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await page.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await page.locator('.backend-quiz-result').waitFor(); };

  const visitor = async () => {
    const page = watch(await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()); await page.goto(`${origin}/modulos/logica`); await page.waitForURL(map);
    await page.getByRole('link', { name: 'Entre ou crie sua conta' }).waitFor(); assert.equal(await rooms(page).count(), 8); assert.equal(await page.locator('.nivel-trail a').count(), 0); assert.equal(await picker(page).count(), 0); assert.equal(await walker(page).count(), 0);
    await fits(page); await shot(page, '00-visitante', true); await page.setViewportSize({ width: 390, height: 844 }); await fits(page); await shot(page, 'celular-visitante'); await page.context().close();
  };
  const otherTrail = async () => {
    const page = watch(await login(browser, enterMap, 'backend@example.com', { width: 1280, height: 800 })); await picker(page).waitFor(); await page.keyboard.press('Escape');
    await page.getByText('Sua trilha ativa é').waitFor(); assert.equal(await page.locator('.nivel-trail a').count(), 0); await page.context().close();
  };
  const desktop = async () => {
    const page = watch(await login(browser, enterMap, 'bia@example.com', { width: 1440, height: 900 })); await picker(page).waitFor(); await fits(page);
    assert.equal(await picker(page).getByRole('radio').count(), 10); assert.equal(await picker(page).getByRole('radio', { checked: true }).count(), 1); await shot(page, '01-escolha');
    const chosen = () => page.locator('.nivel-chosen strong').textContent(), before = await chosen(); await picker(page).getByRole('button', { name: 'Sortear outro' }).click(); assert.notEqual(await chosen(), before);
    // Fechar não grava: a sugestão aparece no mapa e a pergunta volta na próxima visita.
    await page.keyboard.press('Escape'); await picker(page).waitFor({ state: 'hidden' }); assert.equal(await saved(user), undefined); await walker(page).waitFor(); await page.reload(); await picker(page).waitFor();
    await picker(page).getByLabel('Maria Eduarda').check({ force: true });
    await page.route('**/api/learning/character', route => route.request().method() === 'POST' ? route.abort() : route.continue()); await picker(page).getByRole('button', { name: 'Começar' }).click(); await picker(page).getByRole('alert').waitFor(); await page.unroute('**/api/learning/character');
    await picker(page).getByRole('button', { name: 'Começar' }).click(); await picker(page).waitFor({ state: 'hidden' }); assert.equal(await saved(user), 'maria-eduarda');
    await page.reload(); await page.getByText('Parada 1 de 4').waitFor(); await walker(page).locator('img[alt="Maria Eduarda está na aula 1"]').waitFor(); assert.equal(await picker(page).count(), 0); assert.equal(await standing(page), 1);
    assert.deepEqual(await page.locator('.nivel-trail a').allTextContents(), ['Abrir aula 1']); assert.equal((await db.query('SELECT 1 FROM learning_enrollments WHERE user_id=$1', [user])).rowCount, 0, 'Abrir o mapa não inicia trilha'); await fits(page); await shot(page, '02-mapa', true);
    await page.getByRole('button', { name: /2\. GitHub/ }).click(); await page.getByText('Você chega aqui depois de concluir').waitFor(); await page.getByRole('button', { name: /1\. Lógica/ }).click();
    await page.getByRole('button', { name: 'Lista' }).click(); assert.equal(await page.locator('.nivel-list li').count(), 11); assert.equal(await page.locator('.nivel-list a').count(), 1); await fits(page); await shot(page, '03-lista', true);
    // Duas aulas concluídas desde a última visita: o personagem caminha até a terceira.
    await enroll(user, 'logic', version, 'ACTIVE'); await finish(user, 'logic-print-input', 'logic-variables'); await page.goto(map); await page.locator('.nivel-walker.is-walking').waitFor(); await page.locator('.nivel-walker:not(.is-walking)').waitFor(); assert.equal(await standing(page), 3); await shot(page, '04-mapa-aula-3', true);

    await page.getByRole('link', { name: 'Abrir aula 3' }).click(); const run = page.getByRole('button', { name: 'Executar programa' }), field = page.getByLabel('Complete a linha: quanto a pessoa vai pagar?'), panel = () => page.locator('.logic-room text').allTextContents(); await run.waitFor(); await page.getByText('Aula 3 de 8').waitFor(); await shot(page, '05-cantina');
    const lesson = async () => (await page.request.get(`${origin}/api/learning/lessons/logic-operators`)).json(); await page.getByLabel('Velocidade').selectOption('2');
    await page.getByRole('button', { name: /Experimente um erro/ }).click(); await page.locator('.logic-screen .is-error', { hasText: 'ZeroDivisionError: division by zero' }).waitFor(); await shot(page, '06-cantina-erro'); await page.locator('.logic-screen p', { hasText: '9.0' }).waitFor(); await page.getByText('Pausado', { exact: true }).waitFor(); assert.equal((await lesson()).quizUnlocked, false);
    await page.getByRole('button', { name: 'Voltar ao programa certo' }).click(); await field.waitFor(); await page.waitForTimeout(1500); assert.equal(await page.getByText('6 / 11').count(), 1, 'O programa espera o pagamento'); await shot(page, '07-cantina-completar'); await fits(page);
    for (const [value, message] of [['', 'Digite um número'], ['vinte', 'só números'], ['20,5', 'número decimal'], ['17', 'não paga os 18 reais'], ['101', 'até 100']]) { await field.fill(value); await page.keyboard.press('Enter'); await page.getByRole('alert').filter({ hasText: message }).waitFor(); }
    await field.fill('50'); await page.keyboard.press('Enter'); await page.getByText('Programa concluído').waitFor(); assert.deepEqual(await page.locator('.logic-screen p').allTextContents(), ['Total: 18', 'Troco: 32', 'Cada um: 9.0']); assert.deepEqual(await panel(), ['cada um', 'R$ 9.0']); assert.equal(await page.locator('.logic-memory li').count(), 6); await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await shot(page, '08-cantina-concluida'); await fits(page);
    const calls = []; page.on('request', r => { if (r.url().includes('/api/logic/')) calls.push(r.url()); }); await page.getByRole('button', { name: 'Etapa anterior' }).click(); assert.deepEqual(await panel(), ['18 ÷ 2', '9.0']); assert.equal(calls.length, 0);
    await page.getByRole('tab', { name: 'Teoria' }).click(); await page.getByRole('heading', { name: 'Qual conta vem primeiro?' }).waitFor(); await fits(page); await shot(page, '09-cantina-teoria', true);
    await page.getByRole('tab', { name: /Quiz/ }).click(); await answer(page, 2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson()).completed, false); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await answer(page, 1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson()).completed, true); await shot(page, '10-cantina-quiz', true);
    const go = await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).boundingBox(); assert.ok(go.y > 0 && go.y + go.height <= 900, 'O caminho para o mapa aparece junto do resultado');
    await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).click(); await page.getByText('Você concluiu todas as aulas disponíveis. A próxima, Condicionais').waitFor(); assert.equal(await page.locator('.nivel-trail .is-done').count(), 3); assert.equal(await standing(page), 3);
    await page.getByRole('button', { name: 'Trocar personagem' }).click(); await picker(page).getByLabel('Luca Maia').check({ force: true }); await picker(page).getByRole('button', { name: 'Cancelar' }).click(); assert.equal(await saved(user), 'maria-eduarda');
    await page.getByRole('button', { name: 'Trocar personagem' }).click(); await picker(page).getByLabel('Luca Maia').check({ force: true }); await picker(page).getByRole('button', { name: 'Salvar' }).click(); await walker(page).locator('img[alt^="Luca Maia"]').waitFor(); assert.equal(await saved(user), 'luca-maia'); assert.equal(await page.locator('.nivel-trail .is-done').count(), 3); await shot(page, '11-mapa-em-dia', true);
    // O desenho tem margem transparente; a folga de 4 px considera só ela.
    for (const width of [800, 1100, 1280, 1440]) { await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(300); await fits(page); assert.equal(await standing(page), 3); const covered = await page.evaluate(() => { const w = document.querySelector('.nivel-walker').getBoundingClientRect(); return [...document.querySelectorAll('.has-character h3, .has-character p, .has-character a')].filter(e => { const r = document.createRange(); r.selectNodeContents(e); return (e.matches('a') ? [e.getBoundingClientRect()] : [...r.getClientRects()]).some(b => b.right > w.left + 4 && b.bottom > w.top && b.top < w.bottom); }).map(e => e.textContent); }); assert.deepEqual(covered, [], `Personagem sobre o texto em ${width}px`); if (width === 800) await shot(page, 'tablet-mapa', true); }
    await page.route('**/api/learning', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' })); await page.reload(); await page.getByText('Não foi possível consultar seu progresso').waitFor(); assert.equal(await page.locator('.nivel-trail a').count(), 0); await page.unroute('**/api/learning'); await page.getByRole('button', { name: 'Tentar novamente' }).click(); await page.getByText('você está em dia').waitFor(); await page.context().close();
  };
  const phone = async () => {
    const page = watch(await login(browser, enterMap, 'celular@example.com', { width: 390, height: 844 })); await picker(page).waitFor(); await fits(page); const start = picker(page).getByRole('button', { name: 'Começar' }), box = await start.boundingBox(); assert.ok(box.y + box.height <= 844 && box.height >= 44, 'Começar fora da tela'); await shot(page, 'celular-escolha');
    await picker(page).getByLabel('Pedro Mary').scrollIntoViewIfNeeded(); await shot(page, 'celular-escolha-fim'); await picker(page).getByLabel('Ana Elisa').check({ force: true }); await start.click(); await picker(page).waitFor({ state: 'hidden' }); assert.equal(await standing(page), 3); await shot(page, 'celular-mapa'); await shot(page, 'celular-mapa-inteiro', true);
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await page.waitForTimeout(300); await fits(page); assert.equal(await standing(page), 3); const small = await page.locator('.nivel button:visible, .nivel a:visible').evaluateAll(list => list.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent)); assert.deepEqual(small, [], `Alvos pequenos em ${width}px`);
      const hidden = await page.evaluate(() => { const w = document.querySelector('.nivel-walker').getBoundingClientRect(), a = document.querySelector('.has-character a').getBoundingClientRect(); return a.right > w.left + 6 && a.bottom > w.top; }); assert.equal(hidden, false, `Personagem sobre o botão em ${width}px`); if (width === 320) { await shot(page, 'celular-mapa-320', true); await page.getByRole('button', { name: 'Trocar personagem' }).click(); await fits(page); await shot(page, 'celular-escolha-320'); await page.keyboard.press('Escape'); } }
    await page.getByRole('link', { name: 'Abrir aula 3' }).click(); const run = page.getByRole('button', { name: 'Executar programa' }), field = page.getByLabel('Complete a linha: quanto a pessoa vai pagar?'); await run.waitFor(); await page.getByLabel('Velocidade').selectOption('2'); await run.click(); await page.waitForTimeout(900); const scene = await page.locator('.logic-room').boundingBox(); assert.ok(scene.y > 40 && scene.y + scene.height <= 844, 'Cantina fora da tela');
    await field.waitFor(); await page.waitForTimeout(900); const line = await field.boundingBox(); assert.ok(line.y > 60 && line.y + line.height <= 844 && line.height >= 44, 'Linha a completar fora da tela'); await shot(page, 'celular-cantina', true); await field.fill('100'); await page.getByRole('button', { name: 'Enviar' }).click(); await page.getByText('Programa concluído').waitFor(); await shot(page, 'celular-cantina-fim');
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); for (const name of [/Simulação/, /Teoria/, /Quiz/]) { await page.getByRole('tab', { name }).click(); await fits(page); } } await page.getByRole('tab', { name: /Teoria/ }).click(); await shot(page, 'celular-cantina-teoria', true);
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto(map); await walker(page).waitFor(); assert.equal(await page.locator('.nivel-here:visible img').evaluate(e => getComputedStyle(e).animationName), 'none'); await page.context().close();
  };
  await Promise.all([visitor(), otherTrail(), desktop(), phone()]);
  assert.deepEqual(errors, []);
  console.log('PASS: mapa para visitante, aluno e outra trilha; personagem sorteado, escolhido, trocado e guardado; caminhada; aula 3 completa; falha de rede; 320/390 px e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
