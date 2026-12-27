import { protectedBackend, validateMutation, readJson, WebAuthError } from '../../../../lib/auth-server.mjs';
import { adminRouteAllowed } from '../../../../lib/access-policy.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/** Ações administrativas: origem e CSRF aqui; papel, segundo fator, senha e auditoria no Spring. */
export async function POST(request, context) {
  const path = `/internal/admin/accounts/${(await context.params).path.join('/')}`;
  const headers = { 'Cache-Control': 'no-store', Vary: 'Cookie, Origin' };
  if (!adminRouteAllowed(path, 'POST')) return Response.json({ code: 'NOT_FOUND', message: 'Operação não encontrada.' }, { status: 404, headers });
  try {
    await validateMutation(request);
    const response = await protectedBackend(path, { method: 'POST', body: JSON.stringify(await readJson(request)) });
    return Response.json(await response.json(), { status: response.status, headers });
  } catch (error) {
    const known = error instanceof WebAuthError;
    return Response.json({ code: known ? error.code : 'SERVICE_UNAVAILABLE', message: known ? error.message : 'Não foi possível confirmar o resultado. Atualize a página antes de tentar novamente.' }, { status: known ? error.status : 503, headers });
  }
}
