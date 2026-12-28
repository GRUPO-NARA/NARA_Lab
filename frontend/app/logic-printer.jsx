import LogicRoom from './logic-room';
import LogicWalker from './logic-walker';
import { crowdPaths } from './logic-walk.mjs';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.printer, { places, light, tiles } = scene, { width, height, matrix } = scene.panel;
const crew = ['ana-elisa', 'carlos-vinicius', 'pedro-mary', 'gilberto'];
const start = [0, 1, 2, 3].map(person => ({ person, place: `p${person}`, badge: null }));

/** Descreve a sala para leitores de tela: quem espera e quem está recebendo o crachá. */
function describe(people, [first, second]) {
  const waiting = people.filter(p => /^p\d$/.test(p.place)).length, served = people.find(p => p.place === 'printer');
  return `Sala da impressora. Painel: ${first}; ${second}. ${waiting === 1 ? '1 pessoa espera' : `${waiting || 'Nenhuma'} ${waiting ? 'pessoas esperam' : 'pessoa espera'}`}.${served ? ` Uma pessoa recebe o crachá ${served.badge}.` : ''}`;
}

/** Sala da impressora: o painel mostra o range ou a pergunta do while; os números do chão, quem o for chama. */
export default function LogicPrinter({ state, previous, motion }) {
  const display = state?.display || ['Crachás', 'do campus'], [first, second] = display, people = state?.people || start, part = state?.part || 1;
  const called = part === 1 && Number(state?.variables.find(v => v.name === 'numero')?.value ?? -1), printing = people.some(p => p.place === 'printer');
  const paths = crowdPaths(places, people, state && previous?.people).map(walk => ({ ...walk, person: crew[walk.person] }));
  return <LogicRoom scene={scene} waiting={state?.waiting} label={describe(people, display)} actor={<LogicWalker scene={scene} people={paths} motion={motion} />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .34} fontSize={panelFontSize(first, 320, 42)}>{first}</text>
      <text key={`a-${second}`} className={state?.error || second === 'False' ? 'is-error' : ''} x={width / 2} y={height * .72} fontSize={panelFontSize(second, 320, 50)}>{second}</text>
    </g>
    <ellipse className={`logic-light ${state?.error ? 'is-denied' : printing ? 'is-checking' : state ? 'is-open' : ''}`} cx={light.x * scene.width / 100} cy={light.y * scene.height / 100} rx="17" ry="11" />
    {part === 1 && tiles.matrix.map((tile, n) => <g key={n} className={`logic-tile ${n === called ? 'is-called' : ''}`} transform={`matrix(${tile.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <rect width={tiles.width} height={tiles.height} rx="7" /><text className="is-plate" x={tiles.width / 2} y={tiles.height / 2 + 1} fontSize="30">{n}</text></g>)}
  </LogicRoom>;
}
