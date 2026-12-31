# Contas reais, JWT e sessão

Esta implementação é independente da simulação didática de Spring Security. Contas reais usam e-mail confirmado, senha e papel `LEARNER` atribuído no servidor. Nenhum formulário permite escolher administrador. Os catálogos permanecem públicos; abrir/executar aulas exige conta confirmada e papel LEARNER ou ADMIN. Veja [Permissões e acesso](access-control.md). A trilha do Backend já vincula visualização, quiz, notas e conclusão à conta, conforme [Aprendizado](learning.md). O mapa visual do Backend já está implementado, conforme [Interface](interface.md).

## Como a sessão funciona

1. O navegador pede `GET /api/auth/csrf`. O BFF prepara um cookie HttpOnly e devolve um valor CSRF para o formulário. Esse valor não é credencial de autenticação.
2. Uma mutação precisa de `Origin` igual a `APP_ORIGIN`, JSON e cabeçalho `X-CSRF-Token` correspondente ao cookie. A origem não é calculada a partir de `Host` ou `X-Forwarded-Host` recebidos. `SameSite=Lax` é uma camada adicional.
3. O Next.js chama `/internal/auth/*` na rede privada usando um segredo próprio, `X-Nara-Bff`. Não encaminha cookies, Authorization ou cabeçalhos arbitrários recebidos do navegador.
4. O Spring verifica senha, confirmação e limites. Cria uma sessão absoluta de sete dias, JWT RS256 de até dez minutos e refresh aleatório de 32 bytes. A chave RSA privada é exclusiva do Spring. O JWT contém `sub`, `sid`, `jti`, `iss`, `aud`, `iat`, `nbf` e `exp`, sem senha/e-mail.
5. O BFF cifra as credenciais com AES-256-GCM do Node e guarda o ciphertext em `web_sessions`. O hash do ID da sessão é associado à cifra. A chave é um secret externo ao banco. O navegador recebe somente um ID opaco aleatório, também de 32 bytes.
6. Antes de consultar a conta, o BFF renova credenciais que vencerão em menos de 30 segundos. Um bloqueio PostgreSQL `FOR UPDATE` coordena chamadas da mesma sessão, inclusive em diferentes instâncias. O limite absoluto de sete dias não é estendido.
7. O refresh é armazenado como SHA-256, consumido uma única vez e substituído atomicamente. Seu reuso revoga a sessão inteira. Se a resposta de renovação for perdida, o BFF encerra o registro local: não tenta novamente um refresh cujo consumo ficou incerto.
8. Toda validação JWT verifica assinatura/RS256, emissor, audiência, datas e sessão ativa no PostgreSQL. A validação de datas usa a tolerância padrão do Spring; a expiração da sessão no banco é verificada separadamente. Logout revoga imediatamente a sessão. Logout global e troca/recuperação de senha revogam todas as sessões da conta.

O cookie de produção é `__Host-nara_session`: HttpOnly, Secure, SameSite=Lax, Path=/, sem Domain. `__Host-nara_csrf` usa os mesmos atributos. Em HTTP local os nomes são `nara_session_dev` e `nara_csrf_dev`. O dono do navegador consegue inspecionar cookies; o objetivo é manter JWT/refresh fora do navegador e impedir leitura do cookie por JavaScript. Nenhuma credencial é colocada em URL, localStorage, sessionStorage ou props da página.

A sessão é persistente a reinícios e compartilhada entre instâncias enquanto banco e chaves forem preservados. Trocar `WEB_SESSION_KEY` invalida as sessões web existentes; trocar o par RSA invalida JWTs assinados com o par anterior. A versão atual usa um único par ativo, sem rotação gradual de múltiplas chaves.

## Cadastro, senha e códigos

