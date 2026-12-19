import { writeFile } from 'node:fs/promises';
import { backendTrail } from '../frontend/app/learning-catalog.mjs';
import { backendQuizzes } from '../frontend/app/backend-quiz-data.mjs';

/** Ferramenta editorial: publicar uma versão exige revisão; não executa no boot/build do app. */
const version = Number(process.argv[2] || 1);
if (!Number.isSafeInteger(version) || version < 1) throw new Error('Informe uma versão inteira positiva.');
const modules = [
  { id: 'backend', title: 'Backend', status: 'tracked', currentVersion: version },
  { id: 'ia', title: 'Inteligência Artificial', status: 'preview', path: '/modulos/inteligencia-artificial' },
  ...[['logic', 'Lógica de Programação'], ['frontend', 'Frontend'], ['database', 'Banco de Dados'], ['architecture', 'Arquitetura'], ['devops', 'DevOps'], ['agile', 'Metodologias Ágeis']].map(([id, title]) => ({ id, title, status: 'planned' }))
];
const courses = [{ moduleId: 'backend', version, title: 'Backend', lessons: backendTrail.map(lesson => ({ ...lesson, assessment: 'quiz', questions: backendQuizzes[lesson.scenario].map((q, i) => ({ id: `q${i + 1}`, ...q })) })) }];
await writeFile(new URL('../backend/src/main/resources/learning/catalog.json', import.meta.url), JSON.stringify({ modules, courses }, null, 2) + '\n');
