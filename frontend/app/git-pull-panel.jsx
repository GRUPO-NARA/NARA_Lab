/** Os nomes da tela do GitHub, em inglês, com a tradução ao lado. */
const badges = { open: ['Open', 'aberto'], changes: ['Changes requested', 'mudança pedida'], approved: ['Approved', 'aprovado'], conflict: ['Conflicts', 'conflito com a main'], merged: ['Merged', 'unido'] };
const people = { you: 'Você', helper: 'Colega' }, actions = { open: 'abriu com a descrição', changes: 'pediu mudança', commit: 'atualizou', approve: 'aprovou', merge: 'uniu' };
const Badge = ({ kind, children }) => <span className={`git-badge is-${kind}`}>{children}</span>;

/** Aula 5 de GitHub: uma versão simples da página do pull request, com a issue, a conversa e as linhas mudadas. */
export default function GitPullPanel({ state }) {
  if (!state) return <div><p>Nada ainda. Aqui você vai ver a issue e a página do pull request, como no GitHub.</p></div>;
  const { issue, pull, notice } = state;
  return <div className="git-lines git-pull">
    <p className="git-pull-title"><Badge kind={issue.open ? 'open' : 'closed'}>{issue.open ? 'Open · aberta' : 'Closed · fechada'}</Badge> <strong>Issue #{issue.number}</strong> {issue.title}</p>
    {!pull ? <p>Nenhum pull request aberto ainda.</p> : <>
      <p className="git-pull-title"><Badge kind={pull.status}>{badges[pull.status].join(' · ')}</Badge> <strong>Pull request #{pull.number}</strong> {pull.title}</p>
      <p className="git-pull-way"><code>{pull.from}</code> → <code>main</code></p>
      {notice && <p className="git-pull-notice">{notice}</p>}
      <h3>Conversation <small>conversa</small></h3>
      <ol className="git-talk">{pull.talk.map(({ who, kind, text }) => <li key={kind + text} className={`is-${kind}`}><strong>{people[who]}</strong> {actions[kind]}<p>{text}</p></li>)}</ol>
      <h3>Commits <small>{pull.commits.length}</small></h3>
      <ul className="git-commits">{pull.commits.map(({ id, message }) => <li key={id}><code>{id}</code> {message}</li>)}</ul>
      <h3>Files changed <small>arquivos mudados: jogo.py</small></h3>
      <ol className="git-file">{pull.diff.map(({ text, kind, note }) => <li key={text} className={note ? 'is-new' : kind === 'add' ? 'is-dicas' : ''}><code>{kind === 'add' ? '+' : ' '} {text}</code>{note && <small>comentada</small>}</li>)}</ol>
    </>}
  </div>;
}
