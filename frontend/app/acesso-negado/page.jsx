import Link from 'next/link';
import SiteHeader from '../site-header';
import '../landing.css';
export const metadata = { title: 'Acesso não permitido', robots: { index: false, follow: false } };
/** Explica a negativa sem revelar dados administrativos ou abrir acesso por contingência. */
export default function AccessPage() {
 return <div className="landing"><SiteHeader /><main className="module-section"><h1>Acesso não permitido</h1><p>Sua conta não possui permissão para acessar esta área.</p><Link href="/conta">Minha conta</Link>{' · '}<Link href="/modulos/backend">Voltar ao catálogo</Link></main></div>;
}
