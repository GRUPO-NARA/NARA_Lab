export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import LogicPrintLesson from '../../../logic-print-lesson';

export const metadata = { title: 'print e input · Lógica de Programação', description: 'Faça um programa em Python conversar com você e entenda print, input e as aspas.' };

/** Aula 1 de Lógica; o acesso e a conclusão são decididos pelo servidor. */
export default async function PrintInputPage() {
  await requirePageAccess('/modulos/logica/print-e-input');
  return <LogicLessonPage id="logic-print-input" lead="Faça o programa conversar com você na recepção do campus."><LogicPrintLesson /></LogicLessonPage>;
}
