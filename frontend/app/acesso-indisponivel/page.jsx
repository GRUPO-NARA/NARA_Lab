import Link from 'next/link';
import SiteHeader from '../site-header';
import '../landing.css';
export const metadata = { title: 'Acesso temporariamente indisponível', robots: { index: false, follow: false } };
/** Explica a negativa sem revelar dados administrativos ou abrir acesso por contingência. */
export default function AccessPage() {
 return <div className="landing"><SiteHeader /><main className="module-section"><h1>Acesso temporariamente indisponível</h1><p>Não foi possível verificar sua conta. Tente novamente quando o serviço de autenticação estiver disponível.</p><Link href="/conta">Minha conta</Link>{' · '}<Link href="/modulos/backend">Voltar ao catálogo</Link></main></div>;
}
