import { backendTrail } from '../../learning-catalog.mjs';

/** Posições na arte horizontal: a trilha sobe pela direita, sem alterar a ordem pedagógica. */
export const mapLandmarks = backendTrail.map((lesson, index) => ({
  ...lesson, x: index < 5 ? [11, 32, 51, 70, 89][index] : [89, 70, 51, 32, 12][index - 5],
  y: index < 5 ? 57 : 12,
}));

/** Só o resumo do servidor concede acesso; visitantes e erros nunca recebem progresso fictício. */
export function checkpointState(lesson, summary, access) {
  if (access === 'guest') return { label: 'Entre para estudar', kind: 'guest', open: false };
  if (!summary) return { label: access === 'error' ? 'Progresso indisponível' : 'Consultando progresso…', kind: 'pending', open: false };
  const module = summary.modules?.find(item => item.id === 'backend');
  const saved = [...(module?.lessons || []), ...(module?.additionalLessons || [])].find(item => item.id === lesson.id);
  if (!saved) return { label: 'Confira sua trilha', kind: 'locked', open: false };
  if (saved.locked) return { label: 'Bloqueada', kind: 'locked', open: false };
  if (summary.preview) return { label: 'Exploração do administrador', kind: 'available', open: true };
  if (saved.state === 'COMPLETED') return { label: 'Concluída · revisar', kind: 'completed', open: true };
  const labels = { QUIZ_READY: 'Quiz disponível', IN_PROGRESS: 'Em andamento', NOT_STARTED: 'Disponível' };
  return { label: labels[saved.state] || 'Disponível', kind: 'available', open: true };
}
