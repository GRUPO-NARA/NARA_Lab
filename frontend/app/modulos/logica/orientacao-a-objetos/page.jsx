export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import LogicObjectsLesson from '../../../logic-objects-lesson';

export const metadata = { title: 'Orientação a objetos · Lógica de Programação', description: 'Crie classes e objetos em Python, com atributos e métodos, na fábrica de robôs.' };

/** Aula 8 de Lógica; abre depois da aprovação na aula 7, conferida no servidor. */
export default async function ObjectsPage() {
  await requirePageAccess('/modulos/logica/orientacao-a-objetos');
  return <LogicLessonPage id="logic-objects" lead="Crie um projeto e monte quantos robôs quiser, cada um com suas características."><LogicObjectsLesson /></LogicLessonPage>;
}
