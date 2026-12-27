import { caseMap } from './case-map-layers.mjs';

/** Visitante e atendente de cada sala; a arte e as posições vêm do gerador do mapa. */
const visitors = ['julio-cesar', 'gilberto', 'ana-elisa', 'carlos-vinicius', 'ana-elisa', 'ana-elisa'];
export const scenes = caseMap.scenes.map((scene, index) => ({ ...scene, visitorName: visitors[index] }));

export const stageLabels = { COMPLETED: 'Concluído', CURRENT: 'Em construção', PAUSED: 'Em manutenção', LOCKED: 'Bloqueado', PREVIEW: 'Exploração' };

/** Alas na ordem de desenho, do fundo para a frente. */
export function wings(stages) {
  return stages.map((stage, index) => ({ ...stage, ...caseMap.wings[index], look: stage.state === 'COMPLETED' ? 'built' : ['CURRENT', 'PAUSED'].includes(stage.state) ? 'current' : 'locked' }))
    .sort((a, b) => a.z - b.z);
}

/** Aproxima uma ala sem mostrar área vazia. `ratio` é a altura da janela dividida pela altura do mapa. */
export function focusTransform(focus, scale, ratio = 1) {
  const shift = (value, window) => 100 * scale <= window ? (window - 100 * scale) / 2 : Math.min(0, Math.max(window - 100 * scale, window / 2 - value * scale));
  const point = focus || { x: 50, y: 50 };
  return { scale, x: shift(point.x, 100), y: shift(point.y, 100 * ratio) };
}

/** Uma resposta só pode ser enviada completa e se ainda não foi testada nesta rodada. */
export function readyToSend(challenge, answer, tested = []) {
  if (!challenge || !answer) return false;
  const size = { choice: 1, line: 1, order: challenge.items?.length, match: challenge.lefts?.length }[challenge.type];
  if (answer.length !== size || answer.some(value => !Number.isInteger(value)) || new Set(answer).size !== size) return false;
  return !tested.some(previous => previous.length === size && previous.every((value, index) => value === answer[index]));
}
/** A ordenação começa como foi exibida; os outros tipos começam sem escolha. */
export function initialAnswer(challenge) {
  if (challenge?.type === 'order') return challenge.items.map((_, index) => index);
  return challenge?.type === 'match' ? challenge.lefts.map(() => null) : [];
}
export function moveItem(list, from, to) {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list]; const [item] = next.splice(from, 1); next.splice(to, 0, item); return next;
}
/** Em "ligar", cada resposta pertence a uma situação: escolher de novo libera a anterior. */
export function assign(answer, left, right) { return answer.map((value, index) => index === left ? right : value === right ? null : value); }

export function formatPause(seconds) { return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`; }

/** Mantém um arquivo por nome, sempre na versão mais recente. */
export function mergeFiles(files, added) {
  const map = new Map(files.map(file => [file.file, file])); for (const file of added || []) map.set(file.file, file); return [...map.values()];
}
const layers = ['Inicialização', 'Controller', 'Service', 'Repository', 'Entity', 'DTO', 'Erros', 'Segurança'];
export function groupFiles(files) { return layers.map(layer => ({ layer, files: files.filter(file => file.layer === layer) })).filter(group => group.files.length); }

/** Situação do cartão no mapa de Backend; só o servidor libera o projeto final. */
export function caseEntry(summary, access) {
  if (access === 'guest') return { open: false, label: 'Entre e conclua as 10 aulas para liberar' };
  if (!summary) return { open: false, label: access === 'error' ? 'Progresso indisponível' : 'Consultando progresso…' };
  if (summary.preview) return { open: true, label: 'Exploração do administrador' };
  const module = summary.modules?.find(item => item.id === 'backend');
  return module?.state === 'COMPLETED' ? { open: true, label: 'Liberado' } : { open: false, label: 'Conclua as 10 aulas para liberar' };
}
