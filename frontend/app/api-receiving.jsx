import LogicRoom, { RoomLayer } from './logic-room';
import LogicWalker from './logic-walker';
import { RoutePlate, walk } from './api-library';
import { drawBooks } from './api-shelves';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.receiving, { width, height, matrix } = scene.panel;
const shelf = [{ lines: ['Dom', 'Casmurro'], author: 'Machado', color: '#b8493c' }, { lines: ['O', 'Quinze'], author: 'Rachel', color: '#2b6cb5' }, { lines: ['Quincas', 'Borba'], author: 'Machado', color: '#7a4ca3' }];
const covers = { 'Vidas Secas': ['Vidas', 'Secas'], 'Capitães da Areia': ['Capitães', 'da Areia'], Iracema: ['Iracema'] };
const start = { route: null, added: null, people: [{ person: 'visitor', place: 'home', carry: null }, { person: 'clerk', place: 'desk', carry: null }], display: ['Receber dados', '3 livros'] };
const spots = { home: 'longe do balcão', counter: 'no balcão', desk: 'no balcão', b4: 'diante da estante' };
const books = ({ added }) => [...shelf, added && { lines: covers[added.title], author: added.author, color: '#2c7a57' }];

function describe({ route, people, added }, [first, second]) {
  const place = who => spots[people.find(p => p.person === who).place];
  return `Recebimento de livros. Painel: ${first}; ${second}. Placa do balcão: ${route || 'sem rota'}. O visitante está ${place('visitor')}. A atendente está ${place('clerk')}. ${added ? `Quatro livros na estante; o último é ${added.title}.` : 'Três livros na estante e um lugar vazio.'}`;
}

/** Recebimento: a atendente é a API; confere a ficha no balcão e só leva o livro à estante quando ela está certa. */
export default function ApiReceiving({ state, previous, motion }) {
  const now = state || start, before = previous || now, [first, second] = now.display;
  // O livro novo só aparece quando a atendente chega à estante.
  const paint = (ctx, arrived) => { const shown = arrived ? now : before; drawBooks(ctx, scene, books(shown), { looking: null, found: shown.added ? [4] : [], dimmed: false }); };
  return <LogicRoom scene={scene} waiting={state?.waiting} label={describe(now, now.display)}
    behind={<><LogicWalker scene={scene} people={walk(scene, 'clerk', now.people, previous?.people)} motion={motion} paintBack={paint} /><RoomLayer src={scene.layers.balcao} /><RoutePlate scene={scene} route={now.route} /></>}
    actor={<LogicWalker scene={scene} people={walk(scene, 'visitor', now.people, previous?.people)} motion={motion} />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .3} fontSize={panelFontSize(first, 370, 42)}>{first}</text>
      <text key={`a-${second}`} className={/^erro|^falta|não serve|envio\?$/.test(second) ? 'is-error' : ''} x={width / 2} y={height * .68} fontSize={panelFontSize(second, 370, 46)}>{second}</text>
    </g>
  </LogicRoom>;
}
