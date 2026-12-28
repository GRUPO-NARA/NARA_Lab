export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import LogicLoopsLesson from '../../../logic-loops-lesson';

export const metadata = { title: 'Repetição · Lógica de Programação', description: 'Use for, range e while em Python para imprimir os crachás de uma fila.' };

/** Aula 5 de Lógica; abre depois da aprovação na aula 4, conferida no servidor. */
export default async function LoopsPage() {
  await requirePageAccess('/modulos/logica/repeticao');
  return <LogicLessonPage id="logic-loops" lead="Faça o programa repetir o trabalho com for, range e while."><LogicLoopsLesson /></LogicLessonPage>;
}
