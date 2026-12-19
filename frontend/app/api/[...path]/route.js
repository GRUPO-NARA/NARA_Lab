import { publicCatalogPaths, protectedStatePaths, simulationPaths } from '../../lib/access-policy.mjs';
import { protectedBackend, validateMutation, WebAuthError } from '../../lib/auth-server.mjs';

/** Catálogos são públicos; executar aulas e consultar seus estados exige sessão real. */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Cookie, Origin' };
async function proxy(request, context) {
  const { path } = await context.params;
  const target = path.join('/'); const method = request.method;
  const catalog = method === 'GET' && publicCatalogPaths.has(target);
  if (!catalog && !(method === 'GET' && protectedStatePaths.has(target)) && !(method === 'POST' && simulationPaths.has(target))) {
    return Response.json({ code: 'NOT_FOUND', message: 'Rota não encontrada.' }, { status: 404, headers });
  }
  try {
    let body;
    if (method === 'POST') {
      await validateMutation(request);
      const reader = request.body?.getReader(); const chunks = []; let size = 0;
      if (reader) while (true) {
        const { done, value } = await reader.read(); if (done) break;
        size += value.length;
        if (size > 262144) { await reader.cancel(); return Response.json({ code: 'TOO_LARGE', message: 'Requisição muito grande.' }, { status: 413, headers }); }
        chunks.push(Buffer.from(value));
      }
      body = Buffer.concat(chunks);
    }
    const response = catalog
      ? await fetch(`${process.env.SPRING_API_URL || 'http://127.0.0.1:8080'}/api/${target}`, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000) })
      : await protectedBackend(`/api/${target}`, { method, body });
    return new Response(await response.text(), { status: response.status, headers });
  } catch (error) {
    if (error instanceof WebAuthError) return Response.json({ code: error.code, message: error.message }, { status: error.status, headers });
    return Response.json({ code: 'SERVICE_UNAVAILABLE', message: 'O serviço de simulações está indisponível.' }, { status: 503, headers });
  }
}
export const GET = proxy;
export const POST = proxy;
