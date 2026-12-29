export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import GitRemoteLesson from '../../../git-remote-lesson';

export const metadata = { title: 'Enviar e baixar · GitHub', description: 'Envie commits para o GitHub, baixe o trabalho do colega e entenda cada comando no correio.' };

/** Aula 3 de GitHub; abre depois da aprovação na aula 2, conferida no servidor. */
export default async function RemotePage() {
  await requirePageAccess('/modulos/github/enviar-e-baixar');
  return <LogicLessonPage id="github-remote" lead="Leve seus commits para o GitHub e receba o trabalho dos colegas."><GitRemoteLesson /></LogicLessonPage>;
}
