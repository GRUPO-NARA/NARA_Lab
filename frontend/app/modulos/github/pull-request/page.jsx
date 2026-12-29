export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import GitPullLesson from '../../../git-pull-lesson';

export const metadata = { title: 'Pull request · GitHub', description: 'Da issue ao merge: abra um pull request, receba uma revisão, corrija e junte seu trabalho à main.' };

/** Aula 5 de GitHub; abre depois da aprovação na aula 4, conferida no servidor. */
export default async function PullRequestPage() {
  await requirePageAccess('/modulos/github/pull-request');
  return <LogicLessonPage id="github-pull" lead="Pegue uma tarefa, proponha sua mudança e receba a revisão de um colega antes de juntar."><GitPullLesson /></LogicLessonPage>;
}
