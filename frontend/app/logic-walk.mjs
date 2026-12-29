/** Passo das aulas de Lógica: a pessoa anda entre dois pontos do piso, medidos em porcentagem da sala. */
const speed = .12; // unidades da arte por milissegundo
const step = 46; // distância entre um apoio e outro

const distance = (scene, from, to) => Math.hypot((to.x - from.x) * scene.width, (to.y - from.y) * scene.height) / 100;

/** Tempo da caminhada em velocidade 1×. */
export const walkTime = (scene, from, to) => distance(scene, from, to) / (speed * (scene.pace || 1));

/** Posição e passada em um instante. Fica parada durante delay e depois da chegada; done só vale na chegada. */
export function walkFrame(scene, from, to, elapsed, delay = 0) {
  const total = walkTime(scene, from, to), time = elapsed - delay;
  if (!total || time >= total) return { ...to, stride: 0, moving: false, done: true };
  if (time <= 0) return { ...from, stride: 0, moving: false, done: false };
  const part = time / total, walked = distance(scene, from, to) * part;
  // Os primeiros e os últimos passos são menores, para as pernas não pararem abertas.
  const reach = Math.min(1, walked / step, (distance(scene, from, to) - walked) / step);
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part, stride: Math.sin(walked * Math.PI / step) * reach, moving: true, done: false };
}

/**
 * Caminhos da aula 5: compara as pessoas de duas etapas e devolve quem anda, de onde e para onde.
 * Sem etapa anterior, todos já estão no lugar. Quem chega entra pela porta, um de cada vez; quem não foi chamado volta por ela na troca de parte.
 */
export function crowdPaths(places, people, before) {
  const known = new Map((before || []).filter(p => p.place !== 'exit').map(p => [p.person, p]));
  const here = new Set(people.map(p => p.person)), left = [...known.values()].filter(p => !here.has(p.person)).map(p => ({ ...p, place: 'exit', to: 'door' }));
  let arriving = 0, leaving = 0;
  return [...people, ...left].map(p => {
    const old = known.get(p.person), from = old ? old.place : before ? 'door' : p.place;
    const delay = !old && before ? 700 * arriving++ : p.place === 'exit' && !p.to ? 600 * leaving++ : 0;
    return { person: p.person, from: places[from], to: places[p.to || p.place], place: p.place, delay, badge: p.badge ?? null, receiving: p.badge != null && old?.badge == null && Boolean(before), arrives: from === 'door', leaves: p.place === 'exit' };
  });
}
