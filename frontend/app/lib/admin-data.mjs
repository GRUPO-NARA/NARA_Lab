import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { protectedBackend, WebAuthError } from './auth-server.mjs';

/** Leitura administrativa no servidor: sessão vencida volta ao login; indisponibilidade retorna null para a página avisar. */
export async function readAdmin(path, page) {
  let response;
  try { response = await protectedBackend(path); }
  catch (error) {
    if (error instanceof WebAuthError && error.status === 401) redirect(`/conta?next=${encodeURIComponent(page)}`);
    if (error instanceof WebAuthError && error.status === 404) notFound();
    return null;
  }
  if (response.status === 404) notFound();
  return response.ok ? response.json() : null;
}
