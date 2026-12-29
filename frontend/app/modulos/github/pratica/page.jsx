export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import SiteHeader from '../../../site-header';
import GitHubPractice from './practice';
import '../../../landing.css';
import '../../../logic.css';
import './practice.css';

export const metadata = { title: 'Prática · GitHub', description: 'Crie um repositório de verdade, com issue e pull request, e entregue o link.', robots: { index: false, follow: false } };

/** Prática de GitHub; abre depois das cinco aulas, conferido no servidor. */
export default async function GitHubPracticePage() {
  await requirePageAccess('/modulos/github/pratica');
  return <div className="landing"><SiteHeader /><main className="logic-page">
    <Link className="logic-back" href="/modulos/nivelamento">← Mapa do Nivelamento</Link>
    <p className="logic-eyebrow">GitHub · Prática</p>
    <h1>Seu primeiro repositório</h1>
    <p className="logic-lead">Agora é no GitHub de verdade: publique um projeto seu, faça uma mudança por pull request e entregue o link.</p>
    <GitHubPractice />
  </main></div>;
}
