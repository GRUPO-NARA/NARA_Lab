import LogicRoom from './logic-room';
import LogicWalker from './logic-walker';
import { crowdPaths, walkTime } from './logic-walk.mjs';
import { panelFontSize } from './logic-model.mjs';
import { drawBox, drawSign, trace } from './logic-boxes.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.storeroom, { places, slots } = scene, { width, height, matrix } = scene.panel;
const crew = { helper: 'maria-eduarda', client: 'bruno-raphael' };
const colors = { cabo: '#2f7fd0', sensor: '#4f9a3a', placa: '#d9822b', motor: '#8a5bb0' };
const color = name => colors[name] || '#7d8c99';
const start = { part: 1, shelf: ['cabo', 'sensor', 'placa'].map(name => ({ name, count: null })), slot: null, locked: false, people: [{ person: 'helper', place: 'home', carry: 'motor' }] };

function padlock(ctx, points) {
  const [x, y] = ['x', 'y'].map(axis => points.reduce((sum, p) => sum + p[axis], 0) / 4 * scene[axis === 'x' ? 'width' : 'height'] / 100);
  ctx.strokeStyle = '#211b14'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y - 6, 10, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#f3a400'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - 15, y - 6, 30, 23, 4); ctx.fill(); ctx.stroke();
}

/** Caixas da prateleira: a placa mostra a posição na lista e a quantidade no dicionário. */
function drawShelf(ctx, { part, shelf, slot, locked, error }) {
  ctx.lineJoin = 'round';
  slots.forEach((area, n) => {
    const box = shelf[n], marked = slot === n;
    if (box) {
      ctx.globalAlpha = box.count === 0 ? .45 : 1; drawBox(ctx, scene, area, color(box.name), box.name, 26); ctx.globalAlpha = 1;
      if (locked) padlock(ctx, area.top);
    }
    if (marked) { trace(ctx, scene, area.front); ctx.strokeStyle = error || !box ? '#ff5a3c' : '#ffc64a'; ctx.lineWidth = 7; ctx.setLineDash(box ? [] : [14, 10]); ctx.stroke(); ctx.setLineDash([]); }
    if (box) drawSign(ctx, area.plate, scene.plate, String(part === 2 ? box.count : n), part === 2 ? '#fff' : '#f3a400', 30);
  });
}

function describe({ part, shelf, people }, [first, second]) {
  const boxes = shelf.map((box, n) => part === 2 ? `${box.name}: ${box.count}` : `posição ${n}, ${box.name}`).join('; '), client = people.find(p => p.person === 'client');
  const order = !client ? '' : client.place !== 'exit' ? ' Uma pessoa espera no balcão.' : client.carry ? ` A pessoa saiu com ${client.carry}.` : ' A pessoa saiu sem a peça.';
  return `Almoxarifado. Painel: ${first}; ${second}. Prateleira: ${boxes}.${order}`;
}

/** Almoxarifado: Maria Eduarda cuida da prateleira; na parte 2, Bruno Raphael faz o pedido no balcão. */
export default function LogicStoreroom({ state, previous, motion }) {
  const now = state || start, before = previous || now, display = state?.display || ['Peças', 'do laboratório'], [first, second] = display;
  const paths = crowdPaths(places, now.people, state && previous?.people).map(walk => {
    const own = list => list.find(p => p.person === walk.person)?.carry, box = name => name ? { label: name, color: color(name) } : null;
    return { ...walk, person: crew[walk.person], carry: { before: box(previous ? own(before.people) : own(now.people)), after: box(own(now.people)) } };
  });
  // Quem pediu só vai embora depois que a peça chega ao balcão.
  const [helper, client] = paths; if (client?.leaves) client.delay = walkTime(scene, helper.from, helper.to) + 250;
  return <LogicRoom scene={scene} waiting={state?.waiting} label={describe(now, display)} actor={<LogicWalker scene={scene} people={paths} motion={motion} paintBack={(ctx, arrived) => drawShelf(ctx, arrived ? now : { ...before, slot: null, error: null, part: now.part, shelf: before.part === now.part ? before.shelf : now.shelf })} />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .34} fontSize={panelFontSize(first, 320, 42)}>{first}</text>
      <text key={`a-${second}`} className={state?.error || second === 'False' ? 'is-error' : ''} x={width / 2} y={height * .72} fontSize={panelFontSize(second, 320, 50)}>{second}</text>
    </g>
  </LogicRoom>;
}
