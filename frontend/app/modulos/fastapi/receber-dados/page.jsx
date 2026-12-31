export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import ApiBodyLesson from '../../../api-body-lesson';

export const metadata = { title: 'Receber dados · FastAPI', description: 'Receba um livro novo com POST, confira os campos com um modelo e recuse o que vier errado no FastAPI.' };

/** Aula 3 de FastAPI; abre depois da aprovação na aula 2, conferido no servidor. */
export default async function ApiBodyPage() {
  await requirePageAccess('/modulos/fastapi/receber-dados');
  return <LogicLessonPage id="fastapi-body" lead="Envie um livro novo, veja a API conferir a ficha e guardar na estante."><ApiBodyLesson /></LogicLessonPage>;
}
