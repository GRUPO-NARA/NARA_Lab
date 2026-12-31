import Link from 'next/link';
import SiteHeader from './site-header';
import { apiTrail, gitTrail, logicTrail } from './learning-catalog.mjs';
import './landing.css';
import './logic.css';

/** O total de cada trilha inclui as aulas já planejadas, como no mapa. */
const modules = [{ title: 'Lógica de Programação', trail: logicTrail, total: 8 }, { title: 'GitHub', trail: gitTrail, total: 5 }, { title: 'FastAPI', trail: apiTrail, total: 5 }];

/** Moldura das páginas de aula; o acesso é conferido por cada rota antes de renderizar. */
export default function LogicLessonPage({ id, lead, children }) {
  const { title, trail, total } = modules.find(item => item.trail.some(entry => entry.id === id)), lesson = trail.find(item => item.id === id);
  return <div className="landing"><SiteHeader /><main className="logic-page">
    <Link className="logic-back" href="/modulos/nivelamento">← Mapa do Nivelamento</Link>
    <p className="logic-eyebrow">{title} · Aula {lesson.position} de {total}</p>
    <h1>{lesson.title}</h1>
    <p className="logic-lead">{lead}</p>
    {children}
  </main></div>;
}
