import Link from 'next/link';
import { redirect } from 'next/navigation';
import SiteHeader from '../site-header';
import { requirePageAccess } from '../lib/page-access.mjs';
import { protectedBackend, WebAuthError } from '../lib/auth-server.mjs';
import { dashboardPath } from '../lib/access-policy.mjs';
import '../landing.css';
import './admin.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administração', robots: { index: false, follow: false } };

const periodLabel = period => { const [year, semester] = period.split('-'); return `${year} · ${semester}º semestre`; };

async function loadDashboard(period) {
  try {
    const response = await protectedBackend(dashboardPath(period));
    return response.ok ? await response.json() : null;
  } catch (error) {
    if (error instanceof WebAuthError && error.status === 401) redirect('/conta?next=%2Fadmin');
    return null;
  }
}
/** Indicadores agregados, calculados no Spring; exige sessão administrativa com segundo fator. */
export default async function AdminPage({ searchParams }) {
  await requirePageAccess('/admin', true);
  const data = await loadDashboard((await searchParams).periodo);
  return <div className="landing"><SiteHeader /><main className="admin-page">
    <header className="admin-intro">
      <div><h1>Administração</h1><p>Como os estudantes avançam nas trilhas. Somente totais, sem dados pessoais.</p></div>
      {data && <form className="admin-filter" action="/admin">
        <label htmlFor="periodo">Período de cadastro</label>
        <div><select id="periodo" name="periodo" defaultValue={data.period || ''} key={data.period || 'todos'}>
          <option value="">Todos os períodos</option>
          {[...new Set([...data.periods, ...(data.period ? [data.period] : [])])].map(p => <option key={p} value={p}>{periodLabel(p)}</option>)}
        </select><button type="submit">Aplicar</button></div>
      </form>}
    </header>
    {data ? <Indicators data={data} /> : <p className="admin-error" role="alert">Não foi possível carregar os indicadores. <Link href="/admin">Tentar novamente</Link></p>}
    <nav className="admin-links" aria-label="Explorar conteúdo"><Link href="/modulos/backend">Explorar Backend</Link><Link href="/modulos/inteligencia-artificial">Explorar Inteligência Artificial</Link><Link href="/conta">Minha conta</Link></nav>
  </main></div>;
}
function Stats({ items, label }) {
  return <dl className="admin-stats" aria-label={label}>{items.map(([name, value, note]) => <div key={name}><dt>{name}</dt><dd>{value}{note && <small>{note}</small>}</dd></div>)}</dl>;
}
function Indicators({ data }) {
  const { students } = data;
  const untracked = data.modules.filter(m => m.availability !== 'tracked');
  return <>
    <section aria-labelledby="students-title">
      <h2 id="students-title">Estudantes{data.period && <span> · cadastrados em {periodLabel(data.period)}</span>}</h2>
      {students.registered === 0 ? <p className="admin-empty">Nenhum estudante cadastrado neste período.</p> : <Stats label="Totais de estudantes" items={[
        ['Cadastrados', students.registered], ['Confirmados', students.confirmed],
        ['Aguardando confirmação', students.pending], ['Iniciaram um módulo', students.started]
      ]} />}
    </section>
    {data.modules.filter(m => m.availability === 'tracked').map(m => <ModuleCard key={m.id} module={m} />)}
    <p className="admin-untracked"><strong>Sem acompanhamento de progresso:</strong> {untracked.map(m => `${m.title}${m.availability === 'preview' ? ' (prévia)' : ''}`).join(', ')}.</p>
  </>;
}
function ModuleCard({ module }) {
  const { started } = module;
  const width = value => ({ width: `${started ? value * 100 / started : 0}%` });
  return <section className="admin-module" aria-labelledby={`module-${module.id}`}>
    <h2 id={`module-${module.id}`}>{module.title}</h2>
    <Stats label={`Totais do módulo ${module.title}`} items={[
      ['Iniciaram', started], ['Em andamento', module.inProgress], ['Concluíram', module.completed],
      ['Taxa de conclusão', module.completionRate === null ? '—' : `${module.completionRate}%`, started ? `${module.completed} de ${started}` : 'Ninguém iniciou']
    ]} />
    <details className="admin-lessons">
      <summary>Avanço por aula</summary>
      <p className="admin-legend"><span className="is-passed">Aprovados no quiz</span><span className="is-viewed">Só assistiram</span><span className="is-rest">Ainda não chegaram</span></p>
      <table>
        <thead><tr><th scope="col">Aula</th><th scope="col" aria-hidden="true" /><th scope="col">Assistiram</th><th scope="col">Aprovados</th></tr></thead>
        <tbody>{module.lessons.map(l => <tr key={l.id}>
          <th scope="row"><span>{l.position}</span>{l.title}</th>
          <td aria-hidden="true"><div className="admin-bar" title={`${l.title}: ${l.viewed} assistiram e ${l.passed} foram aprovados, de ${started} que iniciaram`}>
            {l.passed > 0 && <i className="is-passed" style={width(l.passed)} />}{l.viewed > l.passed && <i className="is-viewed" style={width(l.viewed - l.passed)} />}
          </div></td>
          <td>{l.viewed}</td><td>{l.passed}</td>
        </tr>)}</tbody>
      </table>
    </details>
  </section>;
}
