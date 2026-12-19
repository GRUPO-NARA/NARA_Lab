import { safeReturnPath } from '../lib/access-policy.mjs';
import '../landing.css';
import SiteHeader from '../site-header';
import AccountPanel from './account-panel';
import './account.css';

export const metadata = { title: 'Sua conta', robots: { index: false, follow: false } };
/** A página pública não recebe credenciais ou tokens em props; a identidade vem do BFF. */
export default async function AccountPage({ searchParams }) {
  const next = safeReturnPath((await searchParams)?.next);
  return <div className="landing"><SiteHeader /><main className="account-page">
    <div className="account-intro"><span>NARA LAB · SUA CONTA</span><h1>Seu próximo passo<br />começa aqui.</h1>
      <p>Entre ou crie sua conta para participar da próxima etapa do NARA Lab.</p>
      <p className="account-note">Conheça os módulos no catálogo público. Para acessar as simulações, entre com uma conta confirmada. O registro de progresso será integrado em uma próxima etapa.</p>
    </div><AccountPanel next={next} />
  </main></div>;
}
