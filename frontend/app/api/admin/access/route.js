import { protectedBackend, WebAuthError } from '../../../lib/auth-server.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/** Verifica ADMIN no backend, sem confiar em cabeçalhos ou papel enviado pelo navegador. */
export async function GET() {
  const headers = { 'Cache-Control': 'no-store', Vary: 'Cookie' };
  try {
    const response = await protectedBackend('/internal/admin/access');
    if (!response.ok) return Response.json({ code: 'FORBIDDEN', message: 'Acesso restrito à administração.' }, { status: response.status, headers });
    return Response.json({ message: 'Acesso administrativo autorizado.', dashboardAvailable: false }, { headers });
  } catch (error) {
    return Response.json({ code: error instanceof WebAuthError ? error.code : 'SERVICE_UNAVAILABLE', message: 'Não foi possível autorizar o acesso administrativo.' }, { status: error instanceof WebAuthError ? error.status : 503, headers });
  }
}
