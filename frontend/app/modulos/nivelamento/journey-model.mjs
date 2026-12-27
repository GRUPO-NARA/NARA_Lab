import { logicTrail } from '../../learning-catalog.mjs';

/** As oito aulas previstas de Lógica. As que ainda não estão na trilha publicada aparecem como "Em breve". */
export const logicRooms = [
  ['print e input', 'Recepção'], ['Variáveis e tipos', 'Armários'], ['Operadores aritméticos', 'Cantina'], ['Condicionais', 'Catraca'],
  ['Repetição', 'Impressora de crachás'], ['Estruturas de dados', 'Almoxarifado'], ['Funções', 'Oficina'], ['Orientação a objetos', 'Fábrica de robôs']
].map(([title, place], index) => ({ position: index + 1, title, place, art: `/scenarios/journey/sala-${index + 1}.webp`, lesson: logicTrail[index] || null }));

export const stops = [
  { id: 'logic', title: 'Lógica de Programação' },
  { id: 'github', title: 'GitHub', text: 'Guarde seus projetos, acompanhe cada mudança e entregue trabalhos por link.' },
  { id: 'fastapi', title: 'FastAPI', text: 'Crie um programa que responde a pedidos pela internet, usando Python.' },
  { id: 'data', title: 'Dados e projeto final', text: 'Busque dados reais dos 217 municípios do Maranhão e monte um painel com indicadores.' }
];

const labels = { done: 'Concluída', quiz: 'Falta o quiz', current: 'Sua próxima aula', open: 'Disponível', locked: 'Bloqueada', soon: 'Em breve', guest: 'Entre para estudar', pending: 'Progresso não carregado' };

/** Situação das salas e lugar do personagem. Só o resumo do servidor libera uma aula. */
export function journeyState(summary, access) {
  const module = summary?.modules?.find(item => item.id === 'logic');
  // Aulas publicadas depois da conclusão chegam como adicionais; no mapa, contam como as demais.
  const saved = new Map([...(module?.lessons || []), ...(module?.additionalLessons || [])].map(item => [item.id, item]));
  let next = null;
  const rooms = logicRooms.map(room => {
    const item = room.lesson && saved.get(room.lesson.id);
    let kind = 'locked';
    if (!room.lesson) kind = 'soon';
    else if (access !== 'ready') kind = access === 'guest' ? 'guest' : 'pending';
    else if (summary.preview) kind = 'open';
    else if (item?.state === 'COMPLETED') kind = 'done';
    else if (item && !item.locked && !next) { next = room; kind = item.state === 'QUIZ_READY' ? 'quiz' : 'current'; }
    return { ...room, kind, label: labels[kind], path: ['done', 'quiz', 'current', 'open'].includes(kind) ? room.lesson.path : null };
  });
  const done = rooms.filter(room => room.kind === 'done').length;
  const waiting = access === 'ready' && !summary.preview && !next;
  const other = summary?.activeModule && summary.activeModule.moduleId !== 'logic' ? summary.activeModule.title : '';
  return {
    rooms, done, next: next && rooms[next.position - 1],
    here: next?.position || Math.max(1, done),
    // O personagem só segue viagem quando as oito aulas existirem e estiverem concluídas.
    stop: done === rooms.length ? 1 : 0,
    caughtUp: waiting && done > 0 && done === logicTrail.length && done < rooms.length,
    blocked: waiting && done < logicTrail.length ? other || 'pausada' : '', other
  };
}

/** Sorteia outro personagem, diferente do atual. */
export function drawAnother(people, current, random = Math.random) {
  const others = people.filter(person => person.id !== current);
  return others[Math.floor(random() * others.length)].id;
}
