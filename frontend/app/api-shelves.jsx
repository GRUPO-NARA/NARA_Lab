import LogicRoom, { RoomLayer } from './logic-room';
import LogicWalker from './logic-walker';
import { RoutePlate, walk } from './api-library';
import { drawBlock, drawSign, trace } from './logic-boxes.mjs';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.shelves, { width, height, matrix } = scene.panel;
const books = [{ lines: ['Dom', 'Casmurro'], author: 'Machado', color: '#b8493c' }, { lines: ['O', 'Quinze'], author: 'Rachel', color: '#2b6cb5' }, { lines: ['Quincas', 'Borba'], author: 'Machado', color: '#7a4ca3' }];
const start = { route: null, looking: null, found: [], people: [{ person: 'visitor', place: 'home', carry: null }, { person: 'clerk', place: 'desk', carry: null }], display: ['Parâmetros', '3 livros'] };
const spots = { home: 'longe do balcão', counter: 'no balcão', desk: 'no balcão', b1: 'diante do livro 1', b2: 'diante do livro 2', b3: 'diante do livro 3' };
const nothing = state => state.display[1] === 'nenhum livro' || state.result === 'nenhum livro';

/** Livros de frente. O livro conferido ganha contorno amarelo; os escolhidos, verde; com dimmed, os outros se apagam. Sem livro, o lugar aparece tracejado. */
export function drawBooks(ctx, scene, books, { looking, found, dimmed }) {
  scene.books.forEach((area, index) => {
    if (!books[index]) { ctx.save(); trace(ctx, scene, area.front); ctx.setLineDash([16, 12]); ctx.strokeStyle = '#ffe2a6'; ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); return; }
    const { lines, author, color } = books[index], id = index + 1, chosen = found.includes(id), { width: w } = scene.cover, size = Math.min(29, w * .2);
    ctx.save(); ctx.globalAlpha = dimmed && !chosen ? .42 : 1;
    drawBlock(ctx, scene, area, color); ctx.save(); ctx.transform(...area.cover); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    lines.forEach((text, row) => { ctx.font = `700 ${size}px Arial, Helvetica, sans-serif`; ctx.fillText(text, w / 2, (lines.length > 1 ? 24 : 42) + row * 31); });
    ctx.fillStyle = '#ffe2a6'; ctx.font = `700 ${Math.min(25, w * .18)}px Arial, Helvetica, sans-serif`; ctx.fillText(author, w / 2, 95); ctx.restore();
    drawSign(ctx, area.tag, scene.tag, `id ${id}`, '#f3a400', 24); ctx.restore();
    if (looking === id || chosen) { trace(ctx, scene, area.front); ctx.strokeStyle = chosen ? '#5fd13f' : '#ffc64a'; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.stroke(); }
  });
}

function describe({ route, people, looking, found }, [first, second]) {
  const place = who => spots[people.find(p => p.person === who).place], chosen = found.map(id => books[id - 1].lines.join(' ')).join(' e ');
  return `Estantes da biblioteca. Painel: ${first}; ${second}. Placa do balcão: ${route ? `GET ${route}` : 'sem rota'}. O visitante está ${place('visitor')}. A atendente está ${place('clerk')}.${looking ? ` Ela confere o livro ${looking}.` : ''}${chosen ? ` Em destaque: ${chosen}.` : ''}`;
}

/** Estantes: a atendente é a API e confere os livros na ordem da lista, como o for do código. */
export default function ApiShelves({ state, previous, motion }) {
  const now = state || start, before = previous || now, [first, second] = now.display, failed = /422|não serve|\?$/.test(second) && second !== '?', view = s => ({ looking: s.looking, found: s.found, dimmed: s.found.length > 0 || nothing(s) });
  // O livro só se destaca quando a atendente chega até ele.
  const paint = (ctx, arrived) => drawBooks(ctx, scene, books, view(arrived ? now : before));
  return <LogicRoom scene={scene} waiting={state?.waiting} label={describe(now, now.display)}
    behind={<><LogicWalker scene={scene} people={walk(scene, 'clerk', now.people, previous?.people)} motion={motion} paintBack={paint} /><RoomLayer src={scene.layers.balcao} /><RoutePlate scene={scene} route={now.route} /></>}
    actor={<LogicWalker scene={scene} people={walk(scene, 'visitor', now.people, previous?.people)} motion={motion} />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .3} fontSize={panelFontSize(first, 370, 42)}>{first}</text>
      <text key={`a-${second}`} className={failed || second === 'False' ? 'is-error' : ''} x={width / 2} y={height * .68} fontSize={panelFontSize(second, 370, 46)}>{second}</text>
    </g>
  </LogicRoom>;
}
