export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import GitBranchesLesson from '../../../git-branches-lesson';

export const metadata = { title: 'Branches e conflitos · GitHub', description: 'Crie uma branch, junte seu trabalho com git merge e resolva um conflito passo a passo.' };

/** Aula 4 de GitHub; abre depois da aprovação na aula 3, conferida no servidor. */
export default async function BranchesPage() {
  await requirePageAccess('/modulos/github/branches-e-conflitos');
  return <LogicLessonPage id="github-branches" lead="Teste ideias em uma linha separada, junte o trabalho e resolva um conflito sem medo."><GitBranchesLesson /></LogicLessonPage>;
}
