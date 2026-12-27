import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { logicQuizzes } from '../frontend/app/logic-quiz-data.mjs';
import { chromium, createAccount, db, login, origin, shots, startServices, stopServices } from './browser-environment.mjs';

/** Aulas 1 e 2 de Lógica em Chromium; o mapa e a aula 3 ficam em test-leveling-browser.mjs. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=logic. */
let browser;
try {
  await startServices();
  const url = `${origin}/modulos/logica/print-e-input`, questions = logicQuizzes['print-input'], errors = [];
  const user = await createAccount('bia@example.com'); await createAccount('celular@example.com'); const busy = await createAccount('backend@example.com');
  await db.query("INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at) VALUES ($1,$2,'backend',1,'ACTIVE',now())", [randomUUID(), busy]);
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const enter = async (email, viewport) => { const page = await login(browser, url, email, viewport); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) { await page.waitForTimeout(600); await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); } };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const lesson = async page => (await page.request.get(`${origin}/api/learning/lessons/logic-print-input`)).json();
  const tab = (page, name) => page.getByRole('tab', { name });
  const run = page => page.getByRole('button', { name: 'Executar programa' });
  const speed = (page, value) => page.getByLabel('Velocidade').selectOption(value);
  const field = page => page.getByLabel('Sua resposta: qual é o seu nome?');

  // Quem está cursando Backend precisa confirmar a troca de trilha.
  const other = await login(browser, url, 'backend@example.com', { width: 1280, height: 800 }); await other.waitForURL('**/meu-aprendizado?lesson=logic-print-input'); await other.context().close();

  const [page, phone] = await Promise.all([enter('bia@example.com', { width: 1440, height: 900 }), enter('celular@example.com', { width: 390, height: 844 })]);
  const second = `${origin}/modulos/logica/variaveis-e-tipos`;
  await page.goto(second); await page.waitForURL('**/meu-aprendizado**'); await page.goto(url);
  await run(page).waitFor(); await shot(page, '01-inicio'); await fits(page);
  await tab(page, /Quiz/).click(); await page.getByText('Primeiro, veja a simulação até o fim').waitFor(); await page.getByRole('button', { name: 'Ir para a simulação' }).click();

  // O exemplo de erro mostra a mensagem real e não libera o quiz.
  await speed(page, '2'); await page.getByRole('button', { name: /Experimente um erro/ }).click();
  await page.locator('.logic-screen .is-error', { hasText: "NameError: name 'Olá' is not defined" }).waitFor(); await shot(page, '02-erro');
  await page.locator('.logic-code li', { hasText: 'print("Olá")' }).first().waitFor(); await page.getByText('Pausado', { exact: true }).waitFor(); await page.waitForTimeout(300);
  assert.equal((await lesson(page)).quizUnlocked, false); assert.equal((await db.query('SELECT 1 FROM learning_runs')).rowCount, 0);

  // O input para o programa até a resposta.
  await page.getByRole('button', { name: 'Voltar ao programa certo' }).click(); await field(page).waitFor();
  await page.getByText('Esperando você').waitFor(); await page.waitForTimeout(2500);
  assert.equal(await page.getByText('2 / 4').count(), 1, 'O programa não pode continuar sozinho'); assert.equal(await field(page).evaluate(e => e === document.activeElement), true);
  await shot(page, '03-esperando'); await page.keyboard.press('Enter'); await page.getByText('Digite seu nome para o programa continuar.').waitFor();
  await field(page).fill('Bia'); await page.keyboard.press('Enter');
  await page.getByText('Programa concluído').waitFor(); assert.equal(await page.locator('.logic-room text').textContent(), 'Olá, Bia!');
  assert.deepEqual(await page.locator('.logic-screen p').allTextContents(), ['Bem-vindo ao NARA!', 'Qual é o seu nome? Bia', 'Olá, Bia!']); assert.equal(await page.locator('.logic-memory code').textContent(), 'nome = "Bia"');
  await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await shot(page, '04-concluido'); await fits(page);
  assert.equal((await db.query("SELECT 1 FROM learning_runs WHERE learning_runs::text LIKE '%Bia%'")).rowCount, 0, 'O nome digitado não é gravado');

  // Voltar uma etapa não refaz a chamada.
  const calls = []; page.on('request', r => { if (r.url().includes('/api/logic/')) calls.push(r.url()); });
  await page.getByRole('button', { name: 'Etapa anterior' }).click(); await page.getByText('3 / 4').waitFor(); assert.equal(calls.length, 0);

  await tab(page, 'Teoria').click(); await page.getByRole('heading', { name: 'Uma história curta' }).waitFor(); await fits(page); await shot(page, '05-teoria', true);
  await page.keyboard.press('ArrowRight'); assert.equal(await tab(page, /Quiz/).getAttribute('aria-selected'), 'true');
  const answer = async (device, wrong, list = questions) => { for (const [i, q] of list.entries()) await device.locator('.backend-quiz-question').nth(i).locator('input').nth(i < wrong ? (q.answer + 1) % 4 : q.answer).check(); await device.getByRole('button', { name: 'Corrigir minhas respostas' }).click(); await device.locator('.backend-quiz-result').waitFor(); };
  await shot(page, '06-quiz', true); await answer(page, 2); await page.getByText('4 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, false); await shot(page, '07-quiz-revisao');
  await page.getByRole('button', { name: 'Tentar novamente' }).click(); await answer(page, 1); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lesson(page)).completed, true); await shot(page, '08-quiz-aprovado');
  assert.equal((await db.query("SELECT state FROM learning_enrollments WHERE user_id=$1 AND module_id='logic'", [user])).rows[0].state, 'ACTIVE');
  await page.goto(`${origin}/meu-aprendizado`); await page.getByText('1 de 3 simulações concluídas · 33%').waitFor(); await shot(page, '09-aprendizado');

  // Celular: a pergunta e o campo cabem juntos; nome longo não estoura o painel nem a página.
  await run(phone).waitFor(); await phone.locator('.logic-tabs').evaluate(e => scrollTo(0, e.offsetTop)); await run(phone).click(); await field(phone).waitFor(); await phone.waitForTimeout(1700);
  const box = await field(phone).boundingBox(); assert.ok(box.y + box.height <= 844, `Campo fora da primeira tela: ${box.y + box.height}`);
  assert.equal(await field(phone).evaluate(e => e === document.activeElement), false, 'O teclado não deve abrir sozinho'); await shot(phone, 'celular-esperando'); await shot(phone, 'celular-inteiro', true);
  await field(phone).fill('Maximiliana Wanderley MMMMMMMM'); await phone.getByRole('button', { name: 'Enviar' }).click(); await phone.getByText('Programa concluído').waitFor(); await shot(phone, 'celular-concluido');
  const [text, panel] = await phone.evaluate(() => { const t = document.querySelector('.logic-room text').getBBox(); return [t.width, 440]; }); assert.ok(text < panel, `Texto maior que o painel: ${text}`);
  await phone.getByRole('button', { name: 'Ir para o quiz' }).waitFor();
  for (const width of [320, 390]) { await phone.setViewportSize({ width, height: 844 }); for (const name of [/Simulação/, /Teoria/, /Quiz/]) { await tab(phone, name).click(); await fits(phone); await phone.evaluate(() => scrollTo(0, 500)); const b = await tab(phone, name).boundingBox(); assert.ok(b.y >= 0 && b.y < 30 && b.height >= 44, `Aba fora da tela em ${width}px`); } }
  await phone.evaluate(() => scrollTo(0, 0)); await shot(phone, 'celular-quiz'); await tab(phone, /Teoria/).click(); await shot(phone, 'celular-teoria', true);
  await phone.context().close();

  // Aula 2: armários enchem linha a linha, o programa para na linha incompleta e só aceita outro número inteiro.
  const age = device => device.getByLabel('Complete a linha: idade recebe qual número?'), doors = device => device.locator('.logic-room .is-value').allTextContents();
  await page.goto(second); await run(page).waitFor(); assert.deepEqual(await doors(page), []); await shot(page, '10-armarios-inicio'); await speed(page, '2');
  await page.getByRole('button', { name: /Experimente um erro/ }).click(); await page.locator('.logic-screen .is-error', { hasText: 'TypeError: can only concatenate str (not "int") to str' }).waitFor(); await shot(page, '11-armarios-erro');
  await page.locator('.logic-screen p', { hasText: 'Idade: 18' }).waitFor(); await page.getByText('Pausado', { exact: true }).waitFor();
  const lessonTwo = async device => (await device.request.get(`${origin}/api/learning/lessons/logic-variables`)).json(); assert.equal((await lessonTwo(page)).quizUnlocked, false);
  await page.getByRole('button', { name: 'Voltar ao programa certo' }).click(); await age(page).waitFor(); assert.deepEqual(await doors(page), ['"Ana"', '18', '1.65', 'True']);
  await page.waitForTimeout(1500); assert.equal(await page.getByText('6 / 8').count(), 1); assert.equal(await age(page).evaluate(e => e === document.activeElement), true); await shot(page, '12-armarios-completar'); await fits(page);
  for (const [value, message] of [['', 'Digite um número'], ['vinte', 'sem letras nem aspas'], ['19.5', 'número decimal'], ['18', 'já guarda 18']]) { await age(page).fill(value); await page.keyboard.press('Enter'); await page.getByRole('alert').filter({ hasText: message }).waitFor(); }
  await shot(page, '13-armarios-aviso'); await age(page).fill('21'); await page.keyboard.press('Enter'); await page.getByText('Programa concluído').waitFor();
  assert.deepEqual(await doors(page), ['"Ana"', '21', '1.65', 'True']); assert.deepEqual(await page.locator('.logic-screen p').allTextContents(), ['Ana 18', 'Ana 21']); await page.locator('.logic-code li', { hasText: 'idade = 21' }).waitFor();
  await page.getByRole('button', { name: 'Ir para o quiz' }).waitFor(); await shot(page, '14-armarios-concluido'); await fits(page);
  await tab(page, 'Teoria').click(); await page.getByRole('heading', { name: 'Em Java, existem mais tipos' }).waitFor(); await fits(page); await shot(page, '15-armarios-teoria', true);
  const typesQuiz = logicQuizzes.variables; await tab(page, /Quiz/).click(); await shot(page, '16-armarios-quiz', true); await answer(page, 2, typesQuiz); await page.getByText('4 de 6 acertos').waitFor();
  await page.getByRole('button', { name: 'Tentar novamente' }).click(); await answer(page, 1, typesQuiz); await page.getByText('5 de 6 acertos').waitFor(); assert.equal((await lessonTwo(page)).completed, true);
  assert.equal((await db.query("SELECT state FROM learning_enrollments WHERE user_id=$1 AND module_id='logic'", [user])).rows[0].state, 'ACTIVE', 'Ainda falta a aula 3');

  const small = await login(browser, second, 'bia@example.com', { width: 390, height: 844 }); small.on('pageerror', e => errors.push(e.message));
  await run(small).waitFor(); await speed(small, '2'); const sceneVisible = async when => { await small.waitForTimeout(900); const box = await small.locator('.logic-room').boundingBox(); assert.ok(box.y > 40 && box.y + box.height <= 844, `Armários fora da tela ao ${when}: ${box.y}`); };
  await run(small).click(); await sceneVisible('executar'); await age(small).waitFor(); await small.waitForTimeout(900); const line = await age(small).boundingBox(); assert.ok(line.y > 60 && line.y + line.height <= 844, `Linha a completar fora da tela: ${line.y}`); await shot(small, 'celular-armarios-topo'); await shot(small, 'celular-armarios', true);
  await age(small).fill('120'); await small.getByRole('button', { name: 'Enviar' }).click(); await sceneVisible('responder'); await small.getByText('Programa concluído').waitFor();
  const widths = await small.evaluate(() => [...document.querySelectorAll('.logic-room text')].map(e => e.getBBox().width)); assert.ok(widths.length === 12 && widths.every(w => w < 100), `Texto fora do armário: ${widths}`);
  for (const width of [320, 390]) { await small.setViewportSize({ width, height: 844 }); for (const name of [/Simulação/, /Teoria/, /Quiz/]) { await tab(small, name).click(); await fits(small); } await tab(small, /Simulação/).click(); await small.getByRole('button', { name: 'Executar de novo com outra idade' }).click(); await age(small).waitFor(); await fits(small); const b = await age(small).boundingBox(); assert.ok(b.width >= 50 && b.height >= 44, `Campo pequeno em ${width}px: ${b.width}`); if (width === 320) await shot(small, 'celular-armarios-320', true); }
  await tab(small, /Teoria/).click(); await shot(small, 'celular-armarios-teoria', true);
  await small.emulateMedia({ reducedMotion: 'reduce' }); await tab(small, /Simulação/).click(); assert.equal(await small.locator('.logic-visitor').evaluate(e => getComputedStyle(e).animationName), 'none');
  assert.deepEqual(errors, []);
  console.log('PASS: troca de trilha, input que espera, erro sem liberar o quiz, nome fora do banco, quiz com 4 e 5 de 6, armários com linha completada pelo aluno, trava entre aulas, 320/390 px, teclado e movimento reduzido.');
} finally { await browser?.close(); await stopServices(); }
