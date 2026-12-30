export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import ApiFirstLesson from '../../../api-first-lesson';

export const metadata = { title: 'Primeira API · FastAPI', description: 'Entenda o que é uma API e crie a primeira rota da Biblioteca do NARA com Python.' };

/** Aula 1 de FastAPI; abre depois das aulas de GitHub, conferido no servidor. */
export default async function FirstApiPage() {
  await requirePageAccess('/modulos/fastapi/primeira-api');
  return <LogicLessonPage id="fastapi-first" lead="Crie um programa que recebe pedidos do navegador e responde com dados."><ApiFirstLesson /></LogicLessonPage>;
}
