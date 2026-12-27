import { csrf, validateMutation, readJson, login, verifyAdminLogin, resendAdminCode, authenticated, anonymous, WebAuthError, clearSession } from '../../../lib/auth-server.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const anonymousActions = new Set(['register', 'verify-email', 'resend-verification', 'forgot-password', 'reset-password']);
const authenticatedActions = new Set(['refresh', 'logout', 'logout-all', 'change-password']);
const loginActions = { login, 'verify-admin-login': verifyAdminLogin, 'resend-admin-code': resendAdminCode };
function response(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'Pragma': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Vary': 'Cookie, Origin' } });
}
function failure(error) {
  if (error instanceof WebAuthError) return response({ code: error.code, message: error.message }, error.status);
  // Não registrar exceções de fetch/SQL: elas podem conter URLs, corpos ou credenciais.
  return response({ code: 'AUTH_UNAVAILABLE', message: 'O serviço de contas está temporariamente indisponível.' }, 503);
}
/** GETs retornam somente CSRF ou identidade pública; nunca JWT/refresh token. */
export async function GET(request, context) {
  try {
    const { action } = await context.params;
    if (action === 'csrf') return response(await csrf(request));
    if (action === 'me') return response(await authenticated('me'));
    return response({ code: 'NOT_FOUND', message: 'Operação não encontrada.' }, 404);
  } catch (e) { return failure(e); }
}
/** Toda mutação, inclusive login/cadastro, exige origem válida e proteção CSRF. */
export async function POST(request, context) {
  try {
    const { action } = await context.params;
    if (!Object.hasOwn(loginActions, action) && !anonymousActions.has(action) && !authenticatedActions.has(action)) return response({ code: 'NOT_FOUND', message: 'Operação não encontrada.' }, 404);
    await validateMutation(request);
    const body = await readJson(request);
    if (Object.hasOwn(loginActions, action)) return response(await loginActions[action](body), action === 'resend-admin-code' ? 202 : 200);
    if (anonymousActions.has(action)) return response(await anonymous(action, body), ['register', 'resend-verification', 'forgot-password'].includes(action) ? 202 : 200);
    try { return response(await authenticated(action, body)); }
    catch (e) {
      if (action === 'logout' && e instanceof WebAuthError && e.status === 401) { await clearSession(); return response({ message: 'Sessão encerrada.' }); }
      throw e;
    }
  } catch (e) { return failure(e); }
}
