import test from 'node:test';
import assert from 'node:assert/strict';
import { safeReturnPath, loginDestination, canLearn, isAdmin, learningPages } from '../app/lib/access-policy.mjs';

test('retorno após login aceita somente destinos conhecidos', () => {
  for (const path of learningPages) assert.equal(safeReturnPath(path), path);
  for (const value of ['https://another.example', '//another.example', '/\\another.example', '/api/auth/logout', '/conta', '/modulos/backend/../admin', '/modulos/backend%2Fapi-http', ['x'], null]) assert.equal(safeReturnPath(value), null);
  assert.equal(loginDestination({ roles: ['LEARNER'] }, 'https://another.example'), '/meu-aprendizado');
  assert.equal(loginDestination({ roles: ['ADMIN'] }), '/admin');
  assert.equal(loginDestination({ roles: ['ADMIN'] }, '/modulos/backend/api-http'), '/modulos/backend/api-http');
});
test('somente estudante e administrador têm acesso à aprendizagem nesta etapa', () => {
  assert.equal(canLearn(null), false); assert.equal(canLearn({ roles: ['INSTRUCTOR'] }), false);
  assert.equal(canLearn({ role: 'ADMIN' }), false);
  assert.equal(canLearn({ roles: ['LEARNER'] }), true); assert.equal(canLearn({ roles: ['ADMIN'] }), true);
  assert.equal(isAdmin({ roles: ['LEARNER'] }), false); assert.equal(isAdmin({ roles: ['ADMIN'] }), true);
});

test('contratos de aprendizado não aceitam caminho de outro serviço ou identificador de estudante', async () => {
  const { learningRouteAllowed } = await import('../app/lib/access-policy.mjs');
  assert.equal(learningRouteAllowed('/api/learning', 'GET'), true);
  assert.equal(learningRouteAllowed('/api/learning/lessons/backend-api/attempts', 'POST'), true);
  for (const path of ['/api/learning/users/other', '/internal/auth/login', '/api/learning/lessons/../admin', '/api/learning/modules/backend/activate/extra']) assert.equal(learningRouteAllowed(path, 'POST'), false);
});

test('filtro do dashboard aceita somente ano e semestre e não monta outra rota interna', async () => {
  const { dashboardPath, adminRouteAllowed } = await import('../app/lib/access-policy.mjs');
  assert.equal(dashboardPath('2026-1'), '/internal/admin/dashboard?period=2026-1');
  for (const value of [undefined, '', '2026-3', '2026-1&x=1', ['2026-1'], '../auth/me']) assert.equal(dashboardPath(value), '/internal/admin/dashboard');
  for (const path of ['/internal/admin/access', dashboardPath(), dashboardPath('2026-2')]) assert.equal(adminRouteAllowed(path, 'GET'), true);
  assert.equal(adminRouteAllowed(dashboardPath(), 'POST'), false);
  for (const path of ['/internal/admin/other', '/internal/admin/dashboard/../access', '/internal/admin/dashboard?period=x']) assert.equal(adminRouteAllowed(path, 'GET'), false);
});
