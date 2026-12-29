export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import LogicLessonPage from '../../../logic-lesson-page';
import GitHistoryLesson from '../../../git-history-lesson';

export const metadata = { title: 'Histórico e desfazer · GitHub', description: 'Compare versões, desfaça enganos e deixe arquivos fora do Git no arquivo de fotos.' };

/** Aula 2 de GitHub; abre depois da aprovação na aula 1, conferida no servidor. */
export default async function HistoryPage() {
  await requirePageAccess('/modulos/github/historico-e-desfazer');
  return <LogicLessonPage id="github-history" lead="Veja o que mudou, desfaça com segurança e deixe arquivos fora do Git."><GitHistoryLesson /></LogicLessonPage>;
}
