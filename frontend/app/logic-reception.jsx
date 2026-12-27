import LogicRoom from './logic-room';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.reception;

/** Recepção: o painel da parede mostra o que o programa escreve. */
export default function LogicReception({ state, bubble }) {
  const text = state?.panel || '';
  return <LogicRoom scene={scene} waiting={state?.waiting} bubble={bubble} label={text ? `Recepção do campus. No painel está escrito: ${text}` : 'Recepção do campus, com o painel apagado.'}>
    <g transform={`matrix(${scene.panel.matrix.join(' ')})`}>
      <text key={text} className={state?.error ? 'is-error' : ''} x={scene.panel.width / 2} y={scene.panel.height / 2} textAnchor="middle" dominantBaseline="central" fontSize={panelFontSize(text)}>{text}</text>
      {state?.waiting && <rect className="logic-cursor" x={scene.panel.width / 2 - 14} y={scene.panel.height - 40} width="28" height="6" />}
    </g>
  </LogicRoom>;
}
