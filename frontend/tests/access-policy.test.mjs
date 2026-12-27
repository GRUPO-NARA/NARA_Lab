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

test('gestão de contas aceita somente rotas e filtros conhecidos', async () => {
  const { accountsPath, adminRouteAllowed } = await import('../app/lib/access-policy.mjs');
  const base = '/internal/admin/accounts', id = '0f8fad5b-d9cb-469f-a165-70867728950e';
  assert.equal(accountsPath({}), base);
  assert.equal(accountsPath({ busca: ' ana&x=1 ', situacao: 'SUSPENDED', pagina: '2' }), `${base}?search=ana%26x%3D1&status=SUSPENDED&page=2`);
  assert.equal(accountsPath({ busca: ['a'], situacao: 'OUTRA', pagina: '-1' }), base);
  for (const path of [base, accountsPath({ busca: 'ana' }), `${base}/${id}`]) assert.equal(adminRouteAllowed(path, 'GET'), true);
  for (const action of ['suspend', 'reactivate', 'sessions/end-all', `sessions/${id}/end`]) {
    assert.equal(adminRouteAllowed(`${base}/${id}/${action}`, 'POST'), true); assert.equal(adminRouteAllowed(`${base}/${id}/${action}`, 'GET'), false);
  }
  for (const path of [base, `${base}/${id}`, `${base}/${id}/delete`, `${base}/${id}/suspend/x`, `${base}/../auth/login`, `${base}/${id}/sessions/../suspend`]) assert.equal(adminRouteAllowed(path, 'POST'), false);
});
