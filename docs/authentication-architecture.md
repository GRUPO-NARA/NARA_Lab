# Proposta de autenticação e infraestrutura do NARA Lab

Status: proposta original, agora implementada na primeira versão de contas reais. Consulte [Implementação e operação](authentication-implementation.md) para o comportamento efetivo, comandos, endpoints e limites. A proposta abaixo é preservada como referência; a versão atual usa PBKDF2 do Spring em lugar da sugestão inicial Argon2id. As simulações continuam independentes das contas reais.

## Arquitetura proposta

Browser → Next.js (interface e Backend for Frontend, BFF) → Spring Boot/Spring Security → PostgreSQL.

A interface acessa apenas rotas do próprio domínio. O Next.js atua como intermediário para o backend. JWT de acesso e refresh token ficam no servidor; o navegador recebe apenas um identificador opaco de sessão em cookie. Esse identificador também é uma credencial: pode ser visto pelo dono do navegador nas ferramentas de desenvolvimento. Não é possível autenticar continuamente um navegador sem algum mecanismo que identifique suas requisições.

O cookie de produção será HttpOnly, Secure e SameSite=Lax, sem Domain compartilhado e com Path=/; preferir o prefixo __Host-. HttpOnly impede leitura pelo JavaScript, mas não torna o cookie invisível no navegador nem elimina todos os efeitos de XSS. Desenvolvimento HTTP local exige uma configuração separada, que não pode ser usada em produção.

O BFF deve armazenar os tokens em armazenamento de sessão no servidor, compartilhado entre instâncias e persistente a reinícios; não apenas em variável de processo. Inicialmente pode usar PostgreSQL, com tokens criptografados e chave fora do banco. O identificador de sessão é aleatório e armazenado como hash. Não usar JWT ou refresh token em localStorage, sessionStorage, URL, HTML, propriedades de componentes ou respostas do BFF ao navegador.

Essa arquitetura acrescenta complexidade. Se a exigência mudar para apenas impedir leitura dos tokens pelo JavaScript, cookies HttpOnly contendo tokens seriam outra arquitetura possível, mas os tokens ainda chegariam ao navegador. A proposta BFF atende ao requisito mais restritivo.

## Identidade, senha e e-mail

- Login com e-mail e senha. E-mail único normalizado conforme regra consistente, sem reescrever partes válidas de forma arbitrária.
- Regra solicitada: mínimo de oito caracteres, com letras, números e caracteres especiais. Sugestão para decisão antes da implementação: elevar o mínimo para 12. Permitir senhas longas e não truncar silenciosamente.
- Usar PasswordEncoder com hash adaptativo e salt; proposta inicial Argon2id. Armazenar somente o hash da senha, nunca a senha ou uma criptografia reversível dela. Parâmetros devem ser medidos no ambiente de execução.
- Cadastro público não escolhe papel administrativo. Conta inicial é de estudante da plataforma; instrutor e administrador são atribuições controladas no servidor.
- Perfis reais da plataforma são independentes de aluno/professor/visitante escolhidos na simulação do CCT. Selecionar professor na aula não altera o privilégio da conta.
- Para confirmação de e-mail, enviar código de uso único por SMTP e receber o código por POST. O usuário abre seu aplicativo de e-mail e digita o código no NARA Lab. Não é necessária integração específica com Gmail ou outro aplicativo.
- Proposta: confirmação exigida antes de conceder acesso autenticado à trilha. Confirmação cadastral não é segundo fator a cada login; MFA é uma funcionalidade distinta.
- Códigos de confirmação e recuperação têm validade curta, limite de tentativas e controle de reenvio. Guardar verificador derivado com segredo do servidor, como HMAC, em vez de código em texto. Novo código invalida o anterior.
- Recuperação de senha responde de forma genérica, sem confirmar publicamente quais e-mails possuem conta. Tokens, códigos, senhas e cookies não devem aparecer nos logs.

## JWT, renovação e encerramento

