import Link from 'next/link';
import SiteHeader from '../site-header';
import { requirePageAccess } from '../lib/page-access.mjs';
import '../landing.css';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administração', robots: { index: false, follow: false } };
/** Área restrita inicial; indicadores, provisionamento e segundo fator são etapas posteriores. */
export default async function AdminPage() {
  await requirePageAccess('/admin', true);
  return <div className="landing"><SiteHeader /><main className="module-section">
    <h1>Administração</h1><p>Seu acesso administrativo foi confirmado.</p>
    <p>O dashboard de indicadores e seus filtros serão disponibilizados na etapa de gestão administrativa.</p>
    <Link href="/modulos/backend">Explorar Backend</Link>{' · '}<Link href="/modulos/inteligencia-artificial">Explorar Inteligência Artificial</Link>{' · '}<Link href="/conta">Minha conta</Link>
  </main></div>;
}
