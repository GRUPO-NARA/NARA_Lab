import LogicRoom from './logic-room';
import { panelFontSize } from './logic-model.mjs';
import { logicScenes } from './logic-scenes.mjs';

const scene = logicScenes.cafeteria, { width, height, matrix } = scene.panel;

/** Cantina: o painel do caixa mostra a conta como na escola e, embaixo, o resultado. */
export default function LogicCafeteria({ state, bubble }) {
  const [account, result] = state?.display || ['Cantina', 'Faça seu pedido'];
  return <LogicRoom scene={scene} waiting={state?.waiting} bubble={bubble} label={`Caixa da cantina. Suco 5 reais, pastel 8 reais. Painel: ${account}; ${result}.`}>
    <g transform={`matrix(${matrix.join(' ')})`} textAnchor="middle" dominantBaseline="central">
      <text key={`a-${account}`} className="is-value" x={width / 2} y={height * .32} fontSize={panelFontSize(account, 380, 40)}>{account}</text>
      <text key={`r-${result}`} className={state?.error ? 'is-error' : ''} x={width / 2} y={height * .72} fontSize={panelFontSize(result, 380, 52)}>{result}</text>
    </g>
  </LogicRoom>;
}
