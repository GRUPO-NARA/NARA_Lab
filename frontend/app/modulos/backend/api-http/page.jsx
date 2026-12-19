export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import Link from 'next/link';
import SiteHeader from '../../../site-header';
import ApiBridgeSimulator from '../../../api-bridge-simulator';
import '../../../landing.css';
import '../../../school.css';
import '../../../api-bridge.css';

export const metadata = { title: 'API e comunicação HTTP · Backend', description: 'Uma ponte entre a casa e o CCT explica rotas, GET, parâmetros, JSON e respostas HTTP.' };
export default async function ApiHttpPage() {
  await requirePageAccess("/modulos/backend/api-http");
  return <div className="landing"><SiteHeader /><main className="school-page"><Link className="school-back" href="/modulos/backend">← Simulações de Backend</Link><ApiBridgeSimulator /></main></div>;
}
