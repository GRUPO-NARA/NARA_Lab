export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import LogicOperatorsLesson from '../../../logic-operators-lesson';

export const metadata = { title: 'Operadores aritméticos · Lógica de Programação', description: 'Some, subtraia, multiplique e divida em Python no caixa da cantina.' };

/** Aula 3 de Lógica; abre depois da aprovação na aula 2, conferida no servidor. */
export default async function OperatorsPage() {
  await requirePageAccess('/modulos/logica/operadores');
  return <LogicLessonPage id="logic-operators" lead="Some o pedido, calcule o troco e divida a conta no caixa da cantina."><LogicOperatorsLesson /></LogicLessonPage>;
}
