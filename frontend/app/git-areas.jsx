const labels = { NEW: 'não acompanhado', STAGED: 'preparado', SAVED: 'guardado', CHANGED: 'mudou' };

/** As três áreas do Git. O arquivo continua na pasta mesmo depois de ir para o commit. */
export default function GitAreas({ state }) {
  if (!state) return <div><p>Nada ainda. Aqui você vai ver a sua pasta, o palco e o histórico.</p></div>;
  const { files, history, repository, active } = state, staged = files.filter(f => f.status === 'STAGED');
  return <div className="git-areas">
    <section aria-label="Sua pasta"><h3>1. Sua pasta</h3><ul>{files.map(({ name, status }) => <li key={name} className={active.includes(name) ? 'is-active' : ''}><code>{name}</code><small className={`is-${status.toLowerCase()}`}>{repository ? labels[status] : 'sem Git'}</small></li>)}</ul></section>
    <section aria-label="Palco, arquivos preparados"><h3>2. Palco (preparados)</h3>{staged.length ? <ul>{staged.map(({ name }) => <li key={name}><code>{name}</code></li>)}</ul> : <p>{repository ? 'Vazio' : 'Ainda não existe'}</p>}</section>
    <section aria-label="Histórico de commits"><h3>3. Histórico</h3>{history.length ? <ol>{[...history].reverse().map(({ id, message, files: saved }) => <li key={id}><code>{id}</code><strong>{message}</strong><small>{saved.join(', ')}</small></li>)}</ol> : <p>{repository ? 'Nenhum commit' : 'Ainda não existe'}</p>}</section>
  </div>;
}
