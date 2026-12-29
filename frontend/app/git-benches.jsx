import LogicRoom from './logic-room';
import LogicWalker from './logic-walker';
import { crowdPaths } from './logic-walk.mjs';
import { panelFontSize } from './logic-model.mjs';
import { drawBox, drawSign } from './logic-boxes.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.benches, { width, height, matrix } = scene.panel;
const crew = { you: 'maria-eduarda', helper: 'carlos-vinicius' };
/** Laranja: feito na main; verde: feito em dicas; roxo: a combinação das duas. As mesmas cores do painel ao lado. */
const colors = { base: '#d9a45a', main: '#f3a400', dicas: '#6bb44b', both: '#9a6cc4' };
const slots = ['jogo', '1 a 10', 'README', 'aviso'];
const names = list => list.map(piece => piece.name).join(', ');

const start = { branch: 'main', main: [{ name: 'jogo', origin: 'base' }], dicas: null, conflict: false, display: ['git switch', 'git merge'], people: [{ person: 'you', place: 'main', carry: null }, { person: 'helper', place: 'home', carry: null }] };

/** Peças de cada bancada, no encaixe de cada uma; no conflito, a de dicas fica por cima da que já está na main. */
function drawBenches(ctx, now) {
  for (const branch of ['main', 'dicas']) {
    for (const { name, origin } of now[branch] || []) drawBox(ctx, scene, scene.slots[branch][slots.indexOf(name)], colors[origin], name, 24);
    drawSign(ctx, scene.notes[branch], scene.note, now.branch === branch ? 'você está aqui' : now[branch] ? '' : 'livre', now.branch === branch ? '#ffe2a0' : '#fff', 21);
  }
  if (now.conflict) drawBox(ctx, scene, scene.rival, colors.dicas, 'aviso', 24);
}

function describe({ branch, main, dicas, conflict }, [first, second]) {
  return `Duas bancadas. Painel: ${first}; ${second}. Você está na bancada ${branch}. Peças na main: ${names(main)}. ${dicas ? `Peças em dicas: ${names(dicas)}.` : 'A bancada dicas está livre.'}${conflict ? ' Duas peças “aviso” disputam o mesmo encaixe.' : ''}`;
}

/** Duas bancadas, uma por branch: git switch leva a pessoa de uma para a outra; git merge leva a peça até a main. */
export default function GitBenches({ state, previous, motion }) {
  const now = state || start, [first, second] = now.display;
  const paths = crowdPaths(scene.places, now.people, previous?.people).map((walk, index) => {
    const label = now.people[index].carry;
    return { ...walk, person: crew[walk.person], carry: label && { before: { label, color: colors.dicas }, after: null } };
  });
  // A peça só muda de bancada quando chega quem a leva; por isso, essa pessoa vem primeiro.
  paths.sort((a, b) => Boolean(b.carry) - Boolean(a.carry));
  return <LogicRoom scene={scene} label={describe(now, now.display)} actor={<LogicWalker scene={scene} people={paths} motion={motion} paintBack={(ctx, arrived) => drawBenches(ctx, arrived || !previous ? now : previous)} />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .3} fontSize={panelFontSize(first, 350, 42)}>{first}</text>
      <text key={`a-${second}`} x={width / 2} y={height * .68} fontSize={panelFontSize(second, 350, 46)}>{second}</text>
    </g>
  </LogicRoom>;
}
