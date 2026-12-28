import { typeNames } from './logic-types.mjs';

const List = ({ items, active }) => <ul className="logic-variables">{items.map(item => <li key={item.name} className={`${active.includes(item.name) ? 'is-active' : ''} ${['list', 'dict', 'tuple'].includes(item.type) ? 'is-wide' : ''}`}>
  <code key={item.value} className="is-filled">{item.name} = {item.value}</code><span>{typeNames[item.type]} <small>({item.type})</small></span></li>)}</ul>;

/**
 * Variáveis guardadas até a etapa atual; destaca as que a linha usa ou altera.
 * local traz as variáveis da função em execução, em um quadro que some quando ela termina.
 */
export default function LogicMemory({ state }) {
  if (!state?.variables.length && !state?.local) return <div><p>Nada ainda. Cada linha com o sinal de igual guarda um valor aqui.</p></div>;
  const { variables, local, active } = state;
  return <>
    {local && <div className="logic-local"><p><strong>Dentro da função {local.name}</strong> · some quando ela termina</p><List items={local.variables} active={active} /></div>}
    {variables.length > 0 ? <List items={variables} active={local ? [] : active} /> : <div><p>O programa ainda não guardou nada fora da função.</p></div>}
  </>;
}
