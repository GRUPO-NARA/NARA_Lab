const row = 58, lanes = { main: 14, dicas: 38 }, dot = index => index * row + 20;
const origins = { main: 'da main', dicas: 'de dicas', both: 'combinada', new: 'sem commit', marker: 'marca' };

/** Do filho ao pai: na mesma linha, um traço reto; entre as linhas, uma curva perto do ponto de onde a branch saiu ou voltou. */
function link(child, parent, from, to) {
  const [x1, y1, x2, y2] = [lanes[child.lane], dot(from), lanes[parent.lane], dot(to)];
  if (x1 === x2) return `M${x1} ${y1}V${y2}`;
  return child.lane === 'main' ? `M${x1} ${y1}C${x1} ${y1 + 30} ${x2} ${y1 + 14} ${x2} ${y1 + 44}V${y2}` : `M${x1} ${y1}V${y2 - 44}C${x1} ${y2 - 14} ${x2} ${y2 - 30} ${x2} ${y2}`;
}

/** Aula 4 de GitHub: o histórico desenhado em duas linhas, uma por branch, e o jogo.py da branch em que você está. */
export default function GitBranchesPanel({ state }) {
  if (!state) return <div><p>Nada ainda. Aqui você vai ver a linha de cada branch e o conteúdo do jogo.py.</p></div>;
  const { history, file, branch, dicas } = state, position = id => history.findIndex(commit => commit.id === id);
  return <div className="git-lines">
    <p className="git-legend"><span className="is-main">linha main</span><span className="is-dicas">{dicas ? 'linha dicas' : 'commits que vieram de dicas'}</span></p>
    <div className="git-graph">
      <svg width="52" height={history.length * row} aria-hidden="true">
        {history.flatMap((commit, from) => commit.parents.map(id => <path key={`${commit.id}-${id}`} className={`is-${commit.lane === 'main' ? history[position(id)].lane : commit.lane}`} d={link(commit, history[position(id)], from, position(id))} />))}
        {history.map((commit, index) => <circle key={commit.id} className={`is-${commit.lane}`} cx={lanes[commit.lane]} cy={dot(index)} r="8" />)}
      </svg>
      <ol aria-label="Commits, do mais novo ao mais antigo">{history.map(({ id, message, branches }) => <li key={id} style={{ height: row }}>
        <p><code>{id}</code>{branches.map(name => <span key={name} className={`git-branch is-${name} ${name === branch ? 'is-here' : ''}`}>{name}{name === branch && ' · você'}</span>)}</p>
        <p>{message.startsWith('Merge') ? 'União com dicas' : message}</p></li>)}</ol>
    </div>
    <h3>jogo.py em <code>{branch}</code></h3>
    <ol className="git-file">{file.map(({ text, origin }, index) => <li key={`${index}-${text}`} className={`is-${origin}`}><code>{text}</code>{origins[origin] && <small>{origins[origin]}</small>}</li>)}</ol>
  </div>;
}
