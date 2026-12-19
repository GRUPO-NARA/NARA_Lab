import 'server-only';
import { redirect } from 'next/navigation';
import { authenticated, protectedBackend, WebAuthError } from './auth-server.mjs';
import { safeReturnPath, canLearn, isAdmin } from './access-policy.mjs';

/** Executada no servidor em cada página de aula: cookie presente sozinho não comprova acesso. */
export async function requirePageAccess(path, admin = false) {
  let user;
  try { user = (await authenticated('me')).user; }
  catch (error) {
    if (error instanceof WebAuthError && error.status === 401) redirect(`/conta?next=${encodeURIComponent(safeReturnPath(path) || '/modulos/backend')}`);
    if (error instanceof WebAuthError && error.status === 403) redirect('/acesso-negado');
    // Contas desabilitadas ou indisponíveis nunca tornam a aula pública.
    redirect('/acesso-indisponivel');
  }
  if (admin ? !isAdmin(user) : !canLearn(user)) redirect('/acesso-negado');
  if (admin) {
    let response;
    try { response = await protectedBackend('/internal/admin/access'); }
    catch (error) {
      if (error instanceof WebAuthError && error.status === 401) redirect('/conta?next=%2Fadmin');
      redirect('/acesso-indisponivel');
    }
    if (response.status === 403) redirect('/acesso-negado');
    if (!response.ok) redirect('/acesso-indisponivel');
  }
  return user;
}
