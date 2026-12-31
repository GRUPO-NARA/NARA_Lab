/** Política pública compartilhada: nenhuma decisão de permissão depende de dados do formulário. */
export const learningPages = new Set([
  '/modulos/backend/api-http', '/modulos/backend/inicializacao-spring', '/modulos/backend/transacoes',
  '/modulos/backend/relacionamentos', '/modulos/backend/cadastro-de-produtos', '/modulos/backend/crud-escolar',
  '/modulos/backend/dto-escolar', '/modulos/backend/validacao-e-erros', '/modulos/backend/persistencia-jpa',
  '/modulos/backend/spring-security', '/modulos/inteligencia-artificial/biblioteca', '/modulos/inteligencia-artificial/hamburgueria', '/modulos/logica/print-e-input', '/modulos/logica/variaveis-e-tipos',
  '/modulos/logica/operadores', '/modulos/logica/condicionais', '/modulos/logica/repeticao', '/modulos/logica/estruturas-de-dados', '/modulos/logica/funcoes', '/modulos/logica/orientacao-a-objetos', '/modulos/github/primeiro-commit', '/modulos/github/historico-e-desfazer', '/modulos/github/enviar-e-baixar', '/modulos/github/branches-e-conflitos', '/modulos/github/pull-request', '/modulos/fastapi/primeira-api', '/modulos/fastapi/parametros', '/modulos/fastapi/receber-dados'
]);
const destinations = new Set([...learningPages, '/modulos/backend', '/modulos/backend/projeto-final', '/modulos/nivelamento', '/modulos/github/pratica', '/modulos/inteligencia-artificial', '/admin', '/admin/contas', '/meu-aprendizado']);
/** Lista exata bloqueia URLs externas, caminhos codificados e retorno para endpoints de API. */
export function safeReturnPath(value) { return typeof value === 'string' && destinations.has(value) ? value : null; }
export const canLearn = user => Array.isArray(user?.roles) && user.roles.some(role => role === 'LEARNER' || role === 'ADMIN');
export const isAdmin = user => Array.isArray(user?.roles) && user.roles.includes('ADMIN');
export const loginDestination = (user, next) => safeReturnPath(next) || (isAdmin(user) ? '/admin' : '/meu-aprendizado');
export const publicCatalogPaths = new Set(['scenarios', 'ia/scenarios', 'school/scenarios', 'boot/scenarios', 'security/scenarios', 'http-bridge/scenarios']);
export const protectedStatePaths = new Set(['school/relationships/state', 'school/transactions/state', 'logic/print-input/state', 'logic/variables/state', 'logic/operators/state', 'logic/conditionals/state', 'logic/loops/state', 'logic/structures/state', 'logic/functions/state', 'logic/objects/state', 'git/commit/state', 'git/history/state', 'git/remote/state', 'git/branches/state', 'git/pull/state', 'fastapi/first/state', 'fastapi/params/state', 'fastapi/body/state']);
export const simulationPaths = new Set(['simulations', 'ia/simulations', 'school/simulations', 'school/dto/simulations', 'school/validation/simulations', 'school/jpa/simulations', 'school/relationships/simulations', 'school/transactions/simulations', 'boot/simulations', 'security/simulations', 'http-bridge/simulations', 'logic/print-input/simulations', 'logic/variables/simulations', 'logic/operators/simulations', 'logic/conditionals/simulations', 'logic/loops-range/simulations', 'logic/loops/simulations', 'logic/structures-list/simulations', 'logic/structures/simulations', 'logic/functions-average/simulations', 'logic/functions/simulations', 'logic/objects-robot/simulations', 'logic/objects/simulations', 'git/commit-first/simulations', 'git/commit/simulations', 'git/history-ignore/simulations', 'git/history/simulations', 'git/remote-push/simulations', 'git/remote/simulations', 'git/branches-merge/simulations', 'git/branches/simulations', 'git/pull-open/simulations', 'git/pull/simulations', 'fastapi/first-route/simulations', 'fastapi/first/simulations', 'fastapi/params-path/simulations', 'fastapi/params-query/simulations', 'fastapi/params/simulations', 'fastapi/body-send/simulations', 'fastapi/body-check/simulations', 'fastapi/body/simulations']);

/** Rotas do progresso têm contrato fechado; nenhum identificador de estudante é aceito na URL. */
export function learningRouteAllowed(path, method) {
  return (method === 'GET' && (path === '/api/learning' || path === '/api/learning/character' || path === '/api/learning/practices/github' || /^\/api\/learning\/(lessons|cases)\/[a-z0-9-]{1,64}$/.test(path)))
    || (method === 'POST' && /^\/api\/learning\/(character|practices\/github\/check|modules\/[a-z0-9-]{1,64}\/activate|runs\/[0-9a-f-]{36}\/steps|lessons\/[a-z0-9-]{1,64}\/attempts|cases\/[a-z0-9-]{1,64}\/(start|answers))$/.test(path));
}

/** O período vem da URL da página: valor fora do formato ano-semestre equivale a todos os períodos. */
export function dashboardPath(period) {
  return `/internal/admin/dashboard${typeof period === 'string' && /^\d{4}-[12]$/.test(period) ? `?period=${period}` : ''}`;
}
const uuid = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const adminReads = new RegExp(`^/internal/admin/(access|dashboard(\\?period=\\d{4}-[12])?|accounts(\\?[A-Za-z0-9=&%+._*-]+|/${uuid})?)$`);
const adminActions = new RegExp(`^/internal/admin/accounts/${uuid}/(suspend|reactivate|sessions/end-all|sessions/${uuid}/end)$`);
export function adminRouteAllowed(path, method) {
  return (method === 'GET' && adminReads.test(path)) || (method === 'POST' && adminActions.test(path));
}
/** Converte os filtros da página; valores desconhecidos são ignorados e o texto é sempre codificado. */
export function accountsPath({ busca, situacao, pagina } = {}) {
  const query = new URLSearchParams();
  if (typeof busca === 'string' && busca.trim()) query.set('search', busca.trim().slice(0, 254));
  if (['PENDING', 'ACTIVE', 'SUSPENDED'].includes(situacao)) query.set('status', situacao);
  if (typeof pagina === 'string' && /^[1-9]\d{0,4}$/.test(pagina)) query.set('page', pagina);
  return `/internal/admin/accounts${query.size ? `?${query}` : ''}`;
}
export const accountPath = id => `/internal/admin/accounts/${id}`;
