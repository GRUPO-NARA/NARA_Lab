export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import LogicStructuresLesson from '../../../logic-structures-lesson';

export const metadata = { title: 'Estruturas de dados · Lógica de Programação', description: 'Use listas, dicionários e tuplas em Python para organizar as peças do almoxarifado.' };

/** Aula 6 de Lógica; abre depois da aprovação na aula 5, conferida no servidor. */
export default async function StructuresPage() {
  await requirePageAccess('/modulos/logica/estruturas-de-dados');
  return <LogicLessonPage id="logic-structures" lead="Guarde várias peças em uma variável só e encontre cada uma na hora certa."><LogicStructuresLesson /></LogicLessonPage>;
}
