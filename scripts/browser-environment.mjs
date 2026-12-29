import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createWriteStream } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { generateKeyPairSync, pbkdf2Sync, randomBytes, randomUUID } from 'node:crypto';

/** Spring, BFF e PostgreSQL reais e isolados para as jornadas em Chromium. Execute por test-auth-integration.sh. */
const root = process.cwd(), temporary = process.env.NARA_TEST_TEMP;
if (!temporary || !process.env.NARA_TEST_DATABASE_URL) throw new Error('Execute pelo script test-auth-integration.sh.');
const require = createRequire(path.join(root, 'frontend/package.json'));
export const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '@playwright/test');
const { Pool } = require('pg');
export const db = new Pool({ connectionString: process.env.NARA_TEST_DATABASE_URL });
export const shots = process.env.NARA_SCREENSHOTS; if (shots) await mkdir(shots, { recursive: true });
export const password = 'SenhaTeste123!';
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
const [backendPort, frontendPort] = [await freePort(), await freePort()];
export const origin = `http://localhost:${frontendPort}`;
const internal = randomBytes(32).toString('hex');

/** extra acrescenta variáveis do backend, como o endereço de um GitHub de mentira. */
export async function startServices(extra = {}) {
  const keys = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  await writeFile(path.join(temporary, 'case-private.pem'), keys.privateKey, { mode: 0o600 }); await writeFile(path.join(temporary, 'case-public.pem'), keys.publicKey);
  start('java', ['-jar', 'backend/target/simulador-1.0.0.jar', `--server.port=${backendPort}`], {
    NARA_AUTH_ENABLED: 'true', DATABASE_URL: process.env.NARA_AUTH_TEST_DATABASE_URL, DATABASE_USER: 'nara_test', DATABASE_PASSWORD: 'test-only-database-password',
    JWT_PRIVATE_KEY_FILE: path.join(temporary, 'case-private.pem'), JWT_PUBLIC_KEY_FILE: path.join(temporary, 'case-public.pem'), BFF_INTERNAL_SECRET: internal,
    EMAIL_CHALLENGE_SECRET: randomBytes(32).toString('hex'), SMTP_HOST: '127.0.0.1', SMTP_PORT: '9', SMTP_STARTTLS: 'false', SMTP_ALLOW_INSECURE_LOCAL: 'true', MAIL_FROM: 'test@nara.local', ...extra }, 'case-backend.log');
  start(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(frontendPort)], {
    NARA_AUTH_ENABLED: 'true', APP_ORIGIN: origin, SPRING_API_URL: `http://127.0.0.1:${backendPort}`, BFF_DATABASE_URL: process.env.NARA_TEST_DATABASE_URL, BFF_INTERNAL_SECRET: internal,
    WEB_SESSION_KEY: randomBytes(32).toString('base64'), AUTH_COOKIE_SECURE: 'false', AUTH_ALLOW_HTTP_LOCAL: 'true' }, 'case-frontend.log', path.join(root, 'frontend'));
  await Promise.all([ready(`http://127.0.0.1:${backendPort}/health`), ready(`${origin}/conta`)]);
}
/** Conta confirmada, criada direto no banco temporário. */
export async function createAccount(email, name = 'Aluna teste', role = 'LEARNER') {
  const id = randomUUID(), salt = randomBytes(16);
  const hash = `{pbkdf2-nara-v1}${Buffer.concat([salt, pbkdf2Sync(password, salt, 600000, 32, 'sha1')]).toString('hex')}`;
  await db.query('INSERT INTO users(id,name,email,password_hash,email_verified) VALUES ($1,$2,$3,$4,true)', [id, name, email, hash]);
  await db.query('INSERT INTO user_roles(user_id,role) VALUES ($1,$2)', [id, role]);
  return id;
}
/** Entra pela tela de login a partir de uma página protegida. */
export async function login(browser, url, email, viewport, options = {}) {
  const context = await browser.newContext({ viewport, hasTouch: viewport.width < 700, isMobile: viewport.width < 700, ...options }), page = await context.newPage();
  await page.goto(url); await page.waitForURL('**/conta?next=**');
  await page.getByLabel('E-mail', { exact: true }).first().fill(email); await page.locator('input[type=password]').first().fill(password);
  await page.locator('form button[type=submit]').first().click(); await page.waitForURL(u => !u.pathname.startsWith('/conta')); return page;
}
export async function stopServices() { await db.end(); for (const child of children) try { process.kill(-child.pid, 'SIGTERM'); } catch {} }

/** Traz o botão para a tela e espera a rolagem suave acabar: clicar no meio dela deixaria a página terminar em outro ponto, o que um toque de verdade não faz. */
export async function settle(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise(done => { let last = scrollY, calm = 0; const look = () => { calm = scrollY === last ? calm + 1 : 0; last = scrollY; if (calm > 8) done(); else requestAnimationFrame(look); }; look(); }));
}
