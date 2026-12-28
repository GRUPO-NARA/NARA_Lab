export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import GitCommitLesson from '../../../git-commit-lesson';

export const metadata = { title: 'Primeiro commit · GitHub', description: 'Entenda o que são Git e GitHub e faça seu primeiro commit no estúdio de fotos.' };

/** Aula 1 de GitHub; abre depois de concluir Lógica, conferido no servidor. */
export default async function FirstCommitPage() {
  await requirePageAccess('/modulos/github/primeiro-commit');
  return <LogicLessonPage id="github-commit" lead="Guarde versões do seu projeto, como fotos em um álbum, e volte a qualquer uma delas."><GitCommitLesson /></LogicLessonPage>;
}
