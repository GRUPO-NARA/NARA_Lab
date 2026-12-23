/** Política pública compartilhada: nenhuma decisão de permissão depende de dados do formulário. */
export const learningPages = new Set([
  '/modulos/backend/api-http', '/modulos/backend/inicializacao-spring', '/modulos/backend/transacoes',
  '/modulos/backend/relacionamentos', '/modulos/backend/cadastro-de-produtos', '/modulos/backend/crud-escolar',
  '/modulos/backend/dto-escolar', '/modulos/backend/validacao-e-erros', '/modulos/backend/persistencia-jpa',
  '/modulos/backend/spring-security', '/modulos/inteligencia-artificial/biblioteca', '/modulos/inteligencia-artificial/hamburgueria'
]);
const destinations = new Set([...learningPages, '/modulos/backend', '/modulos/inteligencia-artificial', '/admin', '/meu-aprendizado']);
/** Lista exata bloqueia URLs externas, caminhos codificados e retorno para endpoints de API. */
export function safeReturnPath(value) { return typeof value === 'string' && destinations.has(value) ? value : null; }
export const canLearn = user => Array.isArray(user?.roles) && user.roles.some(role => role === 'LEARNER' || role === 'ADMIN');
export const isAdmin = user => Array.isArray(user?.roles) && user.roles.includes('ADMIN');
export const loginDestination = (user, next) => safeReturnPath(next) || (isAdmin(user) ? '/admin' : '/meu-aprendizado');
export const publicCatalogPaths = new Set(['scenarios', 'ia/scenarios', 'school/scenarios', 'boot/scenarios', 'security/scenarios', 'http-bridge/scenarios']);
export const protectedStatePaths = new Set(['school/relationships/state', 'school/transactions/state']);
export const simulationPaths = new Set(['simulations', 'ia/simulations', 'school/simulations', 'school/dto/simulations', 'school/validation/simulations', 'school/jpa/simulations', 'school/relationships/simulations', 'school/transactions/simulations', 'boot/simulations', 'security/simulations', 'http-bridge/simulations']);

/** Rotas do progresso têm contrato fechado; nenhum identificador de estudante é aceito na URL. */
export function learningRouteAllowed(path, method) {
  return (method === 'GET' && (path === '/api/learning' || /^\/api\/learning\/lessons\/[a-z0-9-]{1,64}$/.test(path)))
    || (method === 'POST' && /^\/api\/learning\/(modules\/[a-z0-9-]{1,64}\/activate|runs\/[0-9a-f-]{36}\/steps|lessons\/[a-z0-9-]{1,64}\/attempts)$/.test(path));
}

/** O período vem da URL da página: valor fora do formato ano-semestre equivale a todos os períodos. */
export function dashboardPath(period) {
  return `/internal/admin/dashboard${typeof period === 'string' && /^\d{4}-[12]$/.test(period) ? `?period=${period}` : ''}`;
}
export function adminRouteAllowed(path, method) {
  return method === 'GET' && /^\/internal\/admin\/(access|dashboard(\?period=\d{4}-[12])?)$/.test(path);
}
