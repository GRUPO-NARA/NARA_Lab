export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import LogicFunctionsLesson from '../../../logic-functions-lesson';

export const metadata = { title: 'Funções · Lógica de Programação', description: 'Crie funções em Python com parâmetros, valor padrão e return na oficina.' };

/** Aula 7 de Lógica; abre depois da aprovação na aula 6, conferida no servidor. */
export default async function FunctionsPage() {
  await requirePageAccess('/modulos/logica/funcoes');
  return <LogicLessonPage id="logic-functions" lead="Escreva um pedaço de programa uma vez e use quantas vezes precisar."><LogicFunctionsLesson /></LogicLessonPage>;
}
