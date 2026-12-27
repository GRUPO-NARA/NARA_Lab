export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import LogicVariablesLesson from '../../../logic-variables-lesson';

export const metadata = { title: 'Variáveis e tipos · Lógica de Programação', description: 'Guarde valores em Python e entenda texto, número inteiro, decimal e sim ou não.' };

/** Aula 2 de Lógica; abre depois da aprovação na aula 1, conferida no servidor. */
export default async function VariablesPage() {
  await requirePageAccess('/modulos/logica/variaveis-e-tipos');
  return <LogicLessonPage id="logic-variables" lead="Guarde valores nos armários do campus e descubra o tipo de cada um."><LogicVariablesLesson /></LogicLessonPage>;
}
