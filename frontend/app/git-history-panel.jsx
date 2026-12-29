const labels = { NEW: 'não acompanhado', SAVED: 'guardado', CHANGED: 'mudou', IGNORED: 'ignorado' };

/** Uma versão do arquivo; as linhas diferentes levam o sinal do git diff, para não depender só da cor. */
const Version = ({ title, lines, side, sign, tone }) => <section aria-label={title}><h3>{title}</h3><ol>{lines.map((line, index) => {
  const text = line[side], changed = line.before !== line.after;
  return <li key={index} className={!changed ? '' : text == null ? 'is-gone' : tone}><span>{changed && text != null ? sign : ''}</span><span>{text ?? 'sem esta linha'}</span></li>;
})}</ol></section>;

/** Aula 2 de GitHub: a comparação lado a lado e, abaixo, a pasta, a lista do .gitignore e o histórico. */
export default function GitHistoryPanel({ state }) {
  if (!state) return <div><p>Nada ainda. Aqui você vai ver a comparação, a sua pasta, a lista do .gitignore e o histórico.</p></div>;
  const { files, ignore, history, compare, active } = state;
  return <>
    {compare && <div className="git-compare"><p>As duas versões de <strong>{compare.file}</strong></p><Version title="Antes" lines={compare.lines} side="before" sign="-" tone="is-old" /><Version title="Depois" lines={compare.lines} side="after" sign="+" tone="is-new" /></div>}
    <div className="git-areas">
      <section aria-label="Sua pasta"><h3>1. Sua pasta</h3><ul>{files.map(({ name, status }) => <li key={name} className={`${active.includes(name) ? 'is-active' : ''} ${status === 'IGNORED' ? 'is-ignored-file' : ''}`}><code>{name}</code><small className={`is-${status.toLowerCase()}`}>{labels[status]}</small></li>)}</ul></section>
      <section aria-label="Lista do .gitignore"><h3>2. .gitignore</h3>{ignore.length ? <ul>{ignore.map(line => <li key={line}><code>{line}</code></li>)}</ul> : <p>Ainda não existe</p>}</section>
      <section aria-label="Histórico de commits"><h3>3. Histórico</h3><ol>{[...history].reverse().map(({ id, message }) => <li key={id}><code>{id}</code><strong>{message}</strong></li>)}</ol></section>
    </div>
  </>;
}
