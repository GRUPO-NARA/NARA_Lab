import { protectedBackend, validateMutation, readJson, WebAuthError } from '../../../lib/auth-server.mjs';
import { learningRouteAllowed } from '../../../lib/access-policy.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/** BFF do aprendizado: sessão opaca/CSRF no browser, Bearer e identidade somente no servidor. */
async function handle(request, context) {
  const params = await context.params;
  const path = `/api/learning${params.path?.length ? '/' + params.path.join('/') : ''}`;
  const headers = { 'Cache-Control': 'no-store', Vary: 'Cookie, Origin' };
  if (!learningRouteAllowed(path, request.method)) return Response.json({ code: 'NOT_FOUND', message: 'Operação não encontrada.' }, { status: 404, headers });
  try {
    let body;
    if (request.method === 'POST') { await validateMutation(request); body = JSON.stringify(await readJson(request)); }
    const response = await protectedBackend(path, { method: request.method, body });
    const data = await response.json();
    return Response.json(data, { status: response.status, headers });
  } catch (error) {
    return Response.json({ code: error instanceof WebAuthError ? error.code : 'LEARNING_UNAVAILABLE', message: error instanceof WebAuthError ? error.message : 'Não foi possível acessar seu progresso. Tente novamente.' }, { status: error instanceof WebAuthError ? error.status : 503, headers });
  }
}
export const GET = handle;
export const POST = handle;