- JWT é uma credencial assinada, não uma sessão completa nem um lugar para dados secretos. Sua assinatura não criptografa o conteúdo.
- Proposta inicial: JWT de acesso de dez minutos; refresh token aleatório de sete dias. Os prazos são configuráveis e devem ter limites absolutos.
- Emitir e validar JWT com suporte do Spring Security/Jose, validando assinatura, algoritmo permitido, expiração, emissor e audiência. Incluir identificador do usuário e da sessão; evitar dados pessoais desnecessários.
- Chave privada de assinatura fica no backend como secret; não é compartilhada com o browser. O BFF não precisa da chave privada para encaminhar o JWT.
- Refresh token é rotativo e de uso único. O backend guarda seu hash e acompanha a família de renovação; reutilização invalida a sessão pertinente. A rotação deve ser atômica e o BFF deve coordenar renovações concorrentes da mesma sessão.
- Logout revoga a sessão e os refresh tokens relacionados e elimina a sessão do BFF e o cookie. Logout global e recuperação/troca de senha podem revogar todas as sessões do usuário.
- Para revogação imediata, validar também se a sessão referenciada pelo JWT permanece ativa. Apenas apagar o cookie não invalida um JWT já emitido. Esse desenho mantém estado de sessão mesmo usando JWT.

## Endpoints planejados

As rotas públicas abaixo passam pelo BFF. No cadastro e login, o navegador recebe informação sobre usuário/estado e cookie opaco; nunca recebe o JSON interno contendo JWT e refresh token. O Spring oferece as operações correspondentes apenas na rede interna. Endpoints de autenticação devem usar respostas sem cache.

| Método e rota pública | Responsabilidade |
| --- | --- |
| GET /api/auth/csrf | Preparar a proteção CSRF do navegador; seu valor não é um token de autenticação. |
| POST /api/auth/register | Validar cadastro, criar conta pendente e iniciar confirmação de e-mail. |
| POST /api/auth/verify-email | Validar código e confirmar o e-mail, uma única vez. |
| POST /api/auth/resend-verification | Reenviar código respeitando validade e limites. |
| POST /api/auth/login | Conferir credenciais e estado da conta; criar sessão após os requisitos. |
| POST /api/auth/refresh | Renovar as credenciais no servidor e rotacionar o refresh token. |
| GET /api/auth/me | Retornar os dados públicos da conta autenticada. |
| POST /api/auth/logout | Encerrar a sessão atual. |
| POST /api/auth/logout-all | Encerrar todas as sessões da conta autenticada. |
| POST /api/auth/forgot-password | Iniciar recuperação por código, com resposta genérica. |
| POST /api/auth/reset-password | Validar código, redefinir senha e revogar sessões. |
| POST /api/auth/change-password | Trocar senha após conferir identidade e senha atual. |

O contrato detalhado de corpos, status, validações e exemplos deve acompanhar a implementação em OpenAPI/Swagger e README. Erros terão formato consistente, sem stack traces, credenciais ou detalhes internos de conexão. Excesso de tentativas resulta em 429; negativas de autenticação e autorização usam 401/403 no contrato JSON da plataforma.

## Banco de dados

PostgreSQL com migrações Flyway, sem depender de criação/alteração automática de tabelas pelo Hibernate em produção.

| Estrutura | Dados principais |
| --- | --- |
| users | ID, nome, e-mail único, hash da senha, confirmação, estado da conta e datas. |
| user_roles | Papéis reais, atribuídos por operações controladas. |
| auth_sessions | Usuário, validade, revogação e identificador de sessão. |
| refresh_tokens | Hash, família, validade, uso e revogação. |
| email_challenges | Finalidade, verificador do código, validade, uso e tentativas. |
| web_sessions | Sessão opaca do BFF, tokens criptografados, expiração e dados de proteção CSRF. |

Separar credenciais de banco e privilégios do BFF e do backend sempre que possível; não fornecer a senha de administrador do PostgreSQL aos serviços da aplicação. A chave de criptografia das sessões não deve ficar nas próprias tabelas.

