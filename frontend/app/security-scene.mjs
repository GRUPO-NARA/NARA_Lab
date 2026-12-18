import { people } from './room-motion.mjs';
import { bootPathPoint } from './boot-scene.mjs';

export const securityRooms = {
  classroom: { label: 'Sala de aula', door: { x: 480, y: 410 }, inside: { x: 455, y: 625 }, mask: [431, 440, 111, 125] },
  general: { label: 'Laboratório geral', door: { x: 1300, y: 410 }, inside: { x: 1630, y: 680 }, mask: [1258, 439, 124, 126] },
  nara: { label: 'Núcleo de Análise e Recursos Analíticos', door: { x: 400, y: 375 }, inside: { x: 420, y: 260 }, mask: [350, 252, 100, 118] },
  cyber: { label: 'Cibersegurança', door: { x: 880, y: 375 }, inside: { x: 880, y: 260 }, mask: [832, 252, 108, 118] },
  automation: { label: 'Automação e Controle', door: { x: 1380, y: 375 }, inside: { x: 1280, y: 265 }, mask: [1330, 252, 110, 118] },
};
export const securityPoints = { entrance: { x: 885, y: 815 }, reception: { x: 895, y: 720 }, guard: { x: 1168, y: 720 } };
export function securityCast(previous = {}, random = Math.random) {
  const choose = blocked => { const options = people.filter(p => !blocked.includes(p.id)); return options[Math.min(options.length - 1, Math.floor(random() * options.length))]; };
  const person = choose([previous.person?.id]);
  return { person, guard: choose([person.id, previous.guard?.id]) };
}
export function securityTiming(step) {
  const travel = step?.motion === 'walk' ? 2200 : 0;
  return { travel, total: travel + Math.max(4500, 1800 + (step?.dialogue || '').split(/\s+/).filter(Boolean).length * 350) };
}
export const securityDuration = step => securityTiming(step).total;
export function securityFrame(step, elapsed, animate = true) {
  const room = securityRooms[step?.state.policy.target] || securityRooms.general;
  const point = name => name === 'door' ? room.door : name === 'inside' ? room.inside : securityPoints[name] || securityPoints.entrance;
  const { travel } = securityTiming(step);
  const progress = animate && travel ? Math.min(1, Math.max(0, elapsed) / travel) : 1;
  let path = [point(step?.from), point(step?.to)];
  if (step?.action === 'corridor') path = [securityPoints.reception, { x: 850, y: 650 }, { x: 850, y: 550 }, { x: 850, y: 410 }, { x: room.door.x, y: 410 }, room.door];
  if (step?.action === 'enter') path = ['classroom', 'general'].includes(step.state.policy.target)
    ? [room.door, { x: room.door.x, y: 565 }, { x: room.inside.x, y: 565 }, room.inside]
    : [room.door, { x: room.door.x, y: room.inside.y }, room.inside];
  return { person: bootPathPoint(path, progress), progress, speaking: progress === 1 };
}
