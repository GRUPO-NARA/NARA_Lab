/** Situação de um commit em um lugar, sempre com texto: a cor só reforça. */
function Mark({ parcel }) {
  if (!parcel) return <td className="is-missing">não</td>;
  return parcel.waiting ? <td className="is-waiting">baixado, fora da pasta</td> : <td className="is-there">sim</td>;
}

/** Aula 3 de GitHub: uma linha por commit e uma coluna por lugar; abaixo, a sua pasta e o endereço cadastrado. */
export default function GitRemotePanel({ state }) {
  if (!state) return <div><p>Nada ainda. Aqui você vai ver quais commits estão no seu computador, no GitHub e no computador do colega.</p></div>;
  const { computer, github, friend, folder, address } = state, places = [computer, github, friend];
  const commits = places.flat().filter((parcel, index, all) => all.findIndex(({ id }) => id === parcel.id) === index).reverse();
  return <div className="git-places">
    <table><caption className="logic-sr-only">Onde está cada commit, do mais novo ao mais antigo</caption>
      <thead><tr><th scope="col">Commit</th><th scope="col">Você</th><th scope="col">GitHub</th><th scope="col">Colega</th></tr></thead>
      <tbody>{commits.map(({ id, message }) => <tr key={id}><th scope="row"><code>{id}</code><span>{message.startsWith('Merge') ? 'União dos dois trabalhos' : message}</span></th>{places.map((list, index) => <Mark key={index} parcel={list.find(parcel => parcel.id === id)} />)}</tr>)}</tbody>
    </table>
    <dl><div><dt>Arquivos na sua pasta</dt><dd>{folder.map(name => <code key={name} className={name === 'README.md' ? 'is-news' : ''}>{name}</code>)}</dd></div>
      <div><dt>Endereço origin</dt><dd>{address ? <code>{address}</code> : 'ainda não cadastrado'}</dd></div></dl>
  </div>;
}
