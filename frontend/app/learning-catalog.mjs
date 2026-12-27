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
  { id: 'logic-operators', scenario: 'operators', title: 'Operadores aritméticos', slug: 'operadores', endpoint: '/api/logic/operators/simulations', stateEndpoint: '/api/logic/operators/state' }
].map((lesson, index) => ({ ...lesson, path: `/modulos/logica/${lesson.slug}`, position: index + 1, required: true }));
export const lessonByPath = Object.fromEntries([...backendTrail, ...logicTrail].map(lesson => [lesson.path, lesson.id]));
export const lessonByScenario = Object.fromEntries(backendTrail.map(lesson => [lesson.scenario, lesson.id]));
