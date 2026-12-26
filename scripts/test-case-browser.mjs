import assert from 'node:assert/strict';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { generateKeyPairSync, pbkdf2Sync, randomBytes, randomUUID } from 'node:crypto';

/** Projeto final em Chromium, com Spring, BFF e PostgreSQL reais e isolados. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=case. */
const root = process.cwd(), temporary = process.env.NARA_TEST_TEMP;
if (!temporary || !process.env.NARA_TEST_DATABASE_URL) throw new Error('Execute pelo script test-auth-integration.sh.');
const require = createRequire(path.join(root, 'frontend/package.json'));
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '@playwright/test');
const { Pool } = require('pg');
const db = new Pool({ connectionString: process.env.NARA_TEST_DATABASE_URL });
const shots = process.env.NARA_SCREENSHOTS; if (shots) await mkdir(shots, { recursive: true });
const course = JSON.parse(await readFile('backend/src/main/resources/learning/cases/backend.json', 'utf8'));
const source = new Map(course.stages.flatMap(s => s.challenges).map(c => [c.id, c]));
const children = [];
async function freePort() { const s = net.createServer(); await new Promise(r => s.listen(0, '127.0.0.1', r)); const { port } = s.address(); await new Promise(r => s.close(r)); return port; }
function start(command, args, env, log, cwd = root) {
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  const out = createWriteStream(path.join(temporary, log)); child.stdout.pipe(out); child.stderr.pipe(out); children.push(child);
}
async function ready(url) {
  for (let i = 0; i < 200; i++) { if (children.some(c => c.exitCode !== null)) break; try { if ((await fetch(url)).ok) return; } catch {} await new Promise(r => setTimeout(r, 250)); }
  throw new Error(`Serviço não iniciou: ${url}`);
}
const [backendPort, frontendPort] = [await freePort(), await freePort()], origin = `http://localhost:${frontendPort}`, internal = randomBytes(32).toString('hex');
let browser;
try {
  const keys = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  await writeFile(path.join(temporary, 'case-private.pem'), keys.privateKey, { mode: 0o600 }); await writeFile(path.join(temporary, 'case-public.pem'), keys.publicKey);
  start('java', ['-jar', 'backend/target/simulador-1.0.0.jar', `--server.port=${backendPort}`], {
    NARA_AUTH_ENABLED: 'true', DATABASE_URL: process.env.NARA_AUTH_TEST_DATABASE_URL, DATABASE_USER: 'nara_test', DATABASE_PASSWORD: 'test-only-database-password',
    JWT_PRIVATE_KEY_FILE: path.join(temporary, 'case-private.pem'), JWT_PUBLIC_KEY_FILE: path.join(temporary, 'case-public.pem'), BFF_INTERNAL_SECRET: internal,
    EMAIL_CHALLENGE_SECRET: randomBytes(32).toString('hex'), SMTP_HOST: '127.0.0.1', SMTP_PORT: '9', SMTP_STARTTLS: 'false', SMTP_ALLOW_INSECURE_LOCAL: 'true', MAIL_FROM: 'test@nara.local' }, 'case-backend.log');
  start(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(frontendPort)], {
    NARA_AUTH_ENABLED: 'true', APP_ORIGIN: origin, SPRING_API_URL: `http://127.0.0.1:${backendPort}`, BFF_DATABASE_URL: process.env.NARA_TEST_DATABASE_URL, BFF_INTERNAL_SECRET: internal,
    WEB_SESSION_KEY: randomBytes(32).toString('base64'), AUTH_COOKIE_SECURE: 'false', AUTH_ALLOW_HTTP_LOCAL: 'true' }, 'case-frontend.log', path.join(root, 'frontend'));
  await Promise.all([ready(`http://127.0.0.1:${backendPort}/health`), ready(`${origin}/conta`)]);

  const password = 'SenhaTeste123!', salt = randomBytes(16);
  const hash = `{pbkdf2-nara-v1}${Buffer.concat([salt, pbkdf2Sync(password, salt, 600000, 32, 'sha1')]).toString('hex')}`;
  async function student(email, state) {
    const id = randomUUID();
    await db.query('INSERT INTO users(id,name,email,password_hash,email_verified) VALUES ($1,$2,$3,$4,true)', [id, 'Aluna teste', email, hash]);
    await db.query("INSERT INTO user_roles(user_id,role) VALUES ($1,'LEARNER')", [id]);
    await db.query("INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES ($1,$2,'backend',1,$3::varchar,now(),CASE WHEN $3::varchar='COMPLETED' THEN now() END)", [randomUUID(), id, state]);
    return id;
  }
  const user = await student('aluna@example.com', 'COMPLETED'); await student('cursando@example.com', 'ACTIVE');
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const errors = [], url = `${origin}/modulos/backend/projeto-final`;
  async function login(email, viewport) {
    const context = await browser.newContext({ viewport, hasTouch: viewport.width < 700, isMobile: viewport.width < 700 }); const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url); await page.waitForURL('**/conta?next=**');
    await page.getByLabel('E-mail', { exact: true }).first().fill(email); await page.locator('input[type=password]').first().fill(password);
    await page.locator('form button[type=submit]').first().click(); await page.waitForURL(u => !u.pathname.startsWith('/conta')); return page;
  }
  const shot = async (page, name) => { if (shots) { await page.waitForTimeout(900); await page.screenshot({ path: path.join(shots, `${name}.png`) }); } };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const state = async page => (await page.request.get(`${origin}/api/learning/cases/backend`)).json();
  const run = page => page.getByRole('button', { name: 'Executar solução' });
  /** Responde pela tela, traduzindo o gabarito para o que está visível. */
  async function answer(page, right = true, variant = 0) {
    const shown = (await state(page)).challenge, full = source.get(shown.id);
    await page.getByRole('heading', { name: shown.question, exact: true }).waitFor();
    if (shown.type === 'choice') {
      const good = shown.options.findIndex(o => o.code === full.options.find(x => x.correct).code);
      await page.locator('.case-option input').nth(right ? good : (good + 1 + variant) % 3).check();
    } else if (shown.type === 'line') await page.locator('.case-lines button').nth(right ? full.answer - 1 : full.answer === 1 ? 1 : 0).click();
    else if (shown.type === 'match') { const pairs = right ? full.pairs : full.pairs.map((p, i) => ({ ...p, right: full.pairs[(i + 1) % full.pairs.length].right }));
      for (const [i, pair] of pairs.entries()) await page.locator('.case-pairs li').nth(i).getByRole('button', { name: pair.right, exact: true }).click(); }
    else for (const [target, item] of full.items.entries()) for (;;) {
      const texts = await page.locator('.case-step-text').allTextContents(), at = texts.indexOf(item.text); if (at <= target) break;
      await page.getByRole('button', { name: `Subir: ${item.text}`, exact: true }).click();
      await page.waitForFunction(([text, old]) => [...document.querySelectorAll('.case-step-text')].findIndex(e => e.textContent === text) < old, [item.text, at]);
    }
    await run(page).click(); await page.locator('.case-result').waitFor();
    assert.equal(await page.locator('.case-result h2').textContent(), right ? 'Funcionou!' : 'Veja o que aconteceu', shown.id); return shown;
  }
  /** O mapa precisa começar abaixo das abas fixas, mesmo que a página estivesse rolada. */
  const mapVisible = async page => { await page.waitForTimeout(150); const [tabs, map] = [await page.locator('.case-tabs').boundingBox(), await page.locator('.case-map').boundingBox()]; assert.ok(map.y >= tabs.y + tabs.height - 1, `Topo do mapa atrás das abas: ${map.y} < ${tabs.y + tabs.height}`); };
  const next = async page => { await page.locator('.case-result .case-primary').click(); await page.locator('.case-result').waitFor({ state: 'detached' }); };

  const locked = await login('cursando@example.com', { width: 1280, height: 800 });
  await locked.waitForURL('**/modulos/backend#projeto-final'); await locked.getByText('Conclua as 10 aulas para liberar').waitFor();
  assert.equal(await locked.getByRole('link', { name: 'Abrir projeto final' }).count(), 0); await locked.locator('#projeto-final').scrollIntoViewIfNeeded(); await shot(locked, '00-cartao-bloqueado'); await locked.context().close();

  const [page, phone] = await Promise.all([login('aluna@example.com', { width: 1440, height: 900 }), login('aluna@example.com', { width: 390, height: 844 })]);
  for (const [device, name] of [[page, '00-cartao'], [phone, 'celular-cartao']]) {
    await device.goto(`${origin}/modulos/backend`); await device.getByRole('link', { name: 'Abrir projeto final' }).scrollIntoViewIfNeeded(); await fits(device); await shot(device, name);
    await device.getByRole('link', { name: 'Abrir projeto final' }).click(); await device.waitForURL('**/projeto-final');
  }
  await page.getByText('O NARA abriu 20 vagas', { exact: false }).waitFor(); await shot(page, '01-abertura');
  await page.getByRole('button', { name: 'Começar a construção' }).click(); assert.equal(await run(page).isDisabled(), true);
  await shot(page, '02-desafio'); await fits(page);
  await answer(page, false); await page.getByText('Restam 2 chances neste estágio.').waitFor(); await page.getByText('Já testado').waitFor(); await shot(page, '03-erro');
  await page.reload(); await page.getByRole('img', { name: '2 de 3 chances' }).waitFor();
  await answer(page); await shot(page, '04-acerto'); await next(page); await answer(page); await next(page); await shot(page, '05-ordenar'); await answer(page);
  await page.getByRole('button', { name: 'Ver a nova ala no mapa' }).click(); assert.equal(await page.getByRole('tab', { name: /Mapa/ }).getAttribute('aria-selected'), 'true');
  await mapVisible(page); assert.equal(await page.locator('.is-rising').count(), 1); assert.equal(await page.locator('.case-plate.is-completed').count(), 1); await page.waitForTimeout(1600); await shot(page, '06-mapa-ala-1'); await fits(page);
  await page.getByRole('button', { name: 'Continuar a construção' }).click();

  // Terceiro erro: pausa controlada pelo servidor, que sobrevive à recarga e vale em outro aparelho.
  await answer(page, false); await answer(page, false, 1); await answer(page); await next(page); await answer(page, false);
  await page.getByRole('button', { name: 'Ver a pausa' }).click(); await page.getByRole('timer').waitFor(); await shot(page, '07-pausa');
  await phone.goto(url); await phone.getByRole('timer').waitFor(); await fits(phone); await shot(phone, 'celular-pausa');
  await db.query("UPDATE case_stages SET paused_until=now()+interval '6 seconds' WHERE user_id=$1 AND paused_until IS NOT NULL", [user]);
  await phone.reload(); await phone.getByRole('timer').waitFor(); await phone.getByText('Manutenção concluída. Este estágio recomeça com 3 chances.').waitFor({ timeout: 15000 }); await phone.getByRole('img', { name: '3 de 3 chances' }).waitFor(); await page.reload();

  // Celular: as duas abas ficam visíveis no topo mesmo depois de rolar.
  for (const width of [320, 390]) {
    await phone.setViewportSize({ width, height: 844 });
    for (const name of [/Mapa/, /Desafio/]) {
      const tab = phone.getByRole('tab', { name }); await phone.evaluate(() => scrollTo(0, 500)); await tab.click(); await fits(phone); if (name.test('Mapa')) await mapVisible(phone); await phone.evaluate(() => scrollTo(0, 500));
      for (const t of [/Mapa/, /Desafio/]) { const box = await phone.getByRole('tab', { name: t }).boundingBox(); assert.ok(box.y >= 0 && box.y < 60 && box.height >= 44, `Aba fora da tela em ${width}px`); }
      await phone.evaluate(() => scrollTo(0, 0));
    }
  }
  await shot(phone, 'celular-desafio'); await answer(phone, false); await shot(phone, 'celular-erro');
  await phone.getByRole('tab', { name: /Mapa/ }).click(); await shot(phone, 'celular-mapa-ala'); await phone.getByRole('button', { name: 'Ver mapa inteiro' }).click(); await shot(phone, 'celular-mapa-inteiro'); await fits(phone);
  await page.reload();

  for (;;) {
    const before = await state(page); if (before.completed) break;
    const { id } = await answer(page); if (['2.3', '4.3'].includes(id)) await shot(page, `08-${id}`);
    await next(page);
    if (await page.getByRole('tab', { name: /Mapa/ }).getAttribute('aria-selected') === 'true') { const more = page.getByRole('button', { name: 'Continuar a construção' }); if (await more.count()) await more.click(); }
  }
  await page.getByText('Você resolveu os seis estágios.', { exact: false }).waitFor(); assert.equal(await page.locator('.case-plate.is-completed').count(), 6);
  await page.waitForTimeout(1600); await page.evaluate(() => scrollTo(0, 0)); await shot(page, '09-mapa-completo');
  await page.getByRole('button', { name: 'AprovacaoService.java' }).click(); await page.getByText('Aprovar duas vezes a mesma pessoa', { exact: false }).waitFor();
  await page.getByRole('tab', { name: /Mapa/ }).focus(); await page.keyboard.press('ArrowLeft'); assert.equal(await page.getByRole('tab', { name: /Desafio/ }).getAttribute('aria-selected'), 'true');
  await phone.reload(); await phone.getByRole('tab', { name: /Mapa/ }).click(); await phone.getByRole('button', { name: 'Ver mapa inteiro' }).click(); await shot(phone, 'celular-completo');
  await phone.emulateMedia({ reducedMotion: 'reduce' }); assert.equal(await phone.locator('.case-map-art').evaluate(e => getComputedStyle(e).transitionDuration), '0s');
  const { rows } = await db.query('SELECT count(*)::int AS n FROM learning_progress WHERE user_id=$1', [user]); assert.equal(rows[0].n, 0, 'O case não altera o progresso das aulas');
  assert.deepEqual(errors, []);
  console.log('PASS: projeto final bloqueado sem o módulo, 21 desafios pela tela, erro com consequência, pausa em dois aparelhos, mapa em seis alas, abas sempre visíveis em 320/390 px, teclado e movimento reduzido.');
} finally { await browser?.close(); await db.end(); for (const child of children) try { process.kill(-child.pid, 'SIGTERM'); } catch {} }
