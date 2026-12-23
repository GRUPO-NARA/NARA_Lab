# Permissões e acesso — etapa 1

O catálogo permanece público. As dez simulações de Backend e as duas de Inteligência Artificial exigem login com conta confirmada e papel real `LEARNER` ou `ADMIN`. Uma conta existente sem esses papéis não recebe permissão por estar autenticada. `INSTRUCTOR` permanece reservado e não habilita acesso nesta etapa.

## Matriz de acesso

| Recurso | Visitante/conta pendente | LEARNER confirmado | ADMIN confirmado |
| --- | --- | --- | --- |
| Início, Como funciona e catálogos | Permitido | Permitido | Permitido |
| Páginas das simulações | Login necessário | Conforme pré-requisitos da trilha | Permitido |
| Executar simulações e consultar estados iniciais | Negado | Conforme pré-requisitos da trilha | Permitido |
| `/admin` e `/api/admin/access` | Negado | Negado | Permitido |
| Escolher papel administrativo no cadastro | Negado | Negado | Negado |

A confirmação de e-mail já é exigida no login e na validação da sessão/JWT. Os perfis da aula de Spring Security (aluno/professor/visitante), matrículas fictícias e papéis enviados em JSON/cabeçalhos não determinam o acesso da conta real.

## Proteção no servidor

- Cada página de simulação executa `requirePageAccess` antes de renderizar o simulador e tem `dynamic = 'force-dynamic'`. O catálogo continua estático/público. A autorização não fica somente no layout, que pode ser reutilizado pelo roteador.
- A sessão opaca é consultada pelo BFF, renovada quando necessário e validada pelo Spring. A presença de um cookie sozinho não libera a página. O usuário retornado pelo Spring contém os papéis atuais do banco, não apenas os dados guardados no momento do login.
- O Spring valida Bearer JWT e consulta `user_roles` em cada requisição autenticada, produzindo authorities `ROLE_LEARNER`/`ROLE_ADMIN`. Headers como `X-Role` e alterações no frontend não são fontes de permissão. Não é necessário renovar o JWT para aplicar remoção de papel.
- Não existem credenciais de administrador fixas. O cadastro público continua atribuindo somente `LEARNER`. A conta inicial administrativa pode ser criada pelo comando local `scripts/create-admin.sh`, autorizado pelo operador do servidor. O papel `ADMIN` só é efetivo em sessão aberta com o código enviado por e-mail; promover uma conta não eleva sessões já abertas. Operações de gestão continuam em etapas posteriores.
- Nenhum erro de banco, serviço ou configuração libera acesso. Com `NARA_AUTH_ENABLED=false`, o processo ainda inicia e publica catálogos, documentação e healthcheck, mas as operações protegidas são negadas. Para usar as aulas agora é necessário configurar contas nos dois serviços, PostgreSQL e SMTP, conforme [autenticação](authentication-implementation.md).

## APIs

| Operação | Regra |
| --- | --- |
| GET `/api/scenarios` e catálogos de IA/escola/boot/security/http-bridge | Público |
| POST `/api/simulations` e demais endpoints `simulations` existentes | LEARNER ou ADMIN |
| GET `/api/school/relationships/state` | LEARNER ou ADMIN |
| GET `/api/school/transactions/state` | LEARNER ou ADMIN |
| GET `/api/admin/access` no BFF | ADMIN |
| GET `/internal/admin/access` no Spring | Bearer de ADMIN; não publicado pelo proxy genérico |

O BFF mantém uma lista exata de caminhos/métodos. Nos endpoints protegidos ele recupera o JWT no servidor e o encaminha ao Spring. Não aceita Authorization ou papéis arbitrários enviados pelo navegador como substituto da sessão. Os catálogos são encaminhados sem credenciais.

Toda execução POST pelo navegador exige também `Origin` correta, cookie CSRF e `X-CSRF-Token`. `simulation-fetch.mjs` prepara essa proteção automaticamente. As APIs internas do Spring usam Bearer, sem autenticação por cookie; seu limite de CSRF continua no BFF. Corpo de simulação limitado a 256 KiB. Respostas privadas usam `no-store`.

Sem identidade válida: **401**. Conta autenticada sem papel suficiente: **403**. CSRF/origem inválida: **403**, mesmo que ainda não haja login. Serviço de contas desabilitado/indisponível no BFF: **503**, sem bypass. Caminho fora da lista pública: **404**. Esses status são da API real; não se confundem com `simulatedResponse.status`, que continua descrevendo o resultado didático. Por exemplo, um estudante real autenticado pode executar a aula do visitante do CCT e receber HTTP 200 real com negativa didática 401.

