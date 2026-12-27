import Link from 'next/link';
import SiteHeader from './site-header';
import { logicTrail } from './learning-catalog.mjs';
import './landing.css';
import './logic.css';

/** Moldura das páginas de aula; o acesso é conferido por cada rota antes de renderizar. */
export default function LogicLessonPage({ id, lead, children }) {
  const lesson = logicTrail.find(item => item.id === id);
  return <div className="landing"><SiteHeader /><main className="logic-page">
    <Link className="logic-back" href="/modulos/nivelamento">← Mapa do Nivelamento</Link>
    <p className="logic-eyebrow">Lógica de Programação · Aula {lesson.position} de 8</p>
    <h1>{lesson.title}</h1>
    <p className="logic-lead">{lead}</p>
    {children}
  </main></div>;
}
