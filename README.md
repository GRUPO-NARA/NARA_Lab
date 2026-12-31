# NARA Lab

**Aprenda computação observando o que acontece dentro de um sistema.** Simulações em pixel art conectam personagens, código, dados e decisões, com explicações para iniciantes e uma trilha de estudos por conta.

O menu de perfil reúne Início, Meu aprendizado, Minha conta e [Sobre o NARA](docs/interface.md). No header ficam Como funciona, Módulos e o ícone de perfil.

## Como estudar

```mermaid
flowchart TD
    A[Conhecer os módulos] --> B[Entrar com e-mail confirmado]
    B --> C[Meu aprendizado]
    C --> D[Executar a próxima simulação]
    D --> E[Visualizar todas as etapas]
    E --> F[Responder ao quiz]
    F --> G{Acertou pelo menos 75%?}
    G -->|Sim| H[Salvar conclusão e liberar a próxima]
    G -->|Ainda não| I[Revisar recomendações e tentar novamente]
    I --> F
    H --> C
```

O [mapa interativo de Backend](docs/interface.md) apresenta as dez fases em um campus pixel art, com estados reais do aprendizado, opção de lista e navegação por toque/teclado. A marca geométrica NARA Lab está aplicada no header e nos simuladores.

O Backend tem **10 etapas obrigatórias**, de API/HTTP até Spring Security. Cada aula oferece Contexto/Objetivo, Teoria, código, estado, histórico e quiz. A melhor nota e a aprovação são preservadas. “Continuar de onde parei” abre a próxima aula disponível; não restaura a posição exata da animação.

| Conteúdo | Situação |
| --- | --- |
| Backend | Trilha sequencial com progresso e avaliação no servidor |
| Inteligência Artificial | Biblioteca e Hamburgueria disponíveis como prévias, sem percentual de conclusão |
| Nivelamento NARA (Python) | Mapa em `/modulos/nivelamento` com personagem escolhido pelo aluno. Lógica de Programação: aulas 1 (`print` e `input`), 2 (variáveis e tipos), 3 (operadores aritméticos), 4 (condicionais, com personagem que anda conforme o programa), 5 (repetição com `for`, `range` e `while`, com a fila andando), 6 (estruturas de dados: lista, dicionário e tupla, com palpite antes de executar), 7 (funções: parâmetros, valor padrão e `return`, com a máquina da oficina) e 8 (orientação a objetos: atributos, métodos e os quatro pilares, com robôs), com Simulação, Teoria e Quiz. GitHub, aberta para quem conclui Lógica: aulas 1 (primeiro commit, com um terminal simulado e o estúdio de fotos), 2 (histórico e desfazer, com `git diff`, `git restore`, `git revert` e `.gitignore` no arquivo de fotos), 3 (enviar e baixar, com `git push`, `git clone`, `git fetch` e `git pull` no correio), 4 (branches e conflitos, com `git switch`, `git merge` e a resolução de um conflito em duas bancadas) e 5 (issues e pull request, com revisão e merge na Sala de revisão), e a prática, em que o aluno entrega o link de um repositório real e o sistema confere. FastAPI, aberta para quem conclui as cinco aulas de GitHub: aulas 1 (primeira API, com pedido, rota, resposta em JSON, `404` e `/docs` no balcão da biblioteca), 2 (parâmetros, com um livro pelo número, filtro pelo autor e `422` nas estantes) e 3 (receber dados, com `POST`, modelo do Pydantic, `201`, `405` e `422` no recebimento de livros). As Teorias das primeiras aulas de Lógica, GitHub e FastAPI ensinam a instalar as ferramentas no Windows, Linux e macOS. Dados em breve |
| Frontend, Banco, Arquitetura, DevOps e Métodos Ágeis | Estrutura preparada; trilhas ainda não publicadas |
| Projeto/desafio final | Fora desta entrega; regras e protótipo de frontend serão definidos depois |

A trilha do Backend segue: **API/HTTP → Inicialização e injeção de dependência → Cadastro de produtos → CRUD → DTO → Validação → JPA → Relacionamentos → Transações → Spring Security**.

## Uma trilha ativa por vez

```mermaid
flowchart TD
    A[Escolher uma trilha publicada] --> B{Existe outra ativa?}
    B -->|Não| C[Ativar ou retomar]
    B -->|Sim| D[Confirmar a troca]
    D -->|Confirmar| E[Pausar a anterior e preservar progresso]
    D -->|Cancelar| F[Continuar na atual]
    E --> C
    C --> G[Estudar a próxima etapa]
```

Revisões de etapas concluídas não apagam conquistas. Uma versão de trilha concluída permanece concluída quando novos conteúdos são publicados. Administradores exploram sem gerar progresso ou indicadores de estudantes.

## Executar com Docker

Pré-requisitos: Docker/Compose, Bash e OpenSSL. Na primeira instalação:

```bash
./scripts/setup-local-auth.sh
docker compose --profile dev up --build -d
```

- Plataforma: **http://localhost:3000**
- Meu aprendizado: **http://localhost:3000/meu-aprendizado**
- E-mails de teste (Mailpit): **http://localhost:8025**

Crie a conta, confirme o código recebido no Mailpit e entre. O Compose executa frontend, backend e PostgreSQL; backend e banco ficam na rede interna. Atualizações usam o mesmo comando `up --build`, preservando o volume. **Não use `down -v` para reiniciar uma instalação com dados que deseja manter.**

Sem configuração de contas (`NARA_AUTH_ENABLED=false`), os processos e o catálogo podem iniciar, mas aulas e progresso permanecem bloqueados. Para execução manual, há modelos em `backend/.env.example` e `frontend/.env.example`. Variáveis, SMTP real, HTTPS e Coolify estão no [guia de autenticação e operação](docs/authentication-implementation.md).

