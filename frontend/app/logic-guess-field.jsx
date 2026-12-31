/** Botões de escolha única, grandes o bastante para o dedo; o escolhido aparece na linha do código. */
function Choices({ ref, legend, options, value, onChange }) {
  return <fieldset><legend>{legend}</legend><div>{options.map(option => option.value ? option : { value: option, label: option }).map((option, index) => <button key={option.value} ref={index ? undefined : ref} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>)}</div></fieldset>;
}

/**
 * Completa o código e dá um palpite do resultado antes de executar. O palpite não vai ao servidor nem vale nota:
 * a página só o mostra ao lado do que apareceu. config traz fields e guess; com options são botões (texto ou value e label), sem options, um campo de número; wide abre espaço para uma frase.
 */
export default function LogicGuessField({ ref, config, value, busy, invalid, onChange, onSubmit }) {
  const set = (name, next) => onChange({ ...value, [name]: next });
  const number = (field, target) => <label key={field.name} className={field.wide ? 'is-line is-wide' : 'is-line'}><strong>{field.label}</strong><input ref={target} value={value[field.name]} maxLength={field.maxLength || 4} inputMode={field.mode || 'numeric'} autoComplete="off" placeholder={field.placeholder} disabled={busy} aria-invalid={invalid} aria-describedby={invalid ? 'logic-error' : undefined} onChange={event => set(field.name, event.target.value)} /></label>;
  return <form className="logic-range logic-guess-field" onSubmit={onSubmit} noValidate aria-busy={busy}>
    {config.fields.map((field, index) => field.options
      ? <Choices key={field.name} ref={index ? undefined : ref} legend={field.label} options={field.options} value={value[field.name]} onChange={next => set(field.name, next)} />
      : number(field, index ? undefined : ref))}
    {!config.guess.options ? number({ name: 'guess', label: config.guess.question, mode: 'decimal' }) : <Choices ref={config.fields.length ? undefined : ref} legend={config.guess.question} options={config.guess.options} value={value.guess} onChange={next => set('guess', next)} />}
    <button className="is-send" disabled={busy}>{busy ? 'Enviando…' : 'Executar'}</button>
  </form>;
}
