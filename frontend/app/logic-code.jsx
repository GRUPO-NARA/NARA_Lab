import { highlight } from './logic-model.mjs';

/** Código com a linha atual destacada. Serve à simulação e à Teoria; blank ocupa o lugar de ____ na linha atual; skipped apaga as linhas que a execução pulou. */
export default function LogicCode({ lines, current, note, blank, skipped = [], label = 'Código em Python' }) {
  return <ol className="logic-code" aria-label={label}>{lines.map((line, index) => <li key={index} className={current === index + 1 ? 'is-current' : skipped.includes(index + 1) ? 'is-skipped' : ''} aria-current={current === index + 1 ? 'step' : undefined}>
    <code>{highlight(blank && current === index + 1 ? line.replace('____', '') : line).map((part, i) => part.kind === 'plain' ? part.text : <span key={i} className={`is-${part.kind}`}>{part.text}</span>)}</code>
    {current === index + 1 && blank}
    {current === index + 1 && note && <small>{note}</small>}
    {skipped.includes(index + 1) && <small>pulada</small>}
  </li>)}</ol>;
}
