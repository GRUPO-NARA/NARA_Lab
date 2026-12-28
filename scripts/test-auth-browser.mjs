import assert from 'node:assert/strict';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { randomBytes, generateKeyPairSync } from 'node:crypto';
import path from 'node:path';

/** Teste integrado isolado: PostgreSQL é criado pelo script shell; SMTP nunca envia e-mail externo. */
const root = process.cwd();
const require = createRequire(path.join(root, 'frontend/package.json'));
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '@playwright/test');
const { Pool } = require('pg');
const temporary = process.env.NARA_TEST_TEMP;
if (!temporary || !process.env.NARA_TEST_DATABASE_URL) throw new Error('Execute pelo script test-auth-integration.sh.');
const db = new Pool({ connectionString: process.env.NARA_TEST_DATABASE_URL });
const children = [];
const mailboxes = new Map();
/** O código ocupa uma linha própria na versão em texto da mensagem. */
const mailedCode = address => mailboxes.get(address)?.match(/^(\d{6})\s*$/m)?.[1];
const smtp = net.createServer(socket => {
  socket.write('220 nara-test SMTP\r\n'); let buffer = ''; let data = false; let recipient; let message = '';
  socket.on('data', chunk => {
    buffer += chunk.toString();
    while (buffer.includes('\r\n')) {
      const end = buffer.indexOf('\r\n'); const line = buffer.slice(0, end); buffer = buffer.slice(end + 2);
      if (data) {
        if (line === '.') { mailboxes.set(recipient, message); data = false; socket.write('250 message accepted\r\n'); }
        else message += `${line}\n`;
      } else if (/^EHLO|^HELO/.test(line)) socket.write('250 nara-test\r\n');
      else if (/^MAIL FROM:/.test(line)) socket.write('250 sender accepted\r\n');
      else if (/^RCPT TO:/.test(line)) { recipient = line.match(/<([^>]+)>/)[1].toLowerCase(); socket.write('250 recipient accepted\r\n'); }
      else if (line === 'DATA') { data = true; message = ''; socket.write('354 end with dot\r\n'); }
      else if (line === 'QUIT') socket.end('221 bye\r\n');
      else socket.write('250 ok\r\n');
    }
  });
  socket.on('error', () => {});
});
await new Promise(resolve => smtp.listen(0, '127.0.0.1', resolve));
async function freePort() {
  const server = net.createServer(); await new Promise(r => server.listen(0, '127.0.0.1', r)); const p = server.address().port;
  await new Promise(r => server.close(r)); return p;
}
async function ready(url) {
  for (let i = 0; i < 200; i++) {
    for (const child of children) if (child.exitCode !== null) throw new Error('Um serviço encerrou; consulte os logs temporários.');
    try { if ((await fetch(url)).ok) return; } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error(`Serviço não iniciou: ${new URL(url).pathname}`);
}
function start(command, args, env, log, cwd = root) {
  const out = createWriteStream(path.join(temporary, log));
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  child.stdout.pipe(out); child.stderr.pipe(out); children.push(child); return child;
}
const backendPort = await freePort(); const frontendPort = await freePort();
const origin = `http://localhost:${frontendPort}`;
const internal = randomBytes(32).toString('hex');
const sessionKey = randomBytes(32);
let browser;
try {
  const keys = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  await writeFile(path.join(temporary, 'jwt-private.pem'), keys.privateKey, { mode: 0o600 });
  await writeFile(path.join(temporary, 'jwt-public.pem'), keys.publicKey, { mode: 0o600 });
  start('java', ['-jar', 'backend/target/simulador-1.0.0.jar', `--server.port=${backendPort}`], {
    NARA_AUTH_ENABLED: 'true', DATABASE_URL: process.env.NARA_AUTH_TEST_DATABASE_URL, DATABASE_USER: 'nara_test', DATABASE_PASSWORD: 'test-only-database-password',
    JWT_PRIVATE_KEY_FILE: path.join(temporary, 'jwt-private.pem'), JWT_PUBLIC_KEY_FILE: path.join(temporary, 'jwt-public.pem'),
    BFF_INTERNAL_SECRET: internal, EMAIL_CHALLENGE_SECRET: randomBytes(32).toString('hex'), SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.address().port),
    SMTP_STARTTLS: 'false', SMTP_ALLOW_INSECURE_LOCAL: 'true', MAIL_FROM: 'test@nara.local'
  }, 'backend-http.log');
  await ready(`http://127.0.0.1:${backendPort}/health`);
  // O BFF do teste também usa um papel limitado à tabela de sessões.
  await db.query("DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='nara_bff') THEN CREATE ROLE nara_bff LOGIN; END IF; END $$");
  await db.query('GRANT USAGE ON SCHEMA public TO nara_bff');
  await db.query('GRANT SELECT,INSERT,UPDATE,DELETE ON web_sessions TO nara_bff');
  const bffConnection = new URL(process.env.NARA_TEST_DATABASE_URL); bffConnection.username = 'nara_bff';
  const restricted = new Pool({ connectionString: bffConnection.toString() });
  await assert.rejects(() => restricted.query('SELECT password_hash FROM users')); await restricted.end();
  start(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(frontendPort), '-H', '0.0.0.0'], {
    NARA_AUTH_ENABLED: 'true', APP_ORIGIN: origin, SPRING_API_URL: `http://127.0.0.1:${backendPort}`,
    BFF_DATABASE_URL: bffConnection.toString(), BFF_INTERNAL_SECRET: internal, WEB_SESSION_KEY: sessionKey.toString('base64'),
    AUTH_COOKIE_SECURE: 'false', AUTH_ALLOW_HTTP_LOCAL: 'true'
  }, 'frontend-http.log', path.join(root, 'frontend'));
  await ready(`${origin}/conta`);
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext(); const page = await context.newPage();
  const pageErrors = []; page.on('pageerror', e => pageErrors.push(e.message));
  const authResponses = [];
  // Captura o corpo antes de entregá-lo ao browser: login agora navega imediatamente.
  // Network.getResponseBody depois da navegação não é uma captura confiável.
  await page.route('**/api/auth/**', async route => {
    const response = await route.fetch();
    authResponses.push({ body: await response.text() });
    await route.fulfill({ response });
  });
  const { learningPages, simulationPaths } = await import('../frontend/app/lib/access-policy.mjs');
  for (const catalog of ['/modulos/backend', '/modulos/inteligencia-artificial']) assert.equal((await context.request.get(`${origin}${catalog}`)).status(), 200);
  for (const path of [...learningPages, '/admin']) {
    await page.goto(`${origin}${path}`); await page.waitForURL(url => url.pathname === '/conta');
    await page.getByRole('heading', { name: 'Entrar na plataforma' }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('next'), path);
  }
  const preparedGuest = await context.request.get(`${origin}/api/auth/csrf`);
  const guestCsrf = (await preparedGuest.json()).csrfToken;
  for (const path of simulationPaths) {
    const denied = await context.request.post(`${origin}/api/${path}`, { data: {}, headers: { Origin: origin, 'X-CSRF-Token': guestCsrf, 'X-Role': 'ADMIN' } });
    assert.equal(denied.status(), 401, 'A API não aceita visitante ou papel forjado.');
  }
  assert.equal((await context.request.get(`${origin}/api/school/relationships/state`)).status(), 401);
  assert.equal((await context.request.get(`${origin}/api/admin/access`)).status(), 401);
  const email = 'browser@example.com'; const password = 'Aprender123!';
  await page.goto(`${origin}/conta?next=%2Fmodulos%2Fbackend%2Fapi-http`);
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await page.getByLabel('Nome', { exact: true }).fill('Bruno teste');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Nova senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await page.getByRole('heading', { name: 'Confirmar e-mail', exact: true }).waitFor();
  assert.ok(mailboxes.has(email), 'Confirmação foi entregue ao SMTP de teste.');
  assert.equal((await mutate('login', { email, password })).status(), 401, 'Conta pendente não inicia sessão.');
  const code = mailedCode(email);
  assert.ok(code, 'Mensagem contém um código, sem imprimi-lo no terminal.');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Código de confirmação', { exact: true }).fill(code);
  await page.getByRole('button', { name: 'Confirmar e-mail', exact: true }).click();
  await page.getByRole('heading', { name: 'Entrar na plataforma' }).waitFor();
  await page.getByLabel('E-mail', { exact: true }).fill(email); await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL(url => url.pathname === '/modulos/backend/api-http');
  await page.clock.install();
  const executed = page.waitForResponse(r => r.url().endsWith('/api/http-bridge/simulations') && r.request().method() === 'POST');
  await page.getByRole('button', { name: '▶ Executar simulação', exact: true }).click();
  const executionResponse = await executed;
  assert.equal(executionResponse.status(), 200, 'Interface executa com CSRF e JWT somente no servidor.');
  const execution = await executionResponse.json();
  assert.ok(execution.learning.runId);
  const { bridgeDuration } = await import('../frontend/app/api-bridge-scene.mjs');
  for (let i = 0; i < execution.steps.length; i++) {
    await page.clock.fastForward(bridgeDuration(execution.steps[i]) + 2);
    let persisted = false;
    for (let wait = 0; wait < 70; wait++) {
      const row = (await db.query('SELECT next_step FROM learning_runs WHERE id=$1', [execution.learning.runId])).rows[0];
      if (row.next_step >= i + 1) { persisted = true; break; }
      await page.clock.fastForward(150); await new Promise(r => setTimeout(r, 60));
    }
    assert.ok(persisted, 'Fim da etapa é salvo pelo protocolo de reprodução.');
  }
  console.log('Verificado: execução e recibos completos no servidor.');
  const quizButton = page.getByRole('button', { name: 'Quiz · 8 questões', exact: true });
  await quizButton.waitFor(); await quizButton.click();
  const curriculum = JSON.parse(await readFile('backend/src/main/resources/learning/catalog.json', 'utf8'));
  const firstLesson = curriculum.courses[0].lessons[0];
  for (let i = 0; i < firstLesson.questions.length; i++) await page.locator('.backend-quiz-question').nth(i).getByRole('radio').nth(firstLesson.questions[i].answer).check();
  await page.getByRole('button', { name: 'Corrigir minhas respostas', exact: true }).click();
  await page.getByRole('heading', { name: 'Parabéns! Você atingiu o objetivo.', exact: true }).waitFor();
  await page.reload(); await page.getByText('Simulação concluída · revisão liberada', { exact: true }).waitFor();
  const learningData = await (await context.request.get(`${origin}/api/learning`)).json();
  assert.equal(learningData.modules[0].percentage, 10);
  assert.equal(learningData.modules[0].lessons[1].locked, false);
  assert.equal(learningData.modules[0].lessons[2].locked, true);
  assert.equal(learningData.continueLesson.id, 'backend-boot');
  await page.goto(`${origin}/modulos/backend/cadastro-de-produtos`); await page.waitForURL(url => url.pathname === '/meu-aprendizado');
  await page.getByRole('heading', { name: 'Meu aprendizado', exact: true }).waitFor();
  await page.getByRole('link', { name: 'Continuar de onde parei →' }).waitFor();
  const secondDevice = await browser.newContext();
  const secondCsrf = await (await secondDevice.request.get(`${origin}/api/auth/csrf`)).json();
  const secondLogin = await secondDevice.request.post(`${origin}/api/auth/login`, { data: { email, password }, headers: { Origin: origin, 'X-CSRF-Token': secondCsrf.csrfToken } });
  assert.equal(secondLogin.status(), 200);
  assert.equal((await (await secondDevice.request.get(`${origin}/api/learning`)).json()).modules[0].percentage, 10);
  await secondDevice.close();
  await page.goto(`${origin}/conta`);
  await page.getByRole('heading', { name: 'Olá, Bruno teste.' }).waitFor();
  let browserCookies = await context.cookies();
  const session = browserCookies.find(c => c.name === 'nara_session_dev');
  assert.ok(session?.httpOnly); assert.equal(session.sameSite, 'Lax'); assert.equal(session.value.length, 43);
  const stored = await db.query('SELECT id_hash,credentials FROM web_sessions');
  assert.equal(stored.rows.some(r => r.id_hash === session.value), false);
  assert.equal(stored.rows.some(r => r.credentials.includes('accessToken')), false);
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
  assert.equal(await page.evaluate(() => document.cookie.includes('nara_session_dev')), false);
  await page.reload(); await page.getByRole('heading', { name: 'Olá, Bruno teste.' }).waitFor();
  async function mutate(action, body = {}, extra = {}) {
    const prepared = await context.request.get(`${origin}/api/auth/csrf`);
    const { csrfToken } = await prepared.json();
    return context.request.post(`${origin}/api/auth/${action}`, { data: body, headers: { Origin: origin, 'X-CSRF-Token': csrfToken, ...extra } });
  }
  assert.equal((await context.request.post(`${origin}/api/auth/logout`, { data: {}, headers: { Origin: origin } })).status(), 403);
  assert.equal((await mutate('logout', {}, { Origin: 'https://different.example' })).status(), 403);
  assert.equal((await context.request.get(`${origin}/api/internal/auth/me`)).status(), 404);
  assert.equal((await fetch(`http://127.0.0.1:${backendPort}/internal/auth/me`)).status, 401);
  assert.equal((await context.request.get(`${origin}/api/admin/access`, { headers: { 'X-Role': 'ADMIN' } })).status(), 403);
  await page.goto(`${origin}/admin`); await page.waitForURL(url => url.pathname === '/acesso-negado');
  const uid = (await db.query('SELECT id FROM users WHERE email=$1', [email])).rows[0].id;
  // Alterações diretas de papel existem somente no banco isolado do teste, não no cadastro público.
  await db.query("INSERT INTO user_roles(user_id,role) VALUES ($1,'ADMIN')", [uid]);
  assert.equal((await context.request.get(`${origin}/api/admin/access`)).status(), 403, 'Papel sem segundo fator não libera administração.');
  await mutate('logout'); await page.goto(`${origin}/conta`);
  await page.getByLabel('E-mail', { exact: true }).fill(email); await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByRole('heading', { name: 'Confirmar acesso administrativo', exact: true }).waitFor();
  assert.equal((await context.request.get(`${origin}/api/auth/me`)).status(), 401, 'Senha sozinha não abre sessão administrativa.');
  const pending = (await context.cookies()).find(c => c.name === 'nara_admin_login_dev');
  assert.ok(pending?.httpOnly); assert.equal(await page.evaluate(() => document.cookie), '');
  const firstCode = mailedCode(email);
  await page.getByLabel('Código de confirmação', { exact: true }).fill(firstCode === '000000' ? '111111' : '000000');
  await page.getByRole('button', { name: 'Confirmar acesso', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'Código inválido' }).waitFor();
  await page.getByRole('button', { name: 'Reenviar código', exact: true }).click();
  await page.getByText('Enviamos um novo código. O anterior deixou de valer.', { exact: true }).waitFor();
  await page.getByLabel('Código de confirmação', { exact: true }).fill(mailedCode(email));
  await page.getByRole('button', { name: 'Confirmar acesso', exact: true }).click();
  await page.waitForURL(url => url.pathname === '/admin');
  await page.getByRole('heading', { name: 'Administração', exact: true }).waitFor();
  assert.equal((await context.request.get(`${origin}/api/admin/access`)).status(), 200);
  // Projeto final em prévia: o administrador explora qualquer desafio, sem limite e sem gravar progresso.
  const preview = await context.newPage(); await preview.goto(`${origin}/modulos/backend/projeto-final`);
  await preview.getByText('Modo administrador: explore sem limite.', { exact: false }).waitFor();
  await preview.locator('.case-stagebar select').selectOption('4.1');
  for (const index of [0, 1, 2]) { await preview.locator('.case-option input').nth(index).check(); await preview.getByRole('button', { name: 'Executar solução' }).click(); await preview.locator('.case-result').waitFor(); if (await preview.locator('.case-result.is-ok').count()) break; }
  await preview.getByRole('button', { name: 'Próximo desafio' }).click(); await preview.getByText('Desafio 2 de 4').waitFor();
  assert.equal((await db.query('SELECT count(*)::int AS n FROM case_progress')).rows[0].n, 0);
  // Nivelamento em prévia: o administrador abre qualquer aula publicada e troca de personagem sem gravar.
  await preview.goto(`${origin}/modulos/nivelamento`); await preview.getByText('Exploração do administrador').waitFor(); assert.equal(await preview.getByRole('dialog').count(), 0); assert.equal(await preview.locator('.nivel-trail a').count(), 8);
  await preview.getByRole('button', { name: 'Trocar personagem' }).click(); await preview.getByLabel('André').check({ force: true }); await preview.getByRole('button', { name: 'Salvar' }).click(); await preview.locator('.nivel-walker img[alt^="André"]').waitFor();
  assert.equal((await db.query('SELECT 1 FROM learning_characters WHERE user_id=$1', [uid])).rowCount, 0); await preview.close();
  assert.equal((await context.cookies()).some(c => c.name === 'nara_admin_login_dev'), false);
  // Estudantes fictícios existem somente no banco isolado do teste: 12 cadastros em 2026-1 e 28 em 2026-2.
  await db.query(`WITH people AS (INSERT INTO users(id,name,email,password_hash,email_verified,created_at)
    SELECT gen_random_uuid(),'Fictício','ficticio'||n||'@example.com','x',n<=34,CASE WHEN n%10<3 THEN '2026-04-01'::timestamptz ELSE '2026-08-01'::timestamptz END FROM generate_series(1,40) n RETURNING id,email)
    INSERT INTO user_roles SELECT id,'LEARNER' FROM people`);
  await db.query(`INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at)
    SELECT gen_random_uuid(),id,'backend',1,CASE WHEN n<=6 THEN 'COMPLETED' ELSE 'ACTIVE' END,now(),CASE WHEN n<=6 THEN now() END
    FROM (SELECT id,substring(email from '[0-9]+')::int n FROM users WHERE email LIKE 'ficticio%') s WHERE n<=25`);
  const reach = [[25, 22], [21, 19], [18, 17], [16, 14], [14, 9], [9, 8], [8, 8], [7, 7], [7, 6], [6, 6]];
  const trail = JSON.parse(await readFile('backend/src/main/resources/learning/catalog.json', 'utf8')).courses[0].lessons;
  for (const [i, [viewed, passed]] of reach.entries()) await db.query(`INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at)
    SELECT id,'backend',1,$1,now(),CASE WHEN n<=$3 THEN now() END FROM (SELECT id,substring(email from '[0-9]+')::int n FROM users WHERE email LIKE 'ficticio%') s WHERE n<=$2`, [trail[i].id, viewed, passed]);
  await page.reload();
  const stat = (group, name) => page.getByLabel(group, { exact: true }).locator('div').filter({ has: page.getByText(name, { exact: true }) }).locator('dd');
  for (const [name, value] of [['Cadastrados', '40'], ['Confirmados', '34'], ['Aguardando confirmação', '6'], ['Iniciaram um módulo', '25']]) assert.equal(await stat('Totais de estudantes', name).innerText(), value, name);
  assert.match(await stat('Totais do módulo Backend', 'Taxa de conclusão').innerText(), /24%\s*6 de 25/);
  await page.getByRole('region', { name: 'Backend' }).getByText('Avanço por aula', { exact: true }).click();
  assert.deepEqual(await page.locator('.admin-lessons tbody tr').first().locator('td').allInnerTexts(), ['', '25', '22']);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Dashboard cabe no celular.');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByLabel('Período de cadastro', { exact: true }).selectOption('2026-1');
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click();
  await page.waitForURL(url => url.searchParams.get('periodo') === '2026-1');
  assert.equal(await stat('Totais de estudantes', 'Cadastrados').innerText(), '12');
  assert.equal(await page.getByLabel('Período de cadastro', { exact: true }).inputValue(), '2026-1');
  assert.equal((await page.content()).includes('ficticio1@'), false, 'Página não recebe dados pessoais.');
  // Estudante isolado com a mesma senha do teste, conectado em dois dispositivos.
  const studentEmail = 'aluna@example.com';
  await db.query(`WITH person AS (INSERT INTO users(id,name,email,password_hash,email_verified) SELECT gen_random_uuid(),'Aluna Fictícia',$1,password_hash,true FROM users WHERE id=$2 RETURNING id)
    INSERT INTO user_roles SELECT id,'LEARNER' FROM person`, [studentEmail, uid]);
  async function studentDevice() {
    const device = await browser.newContext(); const { csrfToken } = await (await device.request.get(`${origin}/api/auth/csrf`)).json();
    return { device, response: await device.request.post(`${origin}/api/auth/login`, { data: { email: studentEmail, password }, headers: { Origin: origin, 'X-CSRF-Token': csrfToken } }) };
  }
  const signedIn = async device => (await device.request.get(`${origin}/api/auth/me`)).status();
  const [laptop, phone] = [await studentDevice(), await studentDevice()]; assert.equal(laptop.response.status(), 200); assert.equal(phone.response.status(), 200);
  await page.getByRole('link', { name: 'Contas', exact: true }).click();
  await page.getByRole('heading', { name: 'Contas', exact: true }).waitFor(); await page.getByText('42 contas encontradas', { exact: true }).waitFor();
  await page.getByLabel('Nome ou e-mail', { exact: true }).fill('aluna@'); await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await page.getByText('1 conta encontrada', { exact: true }).waitFor(); await page.getByRole('link', { name: 'Aluna Fictícia', exact: true }).click();
  await page.getByRole('heading', { name: 'Aluna Fictícia', exact: true }).waitFor(); assert.equal(await page.locator('.admin-sessions li').count(), 2);
  const accountUrl = page.url(); const accountId = accountUrl.split('/').at(-1);
  assert.equal((await context.request.post(`${origin}/api/admin/accounts/${accountId}/suspend`, { data: { password, reason: 'x' }, headers: { Origin: origin } })).status(), 403, 'Ação exige CSRF.');
  // O botão já vem no HTML do servidor: repete o clique até o React ativá-lo e o diálogo abrir.
  const endSession = page.getByRole('dialog').getByRole('button', { name: 'Encerrar sessão', exact: true });
  for (let i = 0; i < 20 && !await endSession.isVisible(); i++) { await page.locator('.admin-sessions li').first().getByRole('button').click(); await endSession.waitFor({ timeout: 500 }).catch(() => {}); }
  await endSession.click();
  await page.getByText('Sessão encerrada.', { exact: true }).waitFor(); await page.waitForFunction(() => document.querySelectorAll('.admin-sessions li').length === 1);
  assert.deepEqual([await signedIn(laptop.device), await signedIn(phone.device)].sort(), [200, 401]);
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Suspender conta', exact: true }).click(); await dialog.getByLabel('Motivo', { exact: true }).fill('Compartilhou a senha com outra pessoa.');
  await dialog.getByLabel('Sua senha de administrador', { exact: true }).fill('Errada123!'); await dialog.getByRole('button', { name: 'Suspender conta', exact: true }).click();
  await dialog.getByText('Senha incorreta. Nenhuma alteração foi feita.', { exact: true }).waitFor();
  await dialog.getByLabel('Sua senha de administrador', { exact: true }).fill(password); await dialog.getByRole('button', { name: 'Suspender conta', exact: true }).click();
  await page.getByText('Conta suspensa e sessões encerradas. O estudante foi avisado por e-mail.', { exact: true }).waitFor();
  await page.getByText('Compartilhou a senha com outra pessoa.', { exact: true }).waitFor(); assert.ok(mailboxes.has(studentEmail));
  assert.deepEqual([await signedIn(laptop.device), await signedIn(phone.device)], [401, 401]);
  const refused = (await studentDevice()).response; assert.equal(refused.status(), 403); assert.equal((await refused.json()).code, 'ACCOUNT_SUSPENDED');
  await page.setViewportSize({ width: 390, height: 844 });
  for (const url of [accountUrl, `${origin}/admin/contas`]) { await page.goto(url); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Contas cabem no celular.'); }
  await page.setViewportSize({ width: 1280, height: 720 }); await page.goto(accountUrl);
  await page.getByRole('button', { name: 'Reativar conta', exact: true }).click(); await dialog.getByLabel('Motivo', { exact: true }).fill('Senha trocada.');
  await dialog.getByLabel('Sua senha de administrador', { exact: true }).fill(password); await dialog.getByRole('button', { name: 'Reativar conta', exact: true }).click();
  await page.getByText('Conta reativada. O estudante foi avisado por e-mail.', { exact: true }).waitFor(); assert.equal((await studentDevice()).response.status(), 200);
  await page.goto(`${origin}/admin/contas/${uid}`); await page.getByText('Contas administrativas são apenas exibidas', { exact: false }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Suspender conta' }).count(), 0);
  await db.query("DELETE FROM users WHERE email LIKE 'ficticio%'");
  await db.query("DELETE FROM user_roles WHERE user_id=$1 AND role='ADMIN'", [uid]);
  assert.equal((await context.request.get(`${origin}/api/admin/access`)).status(), 403);
  // Cookie mudou no segundo login, mas credenciais continuam restritas ao servidor.
  const activeSession = (await context.cookies()).find(c => c.name === 'nara_session_dev');
  const before = Number((await db.query('SELECT count(*) FROM refresh_tokens')).rows[0].count);
  const concurrent = await Promise.all([mutate('refresh'), mutate('refresh')]);
  assert.deepEqual(concurrent.map(r => r.status()), [200, 200]);
  const after = Number((await db.query('SELECT count(*) FROM refresh_tokens')).rows[0].count);
  assert.equal(after - before, 2); assert.equal((await context.request.get(`${origin}/api/auth/me`)).status(), 200);
  // Força somente a data do JWT guardado no BFF para verificar renovação automática sem esperar dez minutos.
  const { digest, seal, unseal } = await import('../frontend/app/lib/auth-crypto.mjs');
  const hash = digest(activeSession.value);
  const current = (await db.query('SELECT credentials FROM web_sessions WHERE id_hash=$1', [hash])).rows[0];
  const credentials = unseal(current.credentials, sessionKey, hash);
  credentials.accessExpiresAt = new Date(0).toISOString();
  await db.query('UPDATE web_sessions SET credentials=$1 WHERE id_hash=$2', [seal(credentials, sessionKey, hash), hash]);
  const beforeAutomatic = Number((await db.query('SELECT count(*) FROM refresh_tokens')).rows[0].count);
  const automatic = await Promise.all([context.request.get(`${origin}/api/auth/me`), context.request.get(`${origin}/api/auth/me`)]);
  assert.deepEqual(automatic.map(r => r.status()), [200, 200]);
  const afterAutomatic = Number((await db.query('SELECT count(*) FROM refresh_tokens')).rows[0].count);
  assert.equal(afterAutomatic - beforeAutomatic, 1, 'Duas consultas compartilham uma única renovação automática.');
  const publicBody = await (await context.request.get(`${origin}/api/auth/me`)).json();
  assert.deepEqual(Object.keys(publicBody), ['user']);
  await page.goto(`${origin}/conta`);
  await page.getByRole('heading', { name: 'Olá, Bruno teste.' }).waitFor();
  await page.getByRole('button', { name: 'Alterar senha', exact: true }).click();
  await page.getByLabel('Senha atual', { exact: true }).fill('Errada123!'); await page.getByLabel('Nova senha', { exact: true }).fill('NovaSenha456!');
  await page.getByRole('button', { name: 'Alterar senha e sair', exact: true }).click(); await page.getByRole('alert').filter({ hasText: /senha/i }).waitFor();
  assert.equal((await context.request.get(`${origin}/api/auth/me`)).status(), 200, 'Errar a senha atual não encerra a sessão.');
  await page.getByText('Senha atual incorreta. Nenhuma alteração foi feita.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Voltar à conta', exact: true }).click();
  await page.getByRole('button', { name: 'Sair de todos os dispositivos' }).click();
  await page.getByRole('heading', { name: 'Entrar na plataforma' }).waitFor();
  assert.equal((await context.request.get(`${origin}/api/auth/me`)).status(), 401);
  assert.equal((await context.cookies()).some(c => c.name === 'nara_session_dev'), false);
  assert.equal((await context.request.get(`${origin}/api/scenarios`)).status(), 200);
  await page.goto(`${origin}/conta?next=https%3A%2F%2Fexample.com`);
  await page.getByLabel('E-mail', { exact: true }).fill(email); await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL(url => url.pathname === '/meu-aprendizado');
  assert.equal(new URL(page.url()).origin, origin);
  // A aula consulta o progresso ao abrir; revogar antes disso já levaria ao login, sem exercitar o clique.
  const lessonLoaded = page.waitForResponse(r => r.url().endsWith('/api/learning/lessons/backend-api') && r.ok());
  await page.goto(`${origin}/modulos/backend/api-http`); await lessonLoaded;
  await db.query('UPDATE auth_sessions SET revoked_at=now() WHERE user_id=$1', [uid]);
  await page.getByRole('button', { name: '▶ Executar simulação', exact: true }).click();
  await page.waitForURL(url => url.pathname === '/conta');
  assert.equal(new URL(page.url()).searchParams.get('next'), '/modulos/backend/api-http');
  await page.getByRole('heading', { name: 'Entrar na plataforma' }).waitFor();
  const newPassword = 'Recuperar456!';
  await page.getByRole('button', { name: 'Esqueci minha senha', exact: true }).click();
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Enviar código', exact: true }).click();
  await page.getByRole('heading', { name: 'Definir nova senha', exact: true }).waitFor();
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Código de confirmação', { exact: true }).fill(mailedCode(email));
  await page.getByLabel('Nova senha', { exact: true }).fill(newPassword);
  await page.getByRole('button', { name: 'Salvar nova senha', exact: true }).click();
  await page.getByText('Senha redefinida. Entre novamente.', { exact: true }).waitFor();
  assert.equal((await mutate('login', { email, password })).status(), 401);
  assert.equal((await mutate('login', { email, password: newPassword })).status(), 200);
  await mutate('logout');
  assert.ok(authResponses.length > 10);
  for (const captured of await Promise.all(authResponses)) {
    assert.equal(captured.error, undefined, 'Captura da resposta pública foi concluída antes da navegação.');
    assert.equal(/accessToken|refreshToken|password_hash|eyJ[A-Za-z0-9_-]+\./.test(captured.body), false, 'Resposta pública não contém credenciais.');
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.reload();
  await page.getByRole('heading', { name: 'Entrar na plataforma' }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: catálogos públicos, 12 aulas e APIs bloqueadas para visitantes, confirmação/login com retorno seguro, segundo fator administrativo, dashboard com filtro de período, gestão de contas, recuperação de senha, execução autenticada, separação LEARNER/ADMIN, atualização imediata de papéis, avanço sequencial/quiz no servidor/progresso em outro dispositivo, CSRF/origem, refresh concorrente/automático, logout, dados sem JWT e layout móvel.');
} catch (error) {
  // Erros do teste são asserções; não imprimir respostas de autenticação ou ambientes completos.
  console.error('Teste HTTP/navegador falhou:', error.message);
  for (const name of ['backend-http.log', 'frontend-http.log']) {
    const log = await readFile(path.join(temporary, name), 'utf8').catch(() => '');
    console.error(name, log.split('\n').slice(-14).join('\n'));
  }
  process.exitCode = 1;
} finally {
  await browser?.close();
  for (const child of children.reverse()) { try { process.kill(-child.pid, 'SIGTERM'); } catch {} }
  await db.end(); await new Promise(r => smtp.close(r));
}
