import Link from 'next/link';

/** Alterna entre os totais agregados e a gestão de contas, que exibe dados pessoais. */
export default function AdminNav({ current }) {
  return <nav className="admin-nav" aria-label="Administração">
    {[['/admin', 'Indicadores'], ['/admin/contas', 'Contas']].map(([href, label]) => <Link key={href} href={href} aria-current={current === href ? 'page' : undefined}>{label}</Link>)}
  </nav>;
}