O OpenAPI do Spring anuncia Bearer nas execuções/estados e no acesso administrativo quando contas estão habilitadas. O Swagger é uma ferramenta privada de desenvolvimento: a execução sem credencial real agora recebe 401; não se deve copiar JWT para o frontend. O fluxo usual é entrar em `/conta` e executar a aula pela interface.

## Entrada e retorno ao destino

1. Visitante abre uma aula ou `/admin`.
2. O servidor redireciona para `/conta?next=<caminho interno conhecido>`.
3. Cadastro, confirmação e login conservam o destino enquanto o visitante permanece nessa página.
4. Login bem-sucedido faz navegação completa para o destino, revalidando a sessão no servidor.
5. Sem destino, estudante vai a `/meu-aprendizado` e administrador vai a `/admin`.
6. Estudante tentando `/admin` é encaminhado à página de acesso negado; a API administrativa retorna 403.
7. Serviço indisponível encaminha à página de indisponibilidade, sem renderizar a aula. Sessão vencida durante nova execução leva de volta ao login preservando a aula.

`safeReturnPath` aceita somente uma lista de páginas existentes: não aceita domínios externos, `//host`, caminhos de API ou segmentos codificados/desconhecidos. Apenas o caminho da página aparece em `next`; nenhuma senha, código, JWT ou cookie vai para a URL. Query de configuração e posição exata da reprodução não são persistidas por esse mecanismo.

Quando a sessão é encerrada em outro dispositivo, uma aula já carregada pode continuar visível até nova navegação/execução; isso não autoriza novas chamadas ao backend. Imagens e código didático distribuídos ao navegador não são considerados conteúdo confidencial. O progresso persistente e a correção do quiz no servidor já estão implementados na [etapa de aprendizado](learning.md), com ordem, pré-requisitos e uma trilha ativa por estudante.

## Dashboard administrativo

`/admin` mostra totais de estudantes, sem nomes ou e-mails. A página é montada no servidor: o Next.js consulta `GET /internal/admin/dashboard?period=2026-1` no Spring, que exige `ADMIN` com segundo fator. Não há rota pública equivalente no BFF. `/api/admin/access` continua confirmando a permissão.

| Indicador | Regra |
| --- | --- |
| Estudante | Conta com `LEARNER` e sem `ADMIN` |
| Período | Semestre de **cadastro** (jan–jun, jul–dez), no horário de Brasília. Conclusões posteriores contam no semestre de entrada |
| Iniciaram | Executaram ao menos uma simulação; só escolher a trilha não conta |
| Em andamento | Iniciaram e não concluíram, inclusive com trilha pausada |
| Taxa de conclusão | Concluintes ÷ quem iniciou; vazia enquanto ninguém iniciou |
| Por aula | Estudantes distintos que assistiram até o fim e que foram aprovados no quiz |

Módulos sem trilha avaliativa, como Inteligência Artificial, aparecem como “sem acompanhamento”, sem zeros. Evolução por período de atividade ainda não existe. Um período com poucos estudantes pode permitir deduzir a situação de uma pessoa, mesmo sem nomes.

## Gestão de contas

`/admin/contas` lista contas com busca e filtro; `/admin/contas/<id>` mostra sessões abertas e histórico. Exige `ADMIN` com segundo fator.

| Situação | Regra |
| --- | --- |
| Pendente | E-mail ainda não confirmado |
| Ativa | E-mail confirmado e sem suspensão |
| Suspensa | `users.suspended_at` preenchido; prevalece sobre as demais |

- **Suspender** encerra as sessões na mesma transação e bloqueia login, renovação e qualquer JWT já emitido. Progresso e notas são mantidos, e a pessoa continua nos totais do dashboard.
- **Reativar** libera novo login; sessões antigas continuam encerradas. Recuperar a senha não reativa a conta.
- As duas ações exigem motivo e a senha do administrador, com limite de vinte confirmações por quinze minutos. Encerrar sessões exige apenas confirmação na tela.
- **Contas `ADMIN` são protegidas:** aparecem na lista, mas não podem ser alteradas, inclusive a própria.
- O login só informa a suspensão a quem acertou a senha (`403 ACCOUNT_SUSPENDED`).
- O estudante recebe um aviso por e-mail **sem o motivo**. Falha de envio não desfaz a ação e é informada na tela. Endereços nunca confirmados não recebem aviso.
- `admin_actions` registra administrador, conta, ação, motivo e data na mesma transação: sem registro, a ação é desfeita. A tela mostra as últimas cinquenta. Não há prazo de retenção definido, e contas com histórico não podem ser excluídas do banco sem antes decidir o destino desse registro.

A busca usa o endereço da página (`?busca=`); um proxy que registre URLs completas gravará nomes ou e-mails pesquisados. As sessões mostram somente início e validade: aparelho, navegador e IP não são coletados. Excluir contas, promover administradores, editar dados do estudante e ações em massa ficaram fora desta etapa.

