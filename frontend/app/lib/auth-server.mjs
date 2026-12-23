import 'server-only';
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { cookies } from 'next/headers';
import { randomToken, digest, equalTokens, seal, unseal } from './auth-crypto.mjs';

const { Pool } = pg;
let pool;
const production = () => process.env.NODE_ENV === 'production' && process.env.AUTH_COOKIE_SECURE !== 'false';
const sessionName = () => production() ? '__Host-nara_session' : 'nara_session_dev';
const csrfName = () => production() ? '__Host-nara_csrf' : 'nara_csrf_dev';
const adminLoginName = () => production() ? '__Host-nara_admin_login' : 'nara_admin_login_dev';
const options = () => ({ httpOnly: true, secure: production(), sameSite: 'lax', path: '/' });
const validOpaque = v => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v);

export class WebAuthError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
/** Lê segredos somente no servidor. Arquivos montados evitam incluí-los em imagens e bundles. */
function secret(name) {
  const value = process.env[`${name}_FILE`] ? readFileSync(process.env[`${name}_FILE`], 'utf8').trim() : process.env[name];
  if (!value) throw new Error(`Configure ${name} ou ${name}_FILE.`);
  return value;
}
function settings() {
  if (process.env.NARA_AUTH_ENABLED !== 'true') throw new WebAuthError(503, 'AUTH_DISABLED', 'O serviço de contas ainda não está habilitado neste ambiente.');
  const origin = new URL(process.env.APP_ORIGIN || 'http://localhost:3000').origin;
  if (process.env.NODE_ENV === 'production' && process.env.AUTH_ALLOW_HTTP_LOCAL !== 'true' && (!production() || !origin.startsWith('https://'))) {
    throw new Error('Produção exige APP_ORIGIN HTTPS e cookie Secure.');
  }
  const key = Buffer.from(secret('WEB_SESSION_KEY'), 'base64');
  if (key.length !== 32) throw new Error('WEB_SESSION_KEY deve conter 32 bytes em Base64.');
  const bffSecret = secret('BFF_INTERNAL_SECRET');
  if (bffSecret.length < 32) throw new Error('BFF_INTERNAL_SECRET exige pelo menos 32 caracteres aleatórios.');
  return { origin, key, bffSecret, backend: process.env.SPRING_API_URL || 'http://127.0.0.1:8080' };
}
function database() {
  if (!pool) pool = new Pool({ connectionString: secret('BFF_DATABASE_URL'), max: 10, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000 });
  return pool;
}
/** Restringe o navegador à origem configurada; não confia em Host/X-Forwarded-Host recebidos. */
function checkOrigin(request, required) {
  const expected = settings().origin;
  const origin = request.headers.get('origin');
  if ((required && origin !== expected) || (origin && origin !== expected) || request.headers.get('sec-fetch-site') === 'cross-site') {
    throw new WebAuthError(403, 'INVALID_ORIGIN', 'Origem da requisição não permitida.');
  }
}
export async function csrf(request) {
  checkOrigin(request, false);
  const jar = await cookies();
  let value = jar.get(csrfName())?.value;
  if (!validOpaque(value)) { value = randomToken(); jar.set(csrfName(), value, { ...options(), maxAge: 3600 }); }
  return { csrfToken: value };
}
export async function validateMutation(request) {
  checkOrigin(request, true);
  const jar = await cookies();
  if (!equalTokens(jar.get(csrfName())?.value, request.headers.get('x-csrf-token'))) {
    throw new WebAuthError(403, 'INVALID_CSRF', 'Atualize a página e tente novamente.');
  }
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    throw new WebAuthError(415, 'JSON_REQUIRED', 'Envie os dados em JSON.');
  }
}
/** Limita o corpo antes de analisar JSON, inclusive quando Content-Length está ausente. */
export async function readJson(request) {
  if (Number(request.headers.get('content-length')) > 16384) throw new WebAuthError(413, 'TOO_LARGE', 'Requisição muito grande.');
  const reader = request.body?.getReader();
  if (!reader) return {};
  const chunks = []; let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > 16384) { await reader.cancel(); throw new WebAuthError(413, 'TOO_LARGE', 'Requisição muito grande.'); }
    chunks.push(Buffer.from(value));
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error();
    return value;
  } catch { throw new WebAuthError(400, 'INVALID_INPUT', 'JSON inválido.'); }
}
/** Só aceita ações fixas, não encaminha cabeçalhos do navegador e nunca segue redirecionamentos. */
async function internal(action, body, accessToken) {
  const s = settings();
  const response = await fetch(`${s.backend}/internal/auth/${action}`, {
    method: action === 'me' ? 'GET' : 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/json', 'X-Nara-Bff': s.bffSecret, ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
    ...(action === 'me' ? {} : { body: JSON.stringify(body || {}) })
  });
  const data = await response.json();
  if (!response.ok) throw new WebAuthError(response.status, data.code || 'AUTH_ERROR', data.message || 'Não foi possível concluir a operação.');
  return data;
}
function publicUser(data) { return { id: data.id, name: data.name, email: data.email, roles: data.roles }; }
/** Administrador recebe apenas um pedido temporário em cookie HttpOnly; a sessão depende do código por e-mail. */
export async function login(body) {
  const result = await internal('login', body);
  if (!result.mfaRequired) return startSession(result);
  await keepAdminTicket(result.ticket);
  return { mfaRequired: true };
}
async function keepAdminTicket(ticket) { (await cookies()).set(adminLoginName(), ticket, { ...options(), maxAge: 600 }); }
async function adminTicket() {
  const ticket = (await cookies()).get(adminLoginName())?.value;
  if (!validOpaque(ticket)) throw new WebAuthError(401, 'ADMIN_LOGIN_EXPIRED', 'O pedido de acesso expirou. Entre novamente.');
  return ticket;
}
export async function verifyAdminLogin(body) {
  return startSession(await internal('verify-admin-login', { ticket: await adminTicket(), code: body.code }));
}
export async function resendAdminCode() {
  const ticket = await adminTicket();
  const data = await internal('resend-admin-code', { ticket });
  await keepAdminTicket(ticket); // O novo código renova o prazo do mesmo pedido.
  return { message: data.message };
}
async function startSession(credentials) {
  const jar = await cookies();
  const id = randomToken(); const hash = digest(id);
  await database().query('INSERT INTO web_sessions(id_hash,credentials,expires_at) VALUES ($1,$2,$3)', [hash, seal(credentials, settings().key, hash), credentials.expiresAt]);
  const old = jar.get(sessionName())?.value;
  if (validOpaque(old)) {
    // Revoga a credencial anterior em vez de deixar uma sessão trocada utilizável.
    await withSession(async c => { await internal('logout', {}, c.accessToken); }).catch(e => { if (!(e instanceof WebAuthError && e.status === 401)) throw e; });
    await database().query('DELETE FROM web_sessions WHERE id_hash=$1', [digest(old)]);
  }
  jar.set(sessionName(), id, { ...options(), expires: new Date(credentials.expiresAt) });
  jar.set(csrfName(), randomToken(), { ...options(), maxAge: 3600 });
  jar.set(adminLoginName(), '', { ...options(), maxAge: 0 });
  return { user: publicUser(credentials.user) };
}
/**
 * FOR UPDATE coordena renovação em todas as instâncias do BFF. Uma falha ambígua
 * durante refresh encerra a sessão local: o refresh antigo nunca é tentado novamente.
 */
