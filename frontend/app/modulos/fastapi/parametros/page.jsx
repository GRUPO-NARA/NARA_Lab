export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import ApiParamsLesson from '../../../api-params-lesson';

export const metadata = { title: 'Parâmetros · FastAPI', description: 'Peça um livro pelo número e filtre a lista com parâmetros de caminho e de consulta no FastAPI.' };

/** Aula 2 de FastAPI; abre depois da aprovação na aula 1, conferido no servidor. */
export default async function ApiParamsPage() {
  await requirePageAccess('/modulos/fastapi/parametros');
  return <LogicLessonPage id="fastapi-params" lead="Peça um livro só e filtre a lista, mudando apenas o endereço."><ApiParamsLesson /></LogicLessonPage>;
}
