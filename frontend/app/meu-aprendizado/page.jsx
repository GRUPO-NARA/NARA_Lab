import SiteHeader from '../site-header';
import LearningDashboard from './learning-dashboard';
import { requirePageAccess } from '../lib/page-access.mjs';
import '../landing.css';
import './learning.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Meu aprendizado', robots: { index: false, follow: false } };
/** Área privada de continuidade; não inclui projeto final nem dados de outros estudantes. */
export default async function MyLearningPage({ searchParams }) {
  await requirePageAccess('/meu-aprendizado');
  const query = await searchParams;
  return <div className="landing"><SiteHeader /><main className="learning-page">
    <header className="learning-intro"><span>SUA JORNADA · NARA LAB</span><h1>Meu aprendizado</h1><p>Um passo por vez. Seu progresso acompanha sua conta, em qualquer dispositivo.</p></header>
    <LearningDashboard blocked={typeof query?.lesson === 'string'} />
  </main></div>;
}