async function withSession(operation, forceRefresh = false) {
  settings();
  const id = (await cookies()).get(sessionName())?.value;
  if (!validOpaque(id)) throw new WebAuthError(401, 'UNAUTHORIZED', 'Entre na sua conta para continuar.');
  const hash = digest(id); const client = await database().connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT credentials,expires_at FROM web_sessions WHERE id_hash=$1 FOR UPDATE', [hash]);
    if (!rows.length || new Date(rows[0].expires_at).getTime() <= Date.now()) throw new WebAuthError(401, 'UNAUTHORIZED', 'Sessão expirada. Entre novamente.');
    let c;
    try { c = unseal(rows[0].credentials, settings().key, hash); }
    catch { throw new WebAuthError(401, 'UNAUTHORIZED', 'Sessão inválida. Entre novamente.'); }
    if (forceRefresh || new Date(c.accessExpiresAt).getTime() < Date.now() + 30000) {
      try { c = await internal('refresh', { refreshToken: c.refreshToken }); }
      catch (e) {
        await client.query('DELETE FROM web_sessions WHERE id_hash=$1', [hash]);
        await client.query('COMMIT'); throw e;
      }
      await client.query('UPDATE web_sessions SET credentials=$1 WHERE id_hash=$2', [seal(c, settings().key, hash), hash]);
    }
    const result = await operation(c);
    await client.query('COMMIT'); return result;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    if (e instanceof WebAuthError && e.status === 401) await database().query('DELETE FROM web_sessions WHERE id_hash=$1', [hash]);
    throw e;
  } finally { client.release(); }
}
export async function authenticated(action, body) {
  if (action === 'me') return { user: await withSession(async c => publicUser(await internal('me', undefined, c.accessToken))) };
  if (action === 'refresh') return withSession(async c => { await internal('me', undefined, c.accessToken); return { message: 'Sessão renovada.' }; }, true);
  const data = await withSession(async c => internal(action, body, c.accessToken));
  if (['logout', 'logout-all', 'change-password'].includes(action)) await clearSession();
  return { message: data.message };
}
export async function clearSession() {
  const jar = await cookies(); const id = jar.get(sessionName())?.value;
  if (validOpaque(id)) await database().query('DELETE FROM web_sessions WHERE id_hash=$1', [digest(id)]);
  jar.set(sessionName(), '', { ...options(), maxAge: 0 });
  jar.set(csrfName(), '', { ...options(), maxAge: 0 });
}
export async function anonymous(action, body) {
  const data = await internal(action, body);
  return { message: data.message }; // A resposta pública não serializa o objeto recebido inteiro.
}

/** Encaminha uma rota protegida fixa com JWT do servidor; autorização final pertence ao Spring. */
export async function protectedBackend(path, { method = 'GET', body } = {}) {
  const { simulationPaths, protectedStatePaths, learningRouteAllowed } = await import('./access-policy.mjs');
  const allowed = (method === 'POST' && simulationPaths.has(path.replace(/^\/api\//, '')))
    || (method === 'GET' && protectedStatePaths.has(path.replace(/^\/api\//, '')))
    || (method === 'GET' && path === '/internal/admin/access') || learningRouteAllowed(path, method);
  if (!allowed) throw new WebAuthError(404, 'NOT_FOUND', 'Rota não encontrada.');
  return withSession(async c => {
    const response = await fetch(`${settings().backend}${path}`, {
      method, body, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${c.accessToken}` },
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000)
    });
    if (response.status === 401) throw new WebAuthError(401, 'UNAUTHORIZED', 'Sua sessão expirou. Entre novamente.');
    return response;
  });
}
