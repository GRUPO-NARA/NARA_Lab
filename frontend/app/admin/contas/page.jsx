import Link from 'next/link';
import SiteHeader from '../../site-header';
import AdminNav from '../admin-nav';
import { requirePageAccess } from '../../lib/page-access.mjs';
import { readAdmin } from '../../lib/admin-data.mjs';
import { accountsPath } from '../../lib/access-policy.mjs';
import { statusLabels, formatDate } from '../account-format.mjs';
import '../../landing.css';
import '../admin.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Contas', robots: { index: false, follow: false } };

/** Lista paginada; nomes e e-mails só são consultados depois da autorização administrativa. */
export default async function AccountsPage({ searchParams }) {
  await requirePageAccess('/admin/contas', true);
  const query = await searchParams;
  const search = typeof query.busca === 'string' ? query.busca : '';
  const status = Object.hasOwn(statusLabels, query.situacao) ? query.situacao : '';
  const data = await readAdmin(accountsPath(query), '/admin/contas');
  const pageLink = page => `/admin/contas?${new URLSearchParams({ ...(search && { busca: search }), ...(status && { situacao: status }), pagina: page })}`;
  return <div className="landing"><SiteHeader /><main className="admin-page">
    <AdminNav current="/admin/contas" />
    <header className="admin-intro">
      <div><h1>Contas</h1><p>Encontre uma conta para ver as sessões, suspender ou reativar.</p></div>
    </header>
    <form className="admin-search" action="/admin/contas" role="search" key={`${search}-${status}`}>
      <label>Nome ou e-mail<input name="busca" type="search" defaultValue={search} maxLength={254} /></label>
      <label>Situação<select name="situacao" defaultValue={status}><option value="">Todas</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <button type="submit">Buscar</button>
    </form>
    {!data ? <p className="admin-error" role="alert">Não foi possível carregar as contas. <Link href="/admin/contas">Tentar novamente</Link></p> : <>
      <p className="admin-count" role="status">{data.total === 1 ? '1 conta encontrada' : `${data.total} contas encontradas`}</p>
      {data.accounts.length > 0 && <table className="admin-accounts">
        <thead><tr><th scope="col">Conta</th><th scope="col">Situação</th><th scope="col">Cadastro</th></tr></thead>
        <tbody>{data.accounts.map(a => <tr key={a.id}>
          <th scope="row"><Link href={`/admin/contas/${a.id}`}>{a.name}</Link><span>{a.email}</span></th>
          <td><span className={`admin-status is-${a.status.toLowerCase()}`}>{statusLabels[a.status]}</span>{a.isProtected && <span className="admin-role">Administrador</span>}</td>
          <td>{formatDate(a.createdAt)}</td>
        </tr>)}</tbody>
      </table>}
      {data.pages > 1 && <nav className="admin-pages" aria-label="Páginas">
        {data.page > 1 && <Link href={pageLink(Math.min(data.page - 1, data.pages))}>← Anterior</Link>}
        <span>Página {data.page} de {data.pages}</span>
        {data.page < data.pages && <Link href={pageLink(data.page + 1)}>Próxima →</Link>}
      </nav>}
    </>}
  </main></div>;
}
