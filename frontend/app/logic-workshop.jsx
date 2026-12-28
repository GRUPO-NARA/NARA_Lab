import LogicRoom from './logic-room';
import LogicWalker from './logic-walker';
import { crowdPaths } from './logic-walk.mjs';
import { drawBox, drawSign } from './logic-boxes.mjs';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.workshop, { places, light, name: plate } = scene, { width, height, matrix } = scene.panel;
const crew = { caller: 'andre', Ana: 'ana-elisa', Carlos: 'carlos-vinicius', Pedro: 'pedro-fernandes' };
const start = { machine: { name: 'media', inputs: [{ name: 'a', value: null }, { name: 'b', value: null }], result: null, running: false }, people: [{ person: 'caller', place: 'home', carry: null }] };
const colors = { value: '#2f7fd0', standard: '#8d99a6', good: '#4f9a3a', review: '#d9822b' };
const resultColor = text => text === 'recuperação' ? colors.review : colors.good;

/** Valores nas esteiras: as entradas têm o nome do parâmetro; cinza é o valor padrão. O nome da máquina é o da função. */
function drawMachine(ctx, { name, inputs, result }) {
  drawSign(ctx, plate.matrix, plate, name, '#211b14', 32, '#ffc64a');
  inputs.forEach((input, n) => {
    if (input.value != null) drawBox(ctx, scene, scene.inputs[n], input.standard ? colors.standard : colors.value, input.value, 32);
    drawSign(ctx, scene.inputs[n].tag, scene.tag, input.name, '#f3a400', 27);
  });
  if (result != null) drawBox(ctx, scene, scene.result, resultColor(result), result, 32);
}

function describe({ machine, people }, [first, second]) {
  const inputs = machine.inputs.map(i => `${i.name}: ${i.value ?? 'vazia'}${i.standard ? ', valor padrão' : ''}`).join('; '), waiting = people.filter(p => /^q\d$/.test(p.place)).length;
  return `Oficina. Painel: ${first}; ${second}. Máquina ${machine.name}. Entradas: ${inputs}. Saída: ${machine.result ?? 'vazia'}.${waiting ? ` Na fila: ${waiting}.` : ''}`;
}

/** Oficina: a máquina é a função. Na parte 1, André leva os valores e traz a resposta; na parte 2, cada pessoa da turma passa por ela. */
export default function LogicWorkshop({ state, previous, motion }) {
  const now = state || start, display = state?.display || ['Funções', 'da oficina'], [first, second] = display;
  const paths = crowdPaths(places, now.people, state && previous?.people).map(walk => {
    const text = now.people.find(p => p.person === walk.person)?.carry, held = text ? { label: text, color: /^\d+(, \d+)?$/.test(text) ? colors.value : resultColor(text) } : null;
    return { ...walk, person: crew[walk.person], carry: { before: held, after: walk.place === 'in' && now.machine.inputs[0].value != null ? null : held } };
  });
  // Os valores só aparecem na esteira quando a pessoa chega; a resposta sai na hora, e ela vai buscar.
  const old = previous?.machine.name === now.machine.name ? previous.machine : now.machine;
  return <LogicRoom scene={scene} waiting={state?.waiting} label={describe(now, display)} actor={<LogicWalker scene={scene} people={paths} motion={motion} paintBack={(ctx, arrived = true) => drawMachine(ctx, arrived ? now.machine : { ...old, result: now.machine.result })} />}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${first}`} className="is-value" x={width / 2} y={height * .36} fontSize={panelFontSize(first, 320, 42)}>{first}</text>
      <text key={`a-${second}`} className={state?.error || ['False', 'None'].includes(second) ? 'is-error' : ''} x={width / 2} y={height * .74} fontSize={panelFontSize(second, 320, 50)}>{second}</text>
    </g>
    <ellipse className={`logic-light ${state?.error ? 'is-denied' : now.machine.running ? 'is-checking' : now.machine.result != null ? 'is-open' : ''}`} cx={light.x * scene.width / 100} cy={light.y * scene.height / 100} rx="17" ry="11" />
  </LogicRoom>;
}
