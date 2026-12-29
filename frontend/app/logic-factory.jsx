import LogicRoom from './logic-room';
import LogicWalker from './logic-walker';
import { crowdPaths } from './logic-walk.mjs';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.factory, { width, height, matrix } = scene.panel;
const attribute = (robot, name) => robot.attributes.find(item => item.name === name)?.value;

function drawTag(ctx, x, y, text, background, half) {
  ctx.fillStyle = background; ctx.strokeStyle = '#211b14'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - half, y - 17, half * 2, 34, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#211b14'; ctx.font = '700 22px Arial, Helvetica, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 1);
}

/** Bateria com o valor do atributo; a parte verde acompanha a carga. */
function drawBattery(ctx, x, y, charge) {
  drawTag(ctx, x, y, '', '#fff', 46); ctx.fillStyle = '#211b14'; ctx.fillRect(x + 47, y - 7, 7, 14);
  ctx.fillStyle = '#9fd08a'; ctx.fillRect(x - 42, y - 13, 84 * charge / 100, 26);
  ctx.fillStyle = '#211b14'; ctx.fillText(charge, x, y + 1);
}

/** Acima do robô: a bateria (parte 1) ou a classe (parte 2) e, em destaque, o nome que aponta para ele. */
const above = (robot, state) => (ctx, x, y) => {
  const charge = attribute(robot, 'bateria'), pointer = state.pointer?.robot === robot.robot && state.pointer.name;
  if (charge) drawBattery(ctx, x, y - 208, Number(charge)); else if (state.part === 2) drawTag(ctx, x, y - 208, robot.kind, '#fff', robot.kind.length * 5.5 + 9);
  if (pointer) drawTag(ctx, x, y - (charge || state.part === 2 ? 248 : 208), pointer, '#ffc64a', 34);
};

function describe({ robots }, [first, second]) {
  const team = robots.map(r => `${r.variable}, da classe ${r.kind}${r.attributes.length ? `, com ${r.attributes.map(a => `${a.name} ${a.value}`).join(' e ')}` : ', ainda sem atributos'}`);
  return `Fábrica de robôs. Painel: ${first}; ${second}. ${team.length ? `Robôs: ${team.join('; ')}.` : 'Nenhum robô criado.'}`;
}

/** Fábrica: cada robô é um objeto. Ele surge quando é criado, vai ao posto quando trabalha e leva os próprios atributos. */
export default function LogicFactory({ state, previous, motion }) {
  const robots = state?.robots || [], display = state?.display || ['Fábrica', 'de robôs'], [first, second] = display;
  // As duas partes criam robôs novos: na troca, os antigos já saíram.
  const people = list => list.map(r => ({ person: r.robot, place: r.place }));
  const paths = crowdPaths(scene.places, people(robots), state && previous ? people(previous.robots) : undefined).map(walk => {
    const robot = robots.find(r => r.robot === walk.person) || previous.robots.find(r => r.robot === walk.person), named = robot.attributes.some(a => a.name === 'nome');
    return { ...walk, person: `robo-${walk.person}${named ? '' : '-novo'}`, above: walk.leaves ? undefined : above(robot, state) };
  });
  return <LogicRoom scene={scene} waiting={state?.waiting} label={describe({ robots }, display)} actor={<LogicWalker scene={scene} people={paths} motion={motion} />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .36} fontSize={panelFontSize(first, 380, 42)}>{first}</text>
      <text key={`a-${second}`} className={state?.error ? 'is-error' : ''} x={width / 2} y={height * .74} fontSize={panelFontSize(second, 380, 50)}>{second}</text>
    </g>
  </LogicRoom>;
}
