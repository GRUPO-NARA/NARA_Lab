import { apiTrail, gitTrail, logicTrail } from '../../learning-catalog.mjs';

/** Salas previstas de uma parada. As que ainda não estão na trilha publicada aparecem como "Em breve". */
const planned = (art, trail, rooms) => rooms.map(([title, place], index) => ({ position: index + 1, title, place, art: `/scenarios/journey/${art}-${index + 1}.webp`, lesson: trail[index] || null }));
export const logicRooms = planned('sala', logicTrail, [
  ['print e input', 'Recepção'], ['Variáveis e tipos', 'Armários'], ['Operadores aritméticos', 'Cantina'], ['Condicionais', 'Catraca'],
  ['Repetição', 'Impressora de crachás'], ['Estruturas de dados', 'Almoxarifado'], ['Funções', 'Oficina'], ['Orientação a objetos', 'Fábrica de robôs']
]);
export const gitRooms = planned('github', gitTrail, [['Primeiro commit', 'Estúdio de fotos'], ['Histórico e desfazer', 'Arquivo de fotos'], ['Enviar e baixar', 'Correio'], ['Branches e conflitos', 'Duas bancadas'], ['Pull request', 'Sala de revisão']]);
export const apiRooms = planned('fastapi', apiTrail, [['Primeira API', 'Balcão'], ['Parâmetros', 'Estantes'], ['Receber dados', 'Recebimento de livros'], ['API completa', 'Empréstimos'], ['APIs públicas', 'Biblioteca conectada']]);

/** Paradas do mapa. As que têm salas estão abertas; o id é também o da trilha no servidor. */
export const stops = [
  { id: 'logic', title: 'Lógica de Programação', short: 'Lógica', rooms: logicRooms, text: 'Oito aulas em Python. Conclua uma para abrir a próxima.' },
  { id: 'github', title: 'GitHub', short: 'GitHub', rooms: gitRooms, practice: { title: 'Prática', place: 'Seu repositório', art: '/scenarios/journey/github-6.webp', path: '/modulos/github/pratica' },
    text: 'Guarde o histórico dos seus projetos e trabalhe em equipe. São cinco aulas e uma prática no GitHub de verdade. A primeira abre depois de Lógica.' },
  { id: 'fastapi', title: 'FastAPI', short: 'FastAPI', rooms: apiRooms, text: 'Crie um programa que responde a pedidos pela internet, usando Python. São cinco aulas na mesma biblioteca. A primeira abre depois das aulas de GitHub.' },
  { id: 'data', title: 'Dados e projeto final', text: 'Busque dados reais dos 217 municípios do Maranhão e monte um painel com indicadores.' }
];

const labels = { done: 'Concluída', quiz: 'Falta o quiz', current: 'Sua próxima etapa', open: 'Disponível', locked: 'Bloqueada', soon: 'Em breve', guest: 'Entre para estudar', pending: 'Progresso não carregado' };

/** Situação das salas de uma parada. */
function trailState(stop, summary, access) {
  const module = summary?.modules?.find(item => item.id === stop.id);
  // Aulas publicadas depois da conclusão chegam como adicionais; no mapa, contam como as demais.
  const saved = new Map([...(module?.lessons || []), ...(module?.additionalLessons || [])].map(item => [item.id, item]));
  let next = null;
  const rooms = stop.rooms.map(room => {
    const item = room.lesson && saved.get(room.lesson.id);
    let kind = 'locked';
    if (!room.lesson) kind = 'soon';
    else if (access !== 'ready') kind = access === 'guest' ? 'guest' : 'pending';
    else if (summary.preview) kind = 'open';
    else if (item?.state === 'COMPLETED') kind = 'done';
    else if (item && !item.locked && !next) { next = room; kind = item.state === 'QUIZ_READY' ? 'quiz' : 'current'; }
    return { ...room, kind, label: labels[kind], path: ['done', 'quiz', 'current', 'open'].includes(kind) ? room.lesson.path : null };
  });
  const lessons = { done: rooms.filter(room => room.kind === 'done').length, total: rooms.length };
  if (stop.practice) {
    // A prática fecha a parada: só o servidor diz se ela abriu ou se a entrega foi aceita.
    const position = rooms.length + 1, kind = access !== 'ready' ? access === 'guest' ? 'guest' : 'pending' : { PREVIEW: 'open', COMPLETED: 'done', AVAILABLE: next ? 'open' : 'current' }[module?.practice] || 'locked';
    if (kind === 'current') next = { position };
    rooms.push({ ...stop.practice, position, practice: true, kind, label: labels[kind], path: ['done', 'current', 'open'].includes(kind) ? stop.practice.path : null });
  }
  const done = rooms.filter(room => room.kind === 'done').length;
  return { id: stop.id, rooms, done, lessons, next: next && rooms[next.position - 1], here: next?.position || Math.max(1, done), published: rooms.filter(room => room.lesson || room.practice).length };
}

/** Situação das paradas e lugar do personagem. Só o resumo do servidor libera uma aula. */
export function journeyState(summary, access) {
  const trails = stops.filter(stop => stop.rooms).map(stop => trailState(stop, summary, access));
  // O personagem só segue viagem com todas as aulas da parada concluídas.
  const unfinished = trails.findIndex(trail => trail.done < trail.rooms.length), stop = unfinished === -1 ? trails.length : unfinished, trail = trails[stop];
  const waiting = access === 'ready' && !summary.preview && !trail?.next, upToDate = !trail || trail.done === trail.published;
  const other = summary?.activeModule && summary.activeModule.moduleId !== trail?.id ? summary.activeModule.title : '';
  return { trails, stop, next: trail?.next || null, caughtUp: waiting && upToDate, blocked: waiting && !upToDate ? other || 'pausada' : '', other };
}

/** Sorteia outro personagem, diferente do atual. */
export function drawAnother(people, current, random = Math.random) {
  const others = people.filter(person => person.id !== current);
  return others[Math.floor(random() * others.length)].id;
}
