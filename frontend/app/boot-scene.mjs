export const bootScene = {
  width: 1774, height: 887,
  background: '/scenarios/boot/lanchonete-corredor.webp',
  seated: '/scenarios/boot/clientes-sentados.webp',
  food: '/scenarios/boot/lanches.webp',
  cooks: '/scenarios/boot/cozinha-costas.webp',
  counter: { x: 800, y: 602 },
  entrance: { x: 1450, y: 770 },
  waiter: { x: 920, y: 594 },
  communication: { x: 1020, y: 582 },
  sizes: { client: 205, waiter: 205, counter: 205, cook: 205, storage: 205 },
  stations: { counter: { x: 590, y: 590 }, cook: { x: 1100, y: 490 }, storage: { x: 1480, y: 520 } },
  customerSeats: { simple: { x: 627, y: 538, size: 210 }, complete: { x: 1142, y: 552, size: 220 } },
  mealPoints: { simple: { x: 715, y: 644 }, complete: { x: 1231, y: 670 } },
  tableFronts: [
    [[622, 617], [706, 599], [779, 617], [773, 652], [704, 674], [626, 657]],
    [[1136, 649], [1216, 622], [1296, 645], [1292, 675], [1215, 699], [1139, 677]],
  ],
};

export const bootRoles = { client: 'Cliente · desenvolvedor', waiter: 'André · Spring · organizador', counter: 'Atendente · Controller', cook: 'Luca Maia · Service', storage: 'Maria Eduarda · Repository' };

export function bootStepTiming(step) {
  // A caminhada tem tempo próprio; a leitura começa somente após a chegada.
  const travel = { arrive: 2400, 'to-kitchen': 800, deliver: 1800 }[step?.motion] || 0;
  const words = (step?.dialogue || '').trim().split(/\s+/).filter(Boolean).length;
  const reading = Math.max(step?.action === 'order' ? 11000 : 4200, 1800 + words * 350);
  return { travel, reading, total: travel + reading };
}

export function bootStepDuration(step) {
  return bootStepTiming(step).total;
}

/** Apenas a entrega desta etapa serve o lanche; revisar etapas anteriores limpa a mesa ativa. */
export function bootTableMeal(which, activeProfile, step, seated, completedTables) {
  if (which === activeProfile) return step?.action === 'delivery' && seated ? step.state.order.food : null;
  const completed = completedTables[which];
  return completed?.startupResult.status === 'READY' ? completed.finalState.order.food : null;
}

/** Distância real dos segmentos: os personagens permanecem nos corredores. */
export function bootPathPoint(path, progress) {
  const lengths = path.slice(1).map((point, i) => Math.hypot(point.x - path[i].x, point.y - path[i].y));
  let distance = Math.max(0, Math.min(1, progress)) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (distance <= lengths[i] || i === lengths.length - 1) {
      const fraction = lengths[i] ? distance / lengths[i] : 0;
      return { x: path[i].x + (path[i + 1].x - path[i].x) * fraction, y: path[i].y + (path[i + 1].y - path[i].y) * fraction };
    }
    distance -= lengths[i];
  }
  return path.at(-1);
}

export function bootPositions(profile, step, elapsed, animate = true) {
  const { travel } = bootStepTiming(step);
  const progress = animate && travel ? Math.min(1, Math.max(0, elapsed) / travel) : 1;
  const seat = bootScene.customerSeats[profile];
  const customerEnd = { x: seat.x, y: seat.y + seat.size };
  let client = bootScene.counter, waiter = bootScene.waiter, seated = false;
  if (!step) client = bootScene.entrance;
  else if (step.motion === 'arrive') client = bootPathPoint([bootScene.entrance, { x: 1450, y: 582 }, { x: 800, y: 582 }, bootScene.counter], progress);
  else if (step.motion === 'deliver') {
    client = bootPathPoint([bootScene.counter, { x: seat.x, y: 575 }, customerEnd], progress);
    waiter = bootPathPoint([bootScene.communication, { x: seat.x + 250, y: 582 }, { x: seat.x + 250, y: seat.y + 180 }], progress);
    seated = progress === 1;
  }
  // O movimento mantém o identificador da API; André comunica o pedido pelo balcão.
  if (step?.motion === 'to-kitchen') waiter = bootPathPoint([bootScene.waiter, bootScene.communication], progress);
  else if (step && !['order', 'receipt', 'delivery'].includes(step.action)) waiter = bootScene.communication;
  return { client, waiter, seated, progress, speaking: progress === 1 };
}