- Nome: até 120 caracteres. E-mail: até 254, normalizado com trim e letras minúsculas, único. Não remove pontos ou sufixos do endereço.
- Senha: entre 8 e 128 caracteres, com letras, números e símbolo. Não há truncamento. A regra de oito caracteres solicitada foi preservada.
- A proposta inicial mencionava Argon2id. Nesta versão, o encoder estabelecido do Spring usa **PBKDF2-HMAC-SHA256**, salt aleatório de 16 bytes, 600.000 iterações e saída de 256 bits. O identificador `{pbkdf2-nara-v1}` acompanha o hash para permitir evolução. Não usa SHA-256 simples para senhas nem criptografia reversível. O custo deve ser medido na VPS.
- Cadastro cria conta pendente, envia código SMTP e nunca autentica automaticamente. Só é possível entrar depois da confirmação.
- Confirmação e recuperação usam códigos de seis dígitos, válidos por dez minutos e com no máximo cinco tentativas. Novo envio invalida o código anterior. O banco guarda HMAC-SHA256 vinculado ao usuário e finalidade, com segredo independente. Código correto é consumido. Não existem links com tokens/códigos na URL.
- Login de conta inexistente executa verificação contra hash fictício para não pular o custo de senha. A resposta de credencial inválida é genérica, inclusive para conta pendente.
- Cadastro duplicado, reenvio e recuperação não confirmam em seus corpos públicos se existe uma conta. Diferenças de tempo e falhas de SMTP ainda podem revelar atividade; respostas genéricas não são garantia absoluta contra enumeração.
- Os limites são compartilhados no PostgreSQL, em janelas de quinze minutos: cadastro 4 por e-mail; login 10; reenvio/recuperação 3; confirmação/reset 10 solicitações (além das cinco tentativas por código); troca 5; refresh 60. O incremento usa um pool separado de até duas conexões para não disputar uma segunda conexão do pool transacional durante rajadas de login. Há teto global de 500 por ação/janela. O limite global protege recursos, mas pode afetar usuários legítimos; ajustar antes de uma turma grande. Não se confia em IP recebido via cabeçalhos de proxy.
- Limitação por endereço de rede na borda, antifraude/captcha adaptativo e segundo fator para estudantes não foram implementados. Configurar limites no proxy/Coolify conforme a implantação, sem confiar indiscriminadamente em `X-Forwarded-For`.

## Segundo fator do administrador

1. A senha correta de uma conta com papel `ADMIN` não cria sessão. O Spring envia o código e devolve um ticket aleatório de 256 bits; o banco guarda somente o hash.
2. O BFF guarda o ticket em cookie `HttpOnly` de dez minutos (`__Host-nara_admin_login`) e responde apenas `{mfaRequired:true}`.
3. O código é aceito somente com esse ticket, por dez minutos, uma vez e em até cinco tentativas. O reenvio substitui o código anterior. Limites por conta em quinze minutos: cinco envios e dez conferências.
4. A sessão nasce com `auth_sessions.mfa_verified=true`. O papel `ADMIN` é calculado por sessão: sem essa marca, ele não aparece em `me` nem autoriza rotas.

A migração V3 encerra as sessões administrativas anteriores. Redefinir a senha invalida o código pendente e não dispensa o segundo fator. Falha de SMTP responde 503, sem caminho alternativo. `admin_auth_events` registra envio, rejeição e entrada, sem códigos ou tickets; ainda não há tela nem prazo de retenção para esses registros.

Limitação: a recuperação de senha usa o mesmo e-mail. Quem controla a caixa postal do administrador consegue redefinir a senha e receber o código. Proteger essa caixa com verificação em duas etapas; TOTP ou chave de segurança eliminariam essa dependência.

## Mensagens de e-mail

`AccountMail` envia confirmação, redefinição de senha e código administrativo em texto e HTML, sem links nem imagens remotas. O código nunca aparece no assunto. O nome é escapado no HTML e não é usado na confirmação de cadastro, pois foi digitado por alguém ainda não verificado. A data segue o horário de Brasília. A mensagem de redefinição informa que as sessões serão encerradas e o progresso, mantido. Os avisos de suspensão e reativação usam o mesmo modelo, sem código e sem o motivo.

## Endpoints públicos do BFF

Base: próprio domínio da aplicação. Todas as respostas usam `Cache-Control: no-store`. Em cada POST, obter CSRF e enviar `Content-Type: application/json`, `Origin` correto e `X-CSRF-Token`. O browser envia Origin/cookies automaticamente nas chamadas da interface.

