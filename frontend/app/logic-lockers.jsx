import LogicRoom from './logic-room';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';
import { typeNames } from './logic-types.mjs';

const scene = logicScenes.lockers, { width, height } = scene.door, center = width / 2;
const fit = (text, max) => Math.min(max, panelFontSize(text, 88));

/** Armários: cada variável criada ganha etiqueta, valor e tipo; a linha atual acende os armários que ela usa. */
export default function LogicLockers({ state, bubble }) {
  const variables = state?.variables || [], active = state?.active || [];
  const label = variables.length ? `Armários do campus. ${variables.map(v => `${v.name} guarda ${v.value}, tipo ${typeNames[v.type]}`).join('; ')}.` : 'Quatro armários vazios no campus.';
  return <LogicRoom scene={scene} waiting={state?.waiting} bubble={bubble} bubbleSide="right" label={label}>
    {scene.lockers.map(locker => {
      const item = variables.find(v => v.name === locker.name);
      return item && <g key={locker.name} transform={`matrix(${locker.matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
        {active.includes(item.name) && <rect className={`logic-door ${state.error ? 'is-error' : ''}`} x="4" y="4" width={width - 8} height={height - 8} rx="3" />}
        <text className="is-plate" x={center} y="31" fontSize={fit(item.name, 24)}>{item.name}</text>
        <text key={item.value} className="is-value" x={center} y="92" fontSize={fit(item.value, 34)}>{item.value}</text>
        <text className="is-plate" x={center} y="158" fontSize={fit(typeNames[item.type], 21)}>{typeNames[item.type]}</text>
      </g>;
    })}
  </LogicRoom>;
}
