import Link from 'next/link';
import SiteHeader from '../../../site-header';
import AdminNav from '../../admin-nav';
import AccountActions from './account-actions';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import { readAdmin } from '../../../lib/admin-data.mjs';
import { accountPath } from '../../../lib/access-policy.mjs';
import { statusLabels, actionLabels, formatDate, formatDateTime } from '../../account-format.mjs';
import '../../../landing.css';
import '../../admin.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Conta', robots: { index: false, follow: false } };

/** Dados e histórico de uma conta; as ações são revalidadas integralmente no Spring. */
export default async function AccountPage({ params }) {
  await requirePageAccess('/admin/contas', true);
  const data = await readAdmin(accountPath((await params).id), '/admin/contas');
  const account = data?.account;
  return <div className="landing"><SiteHeader /><main className="admin-page">
    <AdminNav />
    <p className="admin-back"><Link href="/admin/contas">← Todas as contas</Link></p>
    {!data ? <p className="admin-error" role="alert">Não foi possível carregar esta conta. Atualize a página para tentar novamente.</p> : <>
      <header className="admin-account">
        <h1>{account.name}</h1><p>{account.email}</p>
        <p><span className={`admin-status is-${account.status.toLowerCase()}`}>{statusLabels[account.status]}</span>{account.isProtected && <span className="admin-role">Administrador</span>}
          <span>Cadastro em {formatDate(account.createdAt)}</span>{account.suspendedAt && <span>Suspensa em {formatDateTime(account.suspendedAt)}</span>}</p>
      </header>
      <AccountActions id={account.id} name={account.name} suspended={account.status === 'SUSPENDED'} isProtected={account.isProtected}
        sessions={data.sessions.map(s => ({ id: s.id, started: formatDateTime(s.startedAt), expires: formatDateTime(s.expiresAt) }))} />
      <section className="admin-block" aria-labelledby="history-title"><h2 id="history-title">Histórico administrativo</h2>
        {data.actions.length === 0 ? <p className="admin-empty">Nenhuma ação registrada.</p> : <ol className="admin-history">{data.actions.map((a, i) => <li key={i}>
          <strong>{actionLabels[a.action]}</strong>{a.reason && <p>{a.reason}</p>}<small>{a.admin} · {formatDateTime(a.at)}</small>
        </li>)}</ol>}
      </section>
    </>}
  </main></div>;
}