Tentativas de quizzes e progresso serão modelados em migrações posteriores, vinculados ao usuário. A correção e o desbloqueio por nota serão responsabilidade do backend; pontuação enviada pelo navegador não é fonte confiável.

## Docker e ambientes

Três serviços principais no Compose: postgres, backend e frontend. Cada aplicação terá Dockerfile de múltiplos estágios, execução sem usuário root quando suportado e configuração por ambiente.

- PostgreSQL usa volume persistente e healthcheck. A porta não é publicada para a internet.
- Backend acessa o banco pela rede interna e inicia após a disponibilidade necessária, aplicando migrações. Em produção, não publicar diretamente sua porta para contornar o BFF.
- Frontend é a entrada HTTP da aplicação. Em produção, o proxy do ambiente de deploy termina HTTPS; localmente pode usar localhost:3000 com as diferenças de cookie documentadas.
- Configurar endereço interno do backend em tempo de execução. O proxy atual de todos os caminhos /api não deve continuar encaminhando indiscriminadamente rotas sensíveis; substituir pelo BFF com rotas e métodos permitidos.
- Credenciais de banco, SMTP e chaves são fornecidas na execução, nunca incorporadas às camadas de build, imagens ou bundle do navegador.
- SMTP de produção é configurado conforme o provedor. Mailpit pode ser um serviço opcional, exclusivo do desenvolvimento, sem publicar a caixa de testes em produção.
- Volume persistente não substitui backup. Definir backup e restauração do PostgreSQL antes de receber usuários reais.

## Proteções ligadas ao fluxo

HTTPS em produção; proteção CSRF nos endpoints públicos que usam o cookie de sessão, inclusive operações de autenticação pertinentes; verificação de origem e política de acesso ao próprio domínio. SameSite é defesa adicional, não substitui sozinho CSRF. O backend interno valida Bearer JWT e não deve confiar em cabeçalhos ou papéis arbitrários vindos do browser.

Limitar tentativas de login, confirmação, reenvio e recuperação. A chave do limite precisa ser adequada ao endpoint e ao cenário de várias instâncias. Documentar como endereço do cliente e cabeçalhos do proxy são aceitos, sem confiar indiscriminadamente em X-Forwarded-For.

## Segredos e versionamento

O .gitignore atual já exclui .env e .env.*, permitindo somente templates .example. A verificação desta definição não encontrou arquivos .env rastreados pelo Git.

Na implementação, acrescentar .dockerignore nos contextos de build para excluir arquivos .env e chaves. Não colocar segredos em frontend/public, variáveis NEXT_PUBLIC_*, argumentos de build, Dockerfile ou compose versionado. Usar arquivos .env locais fora do versionamento para desenvolvimento e secrets do ambiente de deploy ou arquivos montados com acesso restrito em produção.

Os templates conterão apenas nomes, comentários e valores fictícios. .gitignore não protege um segredo já versionado: exposição anterior exige revogação/rotação, além da correção do arquivo.

## Ordem proposta de implementação

1. PostgreSQL, Flyway, Dockerfiles/Compose, templates e isolamento de segredos.
2. Cadastro, hash de senha, envio e confirmação por e-mail.
3. Login, JWT, sessões no servidor, BFF, renovação e proteção CSRF.
4. Logout, revogação e recuperação/troca de senha.
5. OpenAPI, testes de autenticação/autorização, renovação concorrente, códigos e isolamento entre contas.
6. Tentativas e progresso dos quizzes; depois, mapa com checkpoints.

## Fontes técnicas

- [Spring Security — armazenamento de senhas](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)
- [Spring Security — validação JWT](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html)
- [Spring Security — CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)
- [OWASP — gestão de sessões](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [Docker Compose — secrets](https://docs.docker.com/compose/how-tos/use-secrets/)
- [Docker — contexto de build e dockerignore](https://docs.docker.com/build/concepts/context/#dockerignore-files)
