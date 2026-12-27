import { typeNames } from './logic-types.mjs';

/** Variáveis guardadas até a etapa atual; destaca as que a linha usa ou altera. */
export default function LogicMemory({ state }) {
  if (!state?.variables.length) return <div><p>Nada ainda. Cada linha com o sinal de igual guarda um valor aqui.</p></div>;
  return <ul className="logic-variables">{state.variables.map(item => <li key={item.name} className={state.active.includes(item.name) ? 'is-active' : ''}>
    <code key={item.value} className="is-filled">{item.name} = {item.value}</code><span>{typeNames[item.type]} <small>({item.type})</small></span></li>)}</ul>;
}
