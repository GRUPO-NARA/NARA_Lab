import LogicRoom from './logic-room';
import LogicWalker from './logic-walker';
import { crowdPaths } from './logic-walk.mjs';
import { panelFontSize } from './logic-model.mjs';
import { drawBox, drawSign } from './logic-boxes.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.post, { width, height, matrix } = scene.panel;
const crew = { you: 'pedro-fernandes', friend: 'andre' };
/** Laranja: os commits novos do aluno; verde: o do colega; roxo: a união dos dois trabalhos. */
const colors = { '5f2b8d0': '#f3a400', a81c3e6: '#f3a400', c47d9e2: '#6bb44b', f60a1b9: '#9a6cc4' };
const color = id => colors[id] || '#d9a45a';
const amount = list => list.length === 1 ? '1 commit' : `${list.length || 'nenhum'} commit${list.length ? 's' : ''}`;
const opened = list => list.filter(parcel => !parcel.waiting);

const start = { computer: [], github: [], friend: [], display: ['git push', 'git pull'], people: [{ person: 'you', place: 'desk', carry: null }, { person: 'friend', place: 'home', carry: null }] };

/** Pilha de pacotes de cada lugar e, na prateleira, o que o git fetch baixou e ainda não entrou na pasta. */
function drawPiles(ctx, now) {
  for (const name of ['computer', 'github', 'friend']) {
    const list = opened(now[name]);
    list.forEach(({ id }, index) => drawBox(ctx, scene, scene.piles[name][index], color(id), '', 10));
    drawSign(ctx, scene.counts[name], scene.count, amount(list), '#fff', name === 'github' ? 22 : 20);
  }
  const waiting = now.computer.find(parcel => parcel.waiting);
  if (waiting) drawBox(ctx, scene, scene.shelf, color(waiting.id), '', 10);
}

function describe({ computer, github, friend }, [first, second]) {
  return `Correio. Painel: ${first}; ${second}. No seu computador: ${amount(opened(computer))}.${computer.some(p => p.waiting) ? ' Na prateleira origin/main: 1 commit baixado.' : ''} No GitHub: ${amount(github)}. No computador do colega: ${amount(friend)}.`;
}

/** Correio: cada commit é um pacote. git push leva até a agência; git clone, git fetch e git pull trazem de lá. */
export default function GitPost({ state, previous, motion }) {
  const now = state || start, [first, second] = now.display;
  const paths = crowdPaths(scene.places, now.people, previous?.people).map((walk, index) => {
    const label = now.people[index].carry, news = opened(now.friend).at(-1), mine = opened(now.computer).at(-1);
    // Quem baixa leva o que há de mais novo na agência; quem envia, o que acabou de fazer.
    const tint = walk.place === 'desk' || walk.place === 'shelf' || (walk.person === 'friend' && walk.place === 'window') ? news : mine;
    return { ...walk, person: crew[walk.person], carry: label && { before: { label, color: color(tint?.id) }, after: null } };
  });
  // Os pacotes mudam de lugar quando chega quem os leva; por isso, essa pessoa vem primeiro.
  paths.sort((a, b) => Boolean(b.carry) - Boolean(a.carry));
  return <LogicRoom scene={scene} label={describe(now, now.display)} actor={<LogicWalker scene={scene} people={paths} motion={motion} paintBack={(ctx, arrived) => drawPiles(ctx, arrived || !previous ? now : previous)} />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .3} fontSize={panelFontSize(first, 350, 42)}>{first}</text>
      <text key={`a-${second}`} x={width / 2} y={height * .66} fontSize={panelFontSize(second, 350, 46)}>{second}</text>
    </g>
  </LogicRoom>;
}
