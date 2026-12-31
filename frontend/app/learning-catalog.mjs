/** Metadados públicos. A definição de avaliação/correção é versionada e executada no servidor. */
export const backendTrail = [
  { id: 'backend-api', scenario: 'api', title: 'API e comunicação HTTP', slug: 'api-http', endpoint: '/api/http-bridge/simulations' },
  { id: 'backend-boot', scenario: 'boot', title: 'Inicialização e injeção de dependência', slug: 'inicializacao-spring', endpoint: '/api/boot/simulations' },
  { id: 'backend-products', scenario: 'products', title: 'Cadastro de produtos', slug: 'cadastro-de-produtos', endpoint: '/api/simulations' },
  { id: 'backend-crud', scenario: 'crud', title: 'CRUD na escola', slug: 'crud-escolar', endpoint: '/api/school/simulations' },
  { id: 'backend-dto', scenario: 'dto', title: 'DTO e boletim escolar', slug: 'dto-escolar', endpoint: '/api/school/dto/simulations' },
  { id: 'backend-validation', scenario: 'validation', title: 'Validação e tratamento de erros', slug: 'validacao-e-erros', endpoint: '/api/school/validation/simulations' },
  { id: 'backend-jpa', scenario: 'jpa', title: 'Persistência com Spring Data JPA', slug: 'persistencia-jpa', endpoint: '/api/school/jpa/simulations' },
  { id: 'backend-relationships', scenario: 'relationships', title: 'Relacionamentos entre entidades', slug: 'relacionamentos', endpoint: '/api/school/relationships/simulations', stateEndpoint: '/api/school/relationships/state' },
  { id: 'backend-transactions', scenario: 'transactions', title: 'Transações', slug: 'transacoes', endpoint: '/api/school/transactions/simulations', stateEndpoint: '/api/school/transactions/state' },
  { id: 'backend-security', scenario: 'security', title: 'Spring Security', slug: 'spring-security', endpoint: '/api/security/simulations' }
].map((lesson, index) => ({ ...lesson, path: `/modulos/backend/${lesson.slug}`, position: index + 1, required: true }));
/** Lógica cresce uma aula por vez: cada aula nova entra aqui e numa versão nova da trilha. */
export const logicTrail = [
  { id: 'logic-print-input', scenario: 'print-input', title: 'print e input', slug: 'print-e-input', endpoint: '/api/logic/print-input/simulations', stateEndpoint: '/api/logic/print-input/state' },
  { id: 'logic-variables', scenario: 'variables', title: 'Variáveis e tipos', slug: 'variaveis-e-tipos', endpoint: '/api/logic/variables/simulations', stateEndpoint: '/api/logic/variables/state' },
  { id: 'logic-operators', scenario: 'operators', title: 'Operadores aritméticos', slug: 'operadores', endpoint: '/api/logic/operators/simulations', stateEndpoint: '/api/logic/operators/state' },
  { id: 'logic-conditionals', scenario: 'conditionals', title: 'Condicionais', slug: 'condicionais', endpoint: '/api/logic/conditionals/simulations', stateEndpoint: '/api/logic/conditionals/state' },
  { id: 'logic-loops', scenario: 'loops', title: 'Repetição', slug: 'repeticao', endpoint: '/api/logic/loops/simulations', stateEndpoint: '/api/logic/loops/state' },
  { id: 'logic-structures', scenario: 'structures', title: 'Estruturas de dados', slug: 'estruturas-de-dados', endpoint: '/api/logic/structures/simulations', stateEndpoint: '/api/logic/structures/state' },
  { id: 'logic-functions', scenario: 'functions', title: 'Funções', slug: 'funcoes', endpoint: '/api/logic/functions/simulations', stateEndpoint: '/api/logic/functions/state' },
  { id: 'logic-objects', scenario: 'objects', title: 'Orientação a objetos', slug: 'orientacao-a-objetos', endpoint: '/api/logic/objects/simulations', stateEndpoint: '/api/logic/objects/state' }
].map((lesson, index) => ({ ...lesson, path: `/modulos/logica/${lesson.slug}`, position: index + 1, required: true }));
/** Segunda parada do Nivelamento; abre para quem concluiu Lógica. */
export const gitTrail = [
  { id: 'github-commit', scenario: 'commit', title: 'Primeiro commit', slug: 'primeiro-commit', endpoint: '/api/git/commit/simulations', stateEndpoint: '/api/git/commit/state' },
  { id: 'github-history', scenario: 'history', title: 'Histórico e desfazer', slug: 'historico-e-desfazer', endpoint: '/api/git/history/simulations', stateEndpoint: '/api/git/history/state' },
  { id: 'github-remote', scenario: 'remote', title: 'Enviar e baixar', slug: 'enviar-e-baixar', endpoint: '/api/git/remote/simulations', stateEndpoint: '/api/git/remote/state' },
  { id: 'github-branches', scenario: 'branches', title: 'Branches e conflitos', slug: 'branches-e-conflitos', endpoint: '/api/git/branches/simulations', stateEndpoint: '/api/git/branches/state' },
  { id: 'github-pull', scenario: 'pull', title: 'Pull request', slug: 'pull-request', endpoint: '/api/git/pull/simulations', stateEndpoint: '/api/git/pull/state' }
].map((lesson, index) => ({ ...lesson, path: `/modulos/github/${lesson.slug}`, position: index + 1, required: true }));
/** Terceira parada do Nivelamento; abre com as aulas de GitHub, sem exigir a prática. */
export const apiTrail = [
  { id: 'fastapi-first', scenario: 'first', title: 'Primeira API', slug: 'primeira-api', endpoint: '/api/fastapi/first/simulations', stateEndpoint: '/api/fastapi/first/state' },
  { id: 'fastapi-params', scenario: 'params', title: 'Parâmetros', slug: 'parametros', endpoint: '/api/fastapi/params/simulations', stateEndpoint: '/api/fastapi/params/state' },
  { id: 'fastapi-body', scenario: 'body', title: 'Receber dados', slug: 'receber-dados', endpoint: '/api/fastapi/body/simulations', stateEndpoint: '/api/fastapi/body/state' }
].map((lesson, index) => ({ ...lesson, path: `/modulos/fastapi/${lesson.slug}`, position: index + 1, required: true }));
export const lessonByPath = Object.fromEntries([...backendTrail, ...logicTrail, ...gitTrail, ...apiTrail].map(lesson => [lesson.path, lesson.id]));
export const lessonByScenario = Object.fromEntries(backendTrail.map(lesson => [lesson.scenario, lesson.id]));