## Provisionamento e testes

O bootstrap controlado da primeira conta administrativa já está disponível por CLI local. O [segundo fator por e-mail](authentication-implementation.md#segundo-fator-do-administrador) e a auditoria do login administrativo também. Não há endpoint público de promoção de papel. Os testes atribuem/removem `ADMIN` diretamente apenas em um banco temporário isolado para verificar as regras.

## Verificação

- Testes de contrato das simulações que usam Spring completo recebem identidade de teste `LEARNER` explicitamente. Isso não cria conta ou bypass em execução normal.
- `AccessWithoutAccountsTest` comprova que desabilitar contas não abre simulações nem administração.
- `AuthIntegrationTest` usa PostgreSQL real e testa as operações protegidas, conta pendente, estudante/admin, papel ausente/reservado, cabeçalho forjado, remoção de papel sem renovar JWT e sessão revogada, além dos fluxos de autenticação anteriores.
- `AdminAccountsIntegrationTest` testa a gestão de contas: suspensão, reativação, proteção de administradores, sessões, auditoria, avisos, busca e paginação.
- `AdminDashboardIntegrationTest` testa as regras da tabela acima, o acesso, a virada de semestre em Brasília e a ausência de dados pessoais.
- `AdminMfaIntegrationTest` testa o segundo fator: ausência de sessão só com a senha, tentativas, expiração, reenvio, reuso, papel concedido a sessão sem código, migração e mensagens.
- Testes Node de `access-policy` verificam retorno seguro e regras de papel.
- O teste Chromium visita as 12 aulas como visitante, verifica redirecionamento, rejeição das APIs, cadastro/confirmacão/login, retorno à aula e execução com CSRF, negativa administrativa para estudante, papel real de ADMIN, remoção de papel e destino externo rejeitado.

Comandos e pré-requisitos do teste PostgreSQL/Chromium estão em [autenticação](authentication-implementation.md). O teste de navegador pode ser executado isoladamente depois do build com `NARA_TEST_BROWSER=true ./scripts/test-auth-integration.sh -DskipTests`; esse modo não substitui os testes Java.

Validação da etapa: 50 testes gerais do backend, 12 testes PostgreSQL, 26 testes Node, build de produção e fluxo Chromium passaram. O teste Chromium usou SMTP local de teste e banco temporário; não foi criado usuário administrativo na instalação do grupo nem realizado deploy.

## Provisionar o primeiro administrador

Na raiz, com acesso ao Docker e as configurações locais já preparadas:

```bash
./scripts/create-admin.sh
```

O comando lê `.secrets/admin-bootstrap.json`, arquivo privado fora do Git e dos contextos Docker, com `name`, `email` e `password`. Não coloque senha em argumentos de terminal, README, código ou variáveis públicas. Para outra instalação, prepare esse JSON em editor local com permissão 0600 dentro de `.secrets/` (0700); nenhum valor real é versionado.

O script reconstrói/inicia somente o backend e suas dependências necessárias, preserva o volume e executa `AdminBootstrap` dentro do container. Os dados entram por stdin; a CLI não inicia servidor HTTP nem SMTP e não expõe endpoint de provisionamento. Depois do sucesso, o script remove o JSON de entrada. Em erro, preserva-o para nova tentativa. A mensagem de sucesso ocorre somente após confirmar a transação no banco.

O administrador recebe somente o papel ADMIN (que também permite usar as aulas), hash PBKDF2 normal da plataforma e e-mail marcado como confirmado pela operação explícita do responsável pelo servidor. Cadastro público continua exigindo o código de e-mail e nunca pode escolher ADMIN. Não há criação automática durante boot, senha padrão, alteração de senha existente ou promoção silenciosa de estudante.

Repetir com a mesma conta ADMIN confirmada e senha correta não modifica os dados. E-mail existente como conta comum, senha divergente ou outro administrador já provisionado fazem a operação falhar sem modificar contas. Um bloqueio transacional PostgreSQL serializa tentativas simultâneas de criar o primeiro administrador.

Depois de provisionar, entre em `/conta`; sem destino pendente, informe a senha e o código recebido por e-mail; o login de ADMIN leva a `/admin`. O endereço provisionado precisa receber mensagens: sem SMTP, o administrador não entra. No ambiente local, o código aparece no Mailpit. O provisionamento não substitui as próximas entregas de segurança administrativa.

Validação do bootstrap: dois novos testes PostgreSQL passaram (criação/idempotência/recusa de sobrescrita e CLI por stdin sem exposição de credenciais). O carregamento da CLI pelo JAR executável também foi verificado. A conta da instalação local ainda depende de executar o comando com acesso ao Docker; esta sessão não possui essa permissão.
