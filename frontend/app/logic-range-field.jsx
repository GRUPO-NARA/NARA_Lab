const hints = { fim: 'para antes dele', começo: 'primeiro número', pulo: 'de quanto em quanto' };

/** Troca a quantidade de números aproveitando o que já foi digitado. */
function resize(value, size) {
  const [start, stop, jump] = value.length === 1 ? ['0', value[0], ''] : value;
  return size === 1 ? [stop] : [start, stop, jump ?? ''].slice(0, size);
}

/** O aluno escolhe se o range recebe um, dois ou três números; cada campo diz o que o número significa. */
export default function LogicRangeField({ ref, value, busy, invalid, onChange, onSubmit }) {
  const names = value.length === 1 ? ['fim'] : ['começo', 'fim', 'pulo'].slice(0, value.length);
  return <form className="logic-range" onSubmit={onSubmit} noValidate>
    <fieldset disabled={busy}><legend>Quantos números o range vai receber?</legend>
      <div>{[1, 2, 3].map(size => <button key={size} type="button" aria-pressed={value.length === size} onClick={() => onChange(resize(value, size))}>{size} {size === 1 ? 'número' : 'números'}</button>)}</div></fieldset>
    <div className="logic-range-fields">{names.map((name, index) => <label key={name}><strong>{name}</strong>
      <input ref={index ? undefined : ref} value={value[index]} maxLength={3} inputMode="numeric" autoComplete="off" disabled={busy} aria-label={name} aria-invalid={invalid} aria-describedby={invalid ? 'logic-error' : `logic-range-${index}`} onChange={event => onChange(value.map((old, i) => i === index ? event.target.value : old))} />
      <small id={`logic-range-${index}`}>{hints[name]}</small></label>)}
      <button className="is-send" disabled={busy}>{busy ? 'Enviando…' : 'Executar'}</button></div>
  </form>;
}
