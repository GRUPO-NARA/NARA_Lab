import LogicRoom from './logic-room';
import LogicWalker from './logic-walker';
import { crowdPaths } from './logic-walk.mjs';
import { panelFontSize } from './logic-model.mjs';
import { drawBox, drawSign } from './logic-boxes.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.review, { width, height, matrix } = scene.panel;
const crew = { you: 'ana-elisa', helper: 'gilberto' };
const columns = { open: 'Aberta', review: 'Em revisão', approved: 'Aprovada', merged: 'Na main' }, order = Object.keys(columns);
const colors = { jogo: '#d9a45a', contador: '#6bb44b' };

const start = { column: 'open', main: ['jogo'], pull: null, display: ['issue', 'pull request'], people: [{ person: 'you', place: 'desk', carry: null }, { person: 'helper', place: 'home', carry: null }] };
const onTable = ({ pull }) => Boolean(pull) && pull.status !== 'merged';

/** A situação da tarefa no quadro, a proposta na mesa e o que já entrou na main. */
function drawReview(ctx, now) {
  drawSign(ctx, scene.rows[order.indexOf(now.column)], scene.row, `#1 · ${columns[now.column]}`, '#ffc94d', 25);
  now.main.forEach((name, index) => drawBox(ctx, scene, scene.slots[index], colors[name], name, 24));
  if (onTable(now)) drawBox(ctx, scene, scene.proposal, now.pull.status === 'conflict' ? '#d9694a' : '#6bb44b', `PR #${now.pull.number}`, 26);
}

function describe(now, [first, second]) {
  return `Sala de revisão. Painel: ${first}; ${second}. No quadro, a tarefa #1 está em ${columns[now.column]}. ${onTable(now) ? `Na mesa, o pull request #${now.pull.number}.` : 'A mesa está vazia.'} Na main: ${now.main.join(' e ')}.`;
}

/** Sala de revisão: a proposta vai do computador à mesa, o colega revisa e, no merge, ela entra na prateleira da main. */
export default function GitReview({ state, previous, motion }) {
  const now = state || start, [first, second] = now.display;
  const paths = crowdPaths(scene.places, now.people, previous?.people).map((walk, index) => {
    const label = now.people[index].carry;
    return { ...walk, person: crew[walk.person], carry: label && { before: { label, color: '#6bb44b' }, after: null } };
  });
  // O que a pessoa leva só aparece no lugar quando ela chega; por isso, quem leva vem primeiro.
  paths.sort((a, b) => Boolean(b.carry) - Boolean(a.carry));
  return <LogicRoom scene={scene} label={describe(now, now.display)} actor={<LogicWalker scene={scene} people={paths} motion={motion} paintBack={(ctx, arrived) => drawReview(ctx, arrived || !previous ? now : previous)} />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .3} fontSize={panelFontSize(first, 350, 42)}>{first}</text>
      <text key={`a-${second}`} x={width / 2} y={height * .68} fontSize={panelFontSize(second, 350, 46)}>{second}</text>
    </g>
  </LogicRoom>;
}