| Método e rota | Corpo JSON | Resposta de sucesso |
| --- | --- | --- |
| GET `/api/auth/csrf` | — | 200 `{csrfToken}`; prepara cookie de proteção |
| POST `/api/auth/register` | `{name,email,password}` | 202 `{message}`; envia código se aplicável |
| POST `/api/auth/verify-email` | `{email,code}` | 200 `{message}`; confirmação não cria sessão |
| POST `/api/auth/resend-verification` | `{email}` | 202 `{message}` genérica |
| POST `/api/auth/login` | `{email,password}` | Estudante: 200 `{user:{id,name,email,roles}}` e cookie opaco. Administrador: 200 `{mfaRequired:true}`, sem sessão |
| POST `/api/auth/verify-admin-login` | `{code}` | 200 `{user:{id,name,email,roles}}` e cookie opaco |
| POST `/api/auth/resend-admin-code` | `{}` | 202 `{message}`; o código anterior deixa de valer |
| POST `/api/admin/accounts/<id>/suspend` e `/reactivate` | `{password,reason}` | 200 `{message,notice}`; ver [gestão de contas](access-control.md#gestão-de-contas) |
| POST `/api/admin/accounts/<id>/sessions/<sid>/end` e `/sessions/end-all` | `{}` | 200 `{message}` |
| POST `/api/auth/refresh` | `{}` | 200 `{message}`; renovação também é automática |
| GET `/api/auth/me` | — | 200 `{user:{id,name,email,roles}}` |
| POST `/api/auth/logout` | `{}` | 200 `{message}`; revoga e apaga cookies; aceita sessão já encerrada |
| POST `/api/auth/logout-all` | `{}` | 200 `{message}`; revoga todas e apaga cookies atuais |
| POST `/api/auth/forgot-password` | `{email}` | 202 `{message}` genérica |
| POST `/api/auth/reset-password` | `{email,code,password}` | 200 `{message}`; revoga sessões |
| POST `/api/auth/change-password` | `{currentPassword,password}` | 200 `{message}`; exige sessão e senha atual, revoga todas. Senha atual errada: 403 `INVALID_PASSWORD`, sem encerrar a sessão |

Erros têm `{code,message}`. Principais status: 400 entrada/código inválido; 401 credenciais, conta pendente ou sessão inválidas; 403 origem/CSRF, conta suspensa ou senha de confirmação incorreta; 404 operação inexistente; 413 corpo acima de 16 KiB; 415 conteúdo diferente de JSON; 429 excesso de tentativas; 503 serviço desabilitado/indisponível. O frontend não expõe stack trace nem encaminha o objeto interno de credenciais. A tela `/conta` oferece cadastro, confirmação, login, recuperação, troca de senha e logout atual/global.

## Endpoints internos e documentação OpenAPI

O Spring oferece as mesmas operações em `/internal/auth/<ação>`, exceto `csrf`, que pertence ao BFF. Todas exigem `X-Nara-Bff`; `me`, `logout`, `logout-all` e `change-password` exigem também `Authorization: Bearer <JWT>`. Cookie do navegador não autentica o Spring. Por isso, essas rotas internas são stateless e não usam CSRF do Spring; a verificação CSRF acontece no limite público, no BFF. Rotas desconhecidas são negadas.

`login` interno retorna `{mfaRequired,ticket,expiresAt}` para administrador. Nos demais casos, `login`, `verify-admin-login` e `refresh` internos retornam `{accessToken,refreshToken,accessExpiresAt,expiresAt,user}` **somente ao BFF**. Nunca chamar esses endpoints diretamente da interface. A documentação OpenAPI/Swagger do backend descreve os DTOs e operações no grupo “Contas reais — interno” quando `NARA_AUTH_ENABLED=true`. As rotas públicas e seus corpos/status estão documentados nesta tabela; o Swagger não é publicado pelo proxy do frontend. Swagger acessível diretamente em localhost:8080 continua destinado ao desenvolvimento privado.

## Banco e isolamento

Flyway aplica `backend/src/main/resources/db/migration/V1__accounts_and_sessions.sql`, com `users`, `user_roles`, `auth_sessions`, `refresh_tokens`, `email_challenges`, `web_sessions` e `auth_rate_limits`. `V3__admin_email_second_factor.sql` acrescenta o segundo fator e `admin_auth_events`; `V4__account_management.sql`, a suspensão e `admin_actions`; `V5__case_progress.sql`, o projeto final de Backend; `V6__learning_characters.sql`, o personagem escolhido no mapa do Nivelamento; `V7__github_practice.sql`, a entrega da prática de GitHub. Não usa Hibernate para criar esquema. O backend usa JDBC parametrizado e transações. Senhas, códigos e refresh em claro nunca entram nas tabelas.

O bootstrap Docker cria `nara_backend` e `nara_bff`, sem privilégios de superusuário. O backend possui as tabelas/migrações. O BFF recebe apenas SELECT/INSERT/UPDATE/DELETE em `web_sessions`. O papel do banco não representa aluno/professor/administrador da plataforma. Em PostgreSQL externo, criar os papéis/permissões equivalentes; o grant automático da migração considera o nome `nara_bff`. Não apontar testes para banco de produção.

A limpeza horária remove sessões web vencidas, desafios/contadores expirados e sessões internas expiradas há mais de um dia. Refresh consumido de sessão ainda ativa é mantido para detectar reuso. Sessões revogadas podem permanecer armazenadas até a limpeza; sua presença não significa que ainda sejam aceitas.

## Executar localmente com Docker

Pré-requisitos: Docker Engine/Compose, Bash e OpenSSL.

```bash
./scripts/setup-local-auth.sh
docker compose --profile dev up --build
```

O script cria arquivos ausentes em `.secrets/` e copia `.env.example` para `.env` somente se ainda não existir. Não troca segredos existentes. Diretório local 0700, `.env` 0600. Arquivos individuais de secrets são legíveis pelos UIDs dos containers; outros usuários do host não atravessam o diretório. Em produção, usar secrets do ambiente e política de acesso adequada ao host. Nunca copiar os valores para README, issues ou logs.

Abrir http://localhost:3000/conta. A caixa SMTP local de teste fica em http://localhost:8025: leia o código recebido e confirme o e-mail. Mailpit não manda e-mails externos. Não abrir essa caixa na internet.

Somente o frontend é publicado em 127.0.0.1:3000; PostgreSQL e backend ficam na rede interna. Os secrets são montados por serviço, não copiados nas imagens. Dockerfiles são de múltiplos estágios e executam apps sem root. Os contextos `.dockerignore` excluem `.env`, chaves e dependências/build locais. O volume `postgres_data` guarda os dados; `docker compose down` preserva o volume. **Não usar `down -v` para reiniciar uma instalação com contas reais.**

As credenciais do bootstrap só são aplicadas ao criar volume vazio. Trocar um arquivo de senha não altera automaticamente o usuário já criado no PostgreSQL: rotação exige atualizar o banco e o secret de forma coordenada.

## Executar sem autenticação

`NARA_AUTH_ENABLED` é falso por padrão. Os comandos anteriores `mvn -f backend/pom.xml spring-boot:run` e `cd frontend && npm run dev` continuam iniciando os processos e catálogos sem banco, SMTP ou chaves. As aulas e suas APIs ficam bloqueadas até habilitar/configurar contas nos dois serviços. `/conta` informa que o serviço está desabilitado. Não há usuário padrão, bypass de senha ou cadastro automaticamente confirmado.

## Configuração manual e VPS/Coolify

| Serviço | Variáveis obrigatórias ao habilitar contas |
| --- | --- |
| Spring | `NARA_AUTH_ENABLED=true`, `DATABASE_URL` JDBC, `DATABASE_USER`, `DATABASE_PASSWORD` ou `_FILE`, `JWT_PRIVATE_KEY_FILE` PKCS#8, `JWT_PUBLIC_KEY_FILE` X.509, `BFF_INTERNAL_SECRET` ou `_FILE`, `EMAIL_CHALLENGE_SECRET` ou `_FILE`, `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`; opcional: `GITHUB_TOKEN`, para a prática de GitHub |
| Next.js | `NARA_AUTH_ENABLED=true`, `SPRING_API_URL` interno, `BFF_DATABASE_URL` PostgreSQL ou `_FILE`, `BFF_INTERNAL_SECRET` ou `_FILE`, `WEB_SESSION_KEY` ou `_FILE` (32 bytes Base64), `APP_ORIGIN` exata |
| SMTP | `SMTP_USER`, `SMTP_PASSWORD` ou `_FILE` se o provedor exigir; `SMTP_STARTTLS=true`. A implementação exige STARTTLS com verificação da identidade do servidor, não SMTPS implícito na porta 465. |

Configurar o mesmo segredo BFF nos dois serviços. Chaves e conexões são lidas em runtime, nunca em `NEXT_PUBLIC_*` ou argumentos de build. `SPRING_API_URL` agora é lido em cada chamada; o rewrite genérico foi removido. O proxy das simulações aceita somente caminhos/métodos existentes. Catálogos são públicos; execução e estados exigem sessão, com JWT encaminhado pelo servidor e CSRF/origem verificados em POST. Não encaminha cookies ou Authorization arbitrário do browser.

### Arquivos `.env`

| Arquivo | Quem lê | Modelo |
| --- | --- | --- |
| `.env` na raiz | Somente o Docker Compose | `.env.example` |
| `backend/.env` | Spring, quando o diretório de trabalho é `backend/` | `backend/.env.example` |
| `frontend/.env` | Next.js, em execução manual | `frontend/.env.example` |

Copiar o modelo e reiniciar o processo após alterar valores. Variáveis de ambiente do sistema têm prioridade sobre os arquivos. Os arquivos `.env` não são versionados nem entram nos contextos Docker; portanto, as opções abaixo só valem em um container se forem declaradas no serviço do Compose/Coolify.

| Variável do Spring | Padrão | Uso |
| --- | --- | --- |
| `SERVER_ADDRESS` / `SERVER_PORT` | `0.0.0.0` / `8080` | Interface e porta. Na VPS sem Docker, preferir `127.0.0.1` para não expor o backend. |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Origens separadas por vírgula, aplicadas às rotas do `SimulationController`. O uso normal passa pelo BFF e não depende de CORS. |
| `SWAGGER_ENABLED` / `API_DOCS_ENABLED` | `true` / `true` | Usar `false` em produção para esconder a interface e a especificação. |

### Produção com Docker

Para produção, configurar domínio HTTPS e SMTP real; atualizar `.env` e secrets antes de iniciar:

```bash
docker compose -f compose.yaml -f compose.production.yaml up --build -d
```

O override obriga cookies Secure e rejeita HTTP para a origem. O modo HTTP local do arquivo base é exclusivo para testes. No Coolify, conectar somente o frontend ao proxy HTTPS e não publicar backend/banco. `APP_ORIGIN` deve ser exatamente a origem externa, sem caminho e com protocolo correto. O teste de processo privado é `GET /health` do backend; ele não devolve detalhes de conexão. O frontend pode iniciar antes do backend terminar: nesse intervalo informa indisponibilidade, sem autorizar por contingência.

Antes de receber contas reais: configurar remetente autorizado/entregabilidade SMTP, backups com teste de restauração, TLS/proxy, política de retenção e monitoramento sem credenciais. Não foi realizado deploy na VPS. Imagens base devem ser fixadas por digest e atualizadas de forma controlada no ambiente de produção.

## Verificação

```bash
mvn -f backend/pom.xml test
node --test frontend/tests/*.test.mjs
cd frontend && npm run build
```

Integração com PostgreSQL 16 instalado localmente, sem Docker (cria uma instância temporária em loopback e a remove ao terminar):

```bash
./scripts/test-auth-integration.sh
```

Os testes `AuthIntegrationTest`, `AdminMfaIntegrationTest`, `AdminDashboardIntegrationTest`, `AdminAccountsIntegrationTest` e `CaseIntegrationTest` são executados apenas quando `NARA_AUTH_TEST_DATABASE_URL` existe, configurada pelo script. Usam SMTP mockado, banco real, chaves temporárias e transações reais. O teste adicional do navegador é ativado com `NARA_TEST_BROWSER=true`, exige um build prévio do frontend e Playwright/Chromium instalados. O script empacota o backend automaticamente. Resolve `@playwright/test` a partir do frontend ou aceita `PLAYWRIGHT_MODULE` com o caminho absoluto de uma instalação existente:

```bash
# Depois de instalar @playwright/test e seu Chromium no ambiente de desenvolvimento:
(cd frontend && npm run build)
NARA_TEST_BROWSER=true ./scripts/test-auth-integration.sh
# Projeto final de Backend, em computador e celular:
NARA_TEST_BROWSER=case ./scripts/test-auth-integration.sh -DskipTests
# Aulas 1 e 2 de Lógica, em computador e celular:
NARA_TEST_BROWSER=logic ./scripts/test-auth-integration.sh -DskipTests
# Mapa do Nivelamento, personagem e aula 3:
NARA_TEST_BROWSER=leveling ./scripts/test-auth-integration.sh -DskipTests
# Aula 4, com o personagem andando:
NARA_TEST_BROWSER=conditionals ./scripts/test-auth-integration.sh -DskipTests
# Aula 5, com a fila andando:
NARA_TEST_BROWSER=loops ./scripts/test-auth-integration.sh -DskipTests
# Aula 6, com o palpite e as caixas:
NARA_TEST_BROWSER=structures ./scripts/test-auth-integration.sh -DskipTests
# Aula 7, com a máquina da oficina:
NARA_TEST_BROWSER=functions ./scripts/test-auth-integration.sh -DskipTests
# Aula 8, com os robôs e o fim da trilha no mapa:
NARA_TEST_BROWSER=objects ./scripts/test-auth-integration.sh -DskipTests
# Aula 1 de GitHub, com o estúdio de fotos e o pré-requisito de Lógica:
NARA_TEST_BROWSER=git-commit ./scripts/test-auth-integration.sh -DskipTests
# Aula 2 de GitHub, com o arquivo de fotos:
NARA_TEST_BROWSER=git-history ./scripts/test-auth-integration.sh -DskipTests
# Aula 3 de GitHub, com o correio:
NARA_TEST_BROWSER=git-remote ./scripts/test-auth-integration.sh -DskipTests
# Aula 4 de GitHub, com as duas bancadas:
NARA_TEST_BROWSER=git-branches ./scripts/test-auth-integration.sh -DskipTests
# Aula 5 de GitHub, com a revisão do pull request:
NARA_TEST_BROWSER=git-pull ./scripts/test-auth-integration.sh -DskipTests
# Prática de GitHub, com um GitHub simulado:
NARA_TEST_BROWSER=git-practice ./scripts/test-auth-integration.sh -DskipTests
# Aula 1 de FastAPI, com a biblioteca e as instalações nas Teorias:
NARA_TEST_BROWSER=api-first ./scripts/test-auth-integration.sh -DskipTests
# Aula 2 de FastAPI, com as estantes:
NARA_TEST_BROWSER=api-params ./scripts/test-auth-integration.sh -DskipTests
# Aula 3 de FastAPI, com o recebimento de livros:
NARA_TEST_BROWSER=api-body ./scripts/test-auth-integration.sh -DskipTests
# NARA_TESTS=NomeDaSuite executa só uma suíte; NARA_TEST_SKIP_BUILD=true usa o JAR já empacotado.
# Alternativa: PLAYWRIGHT_MODULE=/caminho/para/playwright/driver/package
```

O teste automatiza cadastro/SMTP/confirmação/login, segundo fator administrativo, recuperação de senha, recarregamento, acesso restrito ao banco, cookies, CSRF/origem, renovação concorrente e automática, logout e responsividade. No GitHub, o workflow de CI instala o Playwright em versão fixa somente na máquina temporária. A instalação de Playwright é opcional e não integra a imagem de produção. Nenhum teste exige senhas reais ou envia e-mails externos.

Os testes cobrem confirmação, hashes, limites e rajada de login, uso único/expiração de código, validação de claims e limite absoluto, renovação/reuso concorrente, logout atual/global, troca/recuperação, isolamento entre contas e fronteira interna. Os testes Node verificam os utilitários de armazenamento. Os resultados efetivamente executados e suas limitações estão registrados no README.

## Fontes técnicas

- [Spring Security: JWT](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html)
- [Spring Security: armazenamento de senha](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)
- [Node.js: crypto](https://nodejs.org/api/crypto.html)
- [PostgreSQL: bloqueios explícitos](https://www.postgresql.org/docs/16/explicit-locking.html)

## Primeiro administrador

Provisionamento autorizado no servidor por `scripts/create-admin.sh` e CLI `AdminBootstrap`, sem endpoint público nem credenciais padrão. Detalhes de entrada privada, confirmação pelo operador, idempotência e recusa de sobrescrita estão em [Permissões e acesso](access-control.md#provisionar-o-primeiro-administrador).
