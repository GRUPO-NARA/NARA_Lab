import { writeFile } from 'node:fs/promises';
import { backendTrail, gitTrail, logicTrail } from '../frontend/app/learning-catalog.mjs';
import { backendQuizzes } from '../frontend/app/backend-quiz-data.mjs';
import { people } from '../frontend/app/room-motion.mjs';
import { logicQuizzes } from '../frontend/app/logic-quiz-data.mjs';
import { gitQuizzes } from '../frontend/app/git-quiz-data.mjs';

/** Ferramenta editorial: publicar uma versão exige revisão; não executa no boot/build do app. */
const [version, logicVersion, gitVersion] = [2, 3, 4].map(index => process.argv[index]).map(value => Number(value || 1));
if (![version, logicVersion, gitVersion].every(value => Number.isSafeInteger(value) && value > 0)) throw new Error('Informe versões inteiras positivas: Backend, Lógica e GitHub.');
const lessons = (trail, quizzes) => trail.map(lesson => ({ ...lesson, assessment: 'quiz', questions: quizzes[lesson.scenario].map((q, i) => ({ id: `q${i + 1}`, ...q })) }));
const modules = [
  { id: 'backend', title: 'Backend', status: 'tracked', currentVersion: version },
  { id: 'logic', title: 'Lógica de Programação', status: 'tracked', currentVersion: logicVersion, path: '/modulos/nivelamento' },
  { id: 'github', title: 'GitHub', status: 'tracked', currentVersion: gitVersion, path: '/modulos/nivelamento', requires: 'logic' },
  { id: 'ia', title: 'Inteligência Artificial', status: 'preview', path: '/modulos/inteligencia-artificial' },
  ...[['frontend', 'Frontend'], ['database', 'Banco de Dados'], ['architecture', 'Arquitetura'], ['devops', 'DevOps'], ['agile', 'Metodologias Ágeis']].map(([id, title]) => ({ id, title, status: 'planned' }))
];
const courses = [
  { moduleId: 'backend', version, title: 'Backend', lessons: lessons(backendTrail, backendQuizzes) },
  { moduleId: 'logic', version: logicVersion, title: 'Lógica de Programação', lessons: lessons(logicTrail, logicQuizzes) },
  { moduleId: 'github', version: gitVersion, title: 'GitHub', lessons: lessons(gitTrail, gitQuizzes) }
];
await writeFile(new URL('../backend/src/main/resources/learning/catalog.json', import.meta.url), JSON.stringify({ modules, courses, characters: people.map(person => person.id) }, null, 2) + '\n');
