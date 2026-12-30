import { writeFile } from 'node:fs/promises';
import { apiTrail, backendTrail, gitTrail, logicTrail } from '../frontend/app/learning-catalog.mjs';
import { backendQuizzes } from '../frontend/app/backend-quiz-data.mjs';
import { people } from '../frontend/app/room-motion.mjs';
import { logicQuizzes } from '../frontend/app/logic-quiz-data.mjs';
import { gitQuizzes } from '../frontend/app/git-quiz-data.mjs';
import { apiQuizzes } from '../frontend/app/api-quiz-data.mjs';

/** Ferramenta editorial: publicar uma versão exige revisão; não executa no boot/build do app. */
const [version, logicVersion, gitVersion, apiVersion] = [2, 3, 4, 5].map(index => process.argv[index]).map(value => Number(value || 1));
if (![version, logicVersion, gitVersion, apiVersion].every(value => Number.isSafeInteger(value) && value > 0)) throw new Error('Informe versões inteiras positivas: Backend, Lógica, GitHub e FastAPI.');
const lessons = (trail, quizzes) => trail.map(lesson => ({ ...lesson, assessment: 'quiz', questions: quizzes[lesson.scenario].map((q, i) => ({ id: `q${i + 1}`, ...q })) }));
const modules = [
  { id: 'backend', title: 'Backend', status: 'tracked', currentVersion: version },
  { id: 'logic', title: 'Lógica de Programação', status: 'tracked', currentVersion: logicVersion, path: '/modulos/nivelamento' },
  { id: 'github', title: 'GitHub', status: 'tracked', currentVersion: gitVersion, path: '/modulos/nivelamento', requires: 'logic' },
  { id: 'fastapi', title: 'FastAPI', status: 'tracked', currentVersion: apiVersion, path: '/modulos/nivelamento', requires: 'github' },
  { id: 'ia', title: 'Inteligência Artificial', status: 'preview', path: '/modulos/inteligencia-artificial' },
  ...[['frontend', 'Frontend'], ['database', 'Banco de Dados'], ['architecture', 'Arquitetura'], ['devops', 'DevOps'], ['agile', 'Metodologias Ágeis']].map(([id, title]) => ({ id, title, status: 'planned' }))
];
const courses = [
  { moduleId: 'backend', version, title: 'Backend', lessons: lessons(backendTrail, backendQuizzes) },
  { moduleId: 'logic', version: logicVersion, title: 'Lógica de Programação', lessons: lessons(logicTrail, logicQuizzes) },
  { moduleId: 'github', version: gitVersion, title: 'GitHub', lessons: lessons(gitTrail, gitQuizzes) },
  { moduleId: 'fastapi', version: apiVersion, title: 'FastAPI', lessons: lessons(apiTrail, apiQuizzes) }
];
await writeFile(new URL('../backend/src/main/resources/learning/catalog.json', import.meta.url), JSON.stringify({ modules, courses, characters: people.map(person => person.id) }, null, 2) + '\n');
