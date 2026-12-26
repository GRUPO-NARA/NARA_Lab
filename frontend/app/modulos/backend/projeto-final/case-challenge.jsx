'use client';

import { Reorder, useDragControls } from 'framer-motion';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import CaseCode, { highlight } from './case-code';
import { assign, moveItem } from './case-model.mjs';

const letters = ['A', 'B', 'C'];
const wasTested = (tested, value) => tested.some(answer => answer[0] === value);

function Choice({ challenge, answer, onChange, tested, disabled }) {
  return <div className="case-options" role="radiogroup" aria-label="Soluções">{challenge.options.map((option, index) => {
    const used = wasTested(tested, index), selected = answer[0] === index;
    return <div key={index} className={`case-option ${selected ? 'is-selected' : ''} ${used ? 'is-tested' : ''}`} onClick={() => !used && !disabled && onChange([index])}>
      <label><input type="radio" name={`case-${challenge.id}`} checked={selected} disabled={disabled || used} onChange={() => onChange([index])} />
        <b>Código {letters[index]}</b>{used && <small>Já testado</small>}</label>
      <CaseCode code={option.code} label={`Código ${letters[index]}`} />
    </div>;
  })}</div>;
}

function Step({ index, value, text, total, disabled, onMove }) {
  const controls = useDragControls();
  return <Reorder.Item value={value} dragListener={false} dragControls={controls} className="case-step" transition={{ duration: .2 }}>
    <span className="case-grip" aria-hidden="true" onPointerDown={event => !disabled && controls.start(event)}><GripVertical size={20} /></span>
    <b>{index + 1}</b><span className="case-step-text">{text}</span>
    <span className="case-step-moves">
      <button type="button" disabled={disabled || index === 0} aria-label={`Subir: ${text}`} onClick={() => onMove(index, index - 1)}><ArrowUp size={18} /></button>
      <button type="button" disabled={disabled || index === total - 1} aria-label={`Descer: ${text}`} onClick={() => onMove(index, index + 1)}><ArrowDown size={18} /></button>
    </span>
  </Reorder.Item>;
}
function Order({ challenge, answer, onChange, disabled }) {
  return <><p className="case-help">Arraste pela alça ou use as setas.</p>
    <Reorder.Group axis="y" values={answer} onReorder={next => !disabled && onChange(next)} className="case-steps" as="ol">
      {answer.map((value, index) => <Step key={value} index={index} value={value} text={challenge.items[value].text} total={answer.length} disabled={disabled} onMove={(from, to) => onChange(moveItem(answer, from, to))} />)}
    </Reorder.Group></>;
}
function Match({ challenge, answer, onChange, disabled }) {
  return <><p className="case-help">Escolha uma resposta para cada situação. Cada uma é usada uma vez.</p>
    <ul className="case-pairs">{challenge.lefts.map((left, index) => <li key={left}><strong id={`left-${index}`}>{left}</strong>
      <div role="group" aria-labelledby={`left-${index}`}>{challenge.rights.map((right, choice) => <button type="button" key={right} disabled={disabled} aria-pressed={answer[index] === choice}
        className={answer.includes(choice) && answer[index] !== choice ? 'is-used' : ''} onClick={() => onChange(assign(answer, index, choice))}>{right}</button>)}</div></li>)}</ul></>;
}
function Line({ challenge, answer, onChange, tested, disabled }) {
  return <><p className="case-help">Toque na linha que causa o problema.</p>
    <ol className="case-lines">{challenge.lines.map((line, index) => {
      const number = index + 1, used = wasTested(tested, number);
      return <li key={number}><button type="button" disabled={disabled || used} aria-pressed={answer[0] === number} onClick={() => onChange([number])}>
        <b>{number}</b><code>{highlight(line)}</code>{used && <small>já testada</small>}</button></li>;
    })}</ol></>;
}
const types = { choice: Choice, order: Order, match: Match, line: Line };
/** Os quatro tipos entregam o mesmo formato: posições exibidas, nunca o gabarito. */
export default function CaseChallenge(props) { const Type = types[props.challenge.type]; return <Type {...props} />; }
