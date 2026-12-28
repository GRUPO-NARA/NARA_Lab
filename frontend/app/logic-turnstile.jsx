import LogicRoom, { RoomLayer } from './logic-room';
import LogicWalker from './logic-walker';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.turnstile, { places, bar, light } = scene, { width, height, matrix } = scene.panel;
const px = point => [point.x * scene.width / 100, point.y * scene.height / 100];
const gates = { closed: 'fechada', checking: 'conferindo o cartão', open: 'aberta', denied: 'fechada, entrada negada' };
const spots = { door: 'na entrada', reader: 'em frente à catraca', back: 'um passo atrás da catraca', recharge: 'na máquina de recarga', inside: 'do lado de dentro' };

function Bar({ points }) {
  const [[x1, y1], [x2, y2]] = points.map(px);
  return <g className="logic-bar"><line x1={x1} y1={y1} x2={x2} y2={y2} /><line x1={x1} y1={y1} x2={x2} y2={y2} /></g>;
}

/** Portaria: o painel mostra a pergunta do if; a luz, a barra e a caminhada mostram o caminho escolhido. */
export default function LogicTurnstile({ state, previous, motion, bubble }) {
  const [question, answer] = state?.display || ['Catraca', 'do campus'], gate = state?.gate || 'closed', place = state?.place || 'door';
  const [cx, cy] = px(light), open = gate === 'open', speaker = bubble?.by === 'clerk' ? scene.clerk : places[place];
  return <LogicRoom scene={scene} waiting={state?.waiting} bubble={bubble?.text || bubble} speaker={speaker} bubbleSide={place === 'inside' || (place === 'recharge' && bubble?.by !== 'clerk') ? 'right' : 'left'}
    label={`Portaria do campus. Painel: ${question}; ${answer}. Catraca ${gates[gate]}. A pessoa está ${spots[place]}.`}
    actor={<LogicWalker scene={scene} people={[{ person: 'pedro-mary', from: places[previous?.place || 'door'], to: places[place], delay: open && previous?.gate !== 'open' ? 350 : 0, flip: place === 'recharge' }]} motion={motion} />}
    front={<><svg viewBox={`0 0 ${scene.width} ${scene.height}`} aria-hidden="true">{!open && <Bar points={bar.closed} />}</svg><RoomLayer src={scene.layers.frente} /></>}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`q-${question}`} className="is-value" x={width / 2} y={height * .34} fontSize={panelFontSize(question, 320, 42)}>{question}</text>
      <text key={`a-${answer}`} className={state?.error || answer === 'False' || gate === 'denied' ? 'is-error' : ''} x={width / 2} y={height * .72} fontSize={panelFontSize(answer, 320, 50)}>{answer}</text>
    </g>
    <ellipse className={`logic-light is-${gate}`} cx={cx} cy={cy} rx="17" ry="11" />
    {open && <Bar points={bar.open} />}
  </LogicRoom>;
}
