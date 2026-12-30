import LogicRoom, { RoomLayer } from './logic-room';
import LogicWalker from './logic-walker';
import { crowdPaths } from './logic-walk.mjs';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.library, { width, height, matrix } = scene.panel;
const crew = { visitor: 'andre', clerk: 'maria-eduarda' };
const start = { open: false, route: null, people: [{ person: 'visitor', place: 'home', carry: null }], display: ['FastAPI', 'primeira API'] };
const spots = { home: 'longe do balcão', counter: 'no balcão', desk: 'no balcão', shelf: 'na estante' };

/** Caminho de uma das pessoas. O pedido é entregue na chegada; a resposta continua nas mãos de quem a levou. */
function walk(who, now, before) {
  const only = list => list?.filter(p => p.person === who);
  return crowdPaths(scene.places, only(now), only(before)).map(path => {
    const label = now.find(p => p.person === who)?.carry, held = label && { label, color: label === 'GET' ? '#2f7fd0' : label === '404' ? '#e2553b' : '#6bb44b' };
    return { ...path, person: crew[who], carry: held && { before: held, after: label === 'GET' ? null : held } };
  });
}

function describe({ open, route, people }, [first, second]) {
  const clerk = people.find(p => p.person === 'clerk'), visitor = people.find(p => p.person === 'visitor');
  return `Biblioteca ${open ? 'aberta' : 'fechada'}. Painel: ${first}; ${second}. Placa do balcão: ${route ? `GET ${route}` : 'sem rota'}. O visitante está ${spots[visitor.place]}. ${clerk ? `A atendente está ${spots[clerk.place]}.` : 'Não há atendente.'}`;
}

/** Biblioteca do NARA: a atendente é a API, o visitante é quem pede, e a placa do balcão mostra a rota que existe. */
export default function ApiLibrary({ state, previous, motion }) {
  const now = state || start, [first, second] = now.display, { plate, sign } = scene, failed = /^404|sem (rota|servidor|endereço)/.test(second), name = now.route || 'sem rota';
  return <LogicRoom scene={scene} label={describe(now, now.display)}
    behind={<><LogicWalker scene={scene} people={walk('clerk', now.people, previous?.people)} motion={motion} /><RoomLayer src={scene.layers.balcao} />
      <svg viewBox={`0 0 ${scene.width} ${scene.height}`} aria-hidden="true"><g transform={`matrix(${plate.matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
        <rect className={`api-plate ${now.route ? 'is-on' : ''}`} width={plate.width} height={plate.height} rx="6" /><text className="is-plate" x={plate.width / 2} y={plate.height * .3} fontSize="22">ROTA</text>
        <text key={name} className="is-plate" x={plate.width / 2} y={plate.height * .68} fontSize={panelFontSize(name, 170, 32)}>{name}</text></g></svg></>}
    actor={<LogicWalker scene={scene} people={walk('visitor', now.people, previous?.people)} motion={motion} />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .3} fontSize={panelFontSize(first, 350, 42)}>{first}</text>
      <text key={`a-${second}`} className={failed ? 'is-error' : ''} x={width / 2} y={height * .68} fontSize={panelFontSize(second, 350, 46)}>{second}</text>
    </g>
    <g transform={`matrix(${sign.matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <rect className={`api-sign ${now.open ? 'is-open' : ''}`} width={sign.width} height={sign.height} rx="5" /><text className="is-value" x={sign.width / 2} y={sign.height / 2} fontSize="20">{now.open ? 'ABERTA' : 'FECHADA'}</text>
    </g>
  </LogicRoom>;
}
