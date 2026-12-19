import { safeReturnPath } from './access-policy.mjs';

/** Reutiliza CSRF do BFF. Uma sessão vencida leva ao login preservando a aula atual. */
export async function simulationFetch(url, init = {}) {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (method !== 'GET') {
    const prepared = await fetch('/api/auth/csrf', { cache: 'no-store', credentials: 'same-origin' });
    if (!prepared.ok) return prepared;
    headers.set('X-CSRF-Token', (await prepared.json()).csrfToken);
  }
  const response = await fetch(url, { ...init, headers, cache: 'no-store', credentials: 'same-origin' });
  if (response.status === 401) {
    const next = safeReturnPath(window.location.pathname) || '/modulos/backend';
    window.location.assign(`/conta?next=${encodeURIComponent(next)}`);
  }
  if (response.ok && method === 'POST') {
    const data = await response.clone().json().catch(() => null);
    if (data?.learning) window.dispatchEvent(new CustomEvent('nara:learning-run', { detail: data.learning }));
  }
  return response;
}
