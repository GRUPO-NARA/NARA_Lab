import { highlight } from './logic-model.mjs';

/** Código com a linha atual destacada. Serve à simulação e à Teoria; blank ocupa o lugar de ____ na linha atual. */
export default function LogicCode({ lines, current, note, blank, label = 'Código em Python' }) {
  return <ol className="logic-code" aria-label={label}>{lines.map((line, index) => <li key={index} className={current === index + 1 ? 'is-current' : ''} aria-current={current === index + 1 ? 'step' : undefined}>
    <code>{highlight(blank && current === index + 1 ? line.replace('____', '') : line).map((part, i) => part.kind === 'plain' ? part.text : <span key={i} className={`is-${part.kind}`}>{part.text}</span>)}</code>
    {current === index + 1 && blank}
    {current === index + 1 && note && <small>{note}</small>}
  </li>)}</ol>;
}
