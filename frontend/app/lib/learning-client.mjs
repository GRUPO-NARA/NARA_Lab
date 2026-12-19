import { simulationFetch } from './simulation-fetch.mjs';

/** Preserva código e detalhes dos conflitos de trilha para confirmação explícita na interface. */
export class LearningApiError extends Error {
  constructor(data, status) { super(data.message || 'Não foi possível salvar seu progresso.'); this.code = data.code; this.details = data.details; this.status = status; }
}
export async function learningRequest(path = '', body, signal) {
  const response = await simulationFetch(`/api/learning${path}`, body === undefined ? { signal } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new LearningApiError(data, response.status);
  return data;
}
