export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import SiteHeader from '../../../site-header';
import CaseStudio from './case-studio';
import '../../../landing.css';
import './case.css';

export const metadata = { title: 'Projeto final · Backend', description: 'Construa a API da Central de Seleção do NARA, estágio por estágio.', robots: { index: false, follow: false } };
/** Página do case final; a liberação e o progresso são decididos pelo servidor. */
export default async function BackendCasePage() {
  await requirePageAccess('/modulos/backend/projeto-final');
  return <div className="landing"><SiteHeader /><main className="case-page">
    <Link className="case-back" href="/modulos/backend">← Mapa de Backend</Link>
    <h1>Central de Seleção do NARA</h1>
    <CaseStudio />
  </main></div>;
}
