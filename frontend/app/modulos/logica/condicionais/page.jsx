export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import LogicConditionalsLesson from '../../../logic-conditionals-lesson';

export const metadata = { title: 'Condicionais · Lógica de Programação', description: 'Use if e else em Python para decidir se a catraca abre.' };

/** Aula 4 de Lógica; abre depois da aprovação na aula 3, conferida no servidor. */
export default async function ConditionalsPage() {
  await requirePageAccess('/modulos/logica/condicionais');
  return <LogicLessonPage id="logic-conditionals" lead="Faça o programa decidir quem passa pela catraca do campus."><LogicConditionalsLesson /></LogicLessonPage>;
}