## Contas e acesso

| Perfil | Acesso |
| --- | --- |
| Visitante | Apresentação e catálogos |
| Estudante confirmado | Aulas liberadas, avaliações e seu próprio progresso |
| Administrador | Exploração livre e área administrativa inicial |

JWT/refresh ficam no servidor; o navegador recebe cookie opaco HttpOnly. Spring Security verifica identidade, sessão ativa e papéis reais. Mutações públicas exigem CSRF e origem válida. Notas e pré-requisitos são decididos no backend.

O primeiro administrador é provisionado **uma vez por banco**, com entrada privada e sem senha padrão:

```bash
./scripts/create-admin.sh
```

Consulte o [procedimento de provisionamento](docs/access-control.md#provisionar-o-primeiro-administrador). O administrador entra com senha e um código de seis dígitos enviado ao seu e-mail; por isso, use um endereço ao qual tenha acesso e mantenha o SMTP funcionando. A página `/admin` mostra os [indicadores dos estudantes](docs/access-control.md#dashboard-administrativo) por semestre de cadastro, e `/admin/contas` permite [suspender, reativar e encerrar sessões](docs/access-control.md#gestão-de-contas) de estudantes.

## Arquitetura e documentação

Next.js/React oferece a interface e o BFF; Java 21/Spring Boot atende APIs e regras; PostgreSQL/Flyway mantém contas, sessões e aprendizagem. Os cenários didáticos continuam calculando snapshots: a secretaria/banco representado na aula não é o banco real das contas.

| Quero entender… | Documento |
| --- | --- |
| Progresso, troca de trilha e avaliação | [Aprendizado](docs/learning.md) |
| Projeto final de Backend: regras, desafios e testes (contém o gabarito) | [Central de Seleção](docs/case-backend/design.md) |
| Como preparar outro módulo | [Guia de expansão](docs/learning-extension.md) |
| Cenários, recursos e referências de cada aula | [Simulações](docs/simulations.md) |
| Login, JWT, banco, Docker e deploy | [Autenticação e operação](docs/authentication-implementation.md) |
| Permissões e primeiro administrador | [Controle de acesso](docs/access-control.md) |

Swagger: **http://localhost:8080/swagger-ui/index.html** quando o backend está acessível localmente na porta 8080. O Compose base não publica essa porta. Os contratos novos de progresso ficam no grupo **Aprendizado e progresso**. Não exponha o backend para contornar o BFF.

## Verificação

```bash
mvn -f backend/pom.xml test
node --test frontend/tests/*.test.mjs
(cd frontend && npm run build)
./scripts/test-auth-integration.sh
./scripts/test-case-api.sh
```

A integração cria um PostgreSQL temporário; pré-requisitos e teste opcional no Chromium estão na [documentação](docs/authentication-implementation.md#verificação). Configurações e segredos reais ficam fora do Git e dos contextos Docker. `NARA_TESTS=CaseIntegrationTest` antes do script executa só a suíte indicada. Em 30/12/2026 passaram 393 testes gerais Java, 82 testes PostgreSQL (26 de contas/aprendizado, 14 de segundo fator/e-mails, 8 do dashboard, 14 da gestão de contas, 12 do projeto final e 8 da prática de GitHub), 12 da API montada no projeto final, 77 testes Node, o build do frontend e, no Chromium, as oito aulas de Lógica, as cinco de GitHub e a prática (com um GitHub simulado), as duas primeiras de FastAPI, o projeto final em computador e celular, os mapas do Nivelamento e do Backend e a jornada completa, que inclui o código administrativo, o dashboard, a gestão de contas e a recuperação de senha. As mensagens foram verificadas em SMTP de teste, não em um provedor real.

### Verificação automática no GitHub

Cada push na `develop` e cada pull request para `main` ou `develop` executa [`.github/workflows/ci.yml`](.github/workflows/ci.yml) em máquinas Linux do GitHub, seja qual for o sistema de quem enviou:

| Verificação | Conteúdo |
| --- | --- |
| Backend | Testes gerais Java e a API montada no projeto final |
| Banco | Contas, segundo fator, dashboard, aprendizado e projeto final em PostgreSQL 16 |
| Frontend | Testes Node e build |
| Navegador | Jornada completa, projeto final, aulas de Lógica, GitHub e FastAPI, mapa do Nivelamento e mapa do Backend no Chromium |

Banco e Navegador começam depois do Backend, para reaproveitar as bibliotecas Java que ele baixou; rodam mesmo se ele falhar. O resultado aparece no pull request e na aba **Actions**, com o log da etapa que falhou. A verificação não publica nada, não usa segredos e, por enquanto, apenas avisa: o merge só é bloqueado se a proteção da `main` for ativada no GitHub.

No Windows, use o Docker Desktop para executar o projeto; os testes de banco exigem Linux ou WSL. O `.gitattributes` mantém os scripts `.sh` com quebras de linha compatíveis.

## Passos futuros

A continuidade do desenvolvimento está em [context.md](context.md). Homologação com SMTP real, HTTPS, backup e Coolify fica para depois. A prática de GitHub consulta a API pública sem token, com limite de 60 consultas por hora para o servidor inteiro; `GITHUB_TOKEN`, opcional, aumenta esse limite. Turmas entram em entrega separada.

## Créditos

O carrossel adapta **Skiper 49 / Carousel_003**, de [Skiper UI](https://skiper-ui.com/v1/skiper49), por [Gurvinder Singh](https://gxuri.me), usando Swiper.js. Mantemos a atribuição exigida pela versão gratuita.
