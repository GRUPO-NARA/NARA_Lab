import { theoryOverviews } from './backend-theory-overviews.mjs';

export default function TheoryOverview({ scenario }) {
  const overview = theoryOverviews[scenario];
  if (!overview) return null;
  return <div className="backend-theory-overview">
    <h5>Panorama do assunto</h5><p>{overview.panorama}</p>
    {scenario === 'api' ? <div className="backend-theory-table" role="region" aria-label="Métodos HTTP e exemplos ilustrativos" tabIndex={0}><table><caption>Principais métodos HTTP · exemplos de comparação</caption><thead><tr><th scope="col">Método</th><th scope="col">Finalidade</th><th scope="col">Exemplo ilustrativo</th></tr></thead><tbody>{overview.variants.map(([name, text, example]) => <tr key={name}><th scope="row"><code>{name}</code></th><td>{text}</td><td>{example}</td></tr>)}</tbody></table></div>
      : <dl className="backend-theory-terms">{overview.variants.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>}
    {overview.note && <p>{overview.note}</p>}
    <aside className="backend-theory-note"><strong>O que esta simulação demonstra</strong><p>{overview.scope}</p></aside>
  </div>;
}
