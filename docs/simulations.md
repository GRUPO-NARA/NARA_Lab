# Guia das simulações

Os roteiros, exemplos didáticos, recursos de teoria e detalhes visuais estão reunidos aqui. O fluxo de contas e progresso está em [Aprendizado](learning.md).

## Módulo Backend · Guia das simulações

O catálogo em `/modulos/backend` reúne dez simulações. Cada uma tem suas próprias entradas, objetivo e quiz. As cenas, os trechos Java e os resultados HTTP são representações didáticas; não executam o código exibido nem alteram um banco acadêmico real.

### Recursos disponíveis em todas as simulações

| Recurso | Como utilizar |
| --- | --- |
| **Entrada** | Personalize os dados da operação. Os campos específicos estão descritos em cada cenário abaixo. |
| **Falhas** | Alterne entre funcionamento normal e banco/secretaria indisponível para comparar os caminhos da execução. |
| **Nível da legenda** | Escolha **Iniciante** para explicações diretas ou **Técnico** para aproximar a cena dos termos utilizados no código. |
| **Reprodução** | Reproduza, pause, retome, reinicie ou navegue entre as etapas. A velocidade pode ser `0,5×`, `1×`, `1,5×` ou `2×`. Voltar revisa a sequência recebida, sem fazer outra chamada à API. |
| **Salvar configuração** | Salve explicitamente as preferências no navegador. Cada simulação mantém suas próprias preferências; isso não salva os registros nem o resultado do quiz. |
| **HTTP** | Compare a requisição representada e a resposta enviada ao final da sequência. |
| **Código** | Leia o trecho Java da etapa atual, com destaque para a linha relacionada à ação. Os trechos são exemplos para estudo. |
| **Estado / Dados** | Inspecione um retrato dos dados na etapa selecionada, chamado snapshot. O DTO usa a aba **Dados** para comparar entrada, entidade e saída; os demais cenários usam **Estado**. |
| **Histórico** | Revise a sequência de acontecimentos. Nos cenários escolares, cada etapa detalha o que aconteceu, o motivo e os efeitos nos dados, nos níveis iniciante e técnico. |
| **Contexto/Objetivo** | Acesse antes de executar, ao lado de **Histórico**. Explica por que aprender o assunto, o significado dos elementos da cena, a ligação com a programação, os conhecimentos necessários e os objetivos de aprendizagem. |
| **Teoria** | Disponível antes da execução nas dez simulações do Backend, ao lado de **Contexto/Objetivo**. Explica o mecanismo do assunto com seis blocos, glossário, diagrama de fluxo, código comentado expansível, cuidados e proposta de exploração. As referências oficiais permanecem em inglês. |

As entradas e os movimentos respeitam a preferência de movimento reduzido do navegador. No cenário escolar, telas estreitas permitem deslizar horizontalmente para explorar os ambientes.

As seis simulações escolares (CRUD, DTO, validação, JPA, relacionamentos e transações) usam a identidade visual do CCT: paredes claras, esquadrias e cadeiras pretas, quadros brancos e móveis com detalhes neutros. Os cenários de uma e duas salas têm artes próprias com o mesmo posicionamento de mesas e corredores, preservando a composição de sprites. Os originais coloridos foram mantidos; as versões ativas são `school-room-cct.webp` e `relationships-room-cct.webp`, com matrizes PNG em `backend/sprites/school/`.

### Como estudar com Contexto/Objetivo e Teoria

**Contexto/Objetivo** apresenta a utilidade do assunto, os pré-requisitos e o significado dos personagens. **Teoria** aprofunda o mecanismo de programação, independentemente da etapa selecionada. **Histórico** registra o que aconteceu naquela execução. As três abas têm funções complementares.

Um percurso sugerido é ler Contexto/Objetivo, explorar Teoria, executar um exemplo de sucesso, comparar uma falha e revisar os snapshots no Histórico antes de responder ao quiz. Teoria não exige executar nem desbloquear o quiz.

Cada teoria começa com um **panorama do assunto**, suas principais possibilidades e um quadro **O que esta simulação demonstra**, delimitando o recorte e os conceitos apenas apresentados. Esse padrão também deve orientar as próximas aulas. A teoria de API compara GET, POST, PUT, PATCH, DELETE, HEAD e OPTIONS, com exemplos ilustrativos de rotas; a ponte continua executando apenas GET. A tabela diferencia PUT de PATCH e avisa que as demais operações não estão implementadas no CCT.

O conteúdo é organizado em seis blocos por aula, com explicações, definições, fluxo visual, código comentado e cuidados. O exemplo Java fica em um painel expansível, que também pode ser aberto pelo teclado. Os trechos não são compilados pela plataforma; a própria aula indica o que foi omitido. Na inicialização, o exemplo completo em memória acompanha dois diagramas: o fluxo de início e a relação de dependências entre objetos. Nas outras aulas, cada diagrama representa o fluxo próprio da operação, incluindo os caminhos alternativos explicados na legenda.

| Simulação | Conteúdo da aba Teoria | Materiais de aprofundamento |
| --- | --- | --- |
| Cadastro de Produtos | Requisição, camadas, regra de negócio, entidade, persistência e resposta HTTP | [Rotas HTTP](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html) e [salvar entidades](https://docs.spring.io/spring-data/jpa/reference/3.5/jpa/entity-persistence.html) |
| CRUD na escola | Create, Read, Update, Delete, IDs e efeitos sobre os registros | [Mapeamento de métodos HTTP](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html) e [CrudRepository](https://docs.spring.io/spring-data/commons/docs/3.5.x/api/org/springframework/data/repository/CrudRepository.html) |
| DTO e boletim escolar | Entrada, entidade, saída, mapeamento explícito e seleção de campos | [Objeto de entrada com @RequestBody](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html) e [objeto de saída com @ResponseBody](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responsebody.html) |
| Validação e tratamento de erros | Constraints, @Valid, exceções, tratamento centralizado e respostas orientativas | [Validação](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html) e [@ExceptionHandler](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html) |
| Persistência com Spring Data JPA | Entidade, linha, Repository, contexto de persistência, flush, commit e consulta em nova sessão | [Persistência de entidades](https://docs.spring.io/spring-data/jpa/reference/3.5/jpa/entity-persistence.html) e [@Entity](https://jakarta.ee/specifications/platform/10/apidocs/jakarta/persistence/Entity.html) |
| Relacionamentos entre entidades | Chave estrangeira, 1:N, N:1, lado proprietário, mappedBy e transferência | [@ManyToOne](https://jakarta.ee/specifications/platform/10/apidocs/jakarta/persistence/ManyToOne.html) e [@OneToMany](https://jakarta.ee/specifications/platform/10/apidocs/jakarta/persistence/OneToMany.html) |
| Transações com @Transactional | Atomicidade, duas escritas, proxy, commit, rollback e limites da anotação | [@Transactional](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html) e [regras de rollback](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html) |
| Spring Security no CCT | Autenticação, autorização, perfis, responsabilidade por laboratório e permissão de aluno | [Autorização HTTP](https://docs.spring.io/spring-security/reference/servlet/authorization/authorize-http-requests.html), [segurança em métodos](https://docs.spring.io/spring-security/reference/servlet/authorization/method-security.html) e [senhas](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html) |
| API e comunicação HTTP | Cliente/servidor, contrato, métodos HTTP, parâmetro, cabeçalhos, JSON e status | [Métodos HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods), [comunicação cliente-servidor](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/First_steps/Client-Server_overview) e [rotas HTTP](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html) |
| Inicialização e injeção de dependência | Classes, objetos, beans, contêiner, construtores, montagem e falhas de inicialização | [Injeção de dependência](https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html) e [@SpringBootApplication](https://docs.spring.io/spring-boot/3.5/reference/using/using-the-springbootapplication-annotation.html) |

Os 22 links de aprofundamento foram revisados quanto à correspondência com as aulas. Permanecem em inglês, sem redirecionamento para tradução automática. A tradução pode ser acionada pelo próprio usuário no navegador. Algumas páginas gerais do Spring acompanham a versão corrente da documentação; os exemplos da plataforma continuam identificados como Spring Boot 3.5, e as referências de Spring Data aqui apontam para a linha 3.5.

No código, `frontend/app/backend-theory.jsx` integra as aulas; `backend-theory-data.mjs` reúne os demais conteúdos; `boot-theory.jsx` mantém a explicação de inicialização; e `backend-theory.css` compartilha o visual responsivo. A aba Teoria ainda não foi aplicada às duas simulações existentes de IA.

### Como funciona o quiz

O botão **Quiz** fica ao lado do título de cada simulação. Cada quiz atual contém **8 questões de múltipla escolha**, com uma alternativa por questão.

1. Execute um exemplo e reproduza todas as suas etapas até o término. Apenas saltar para a última etapa ou percorrer o histórico não libera o quiz. Um exemplo concluído com erro didático também permite a liberação.
2. Abra o quiz; a reprodução é pausada. Responda todas as questões e selecione **Corrigir minhas respostas**.
3. Com **6 ou mais acertos (75%)**, a plataforma apresenta uma mensagem de parabéns. Abaixo disso, incentiva a revisão dos conceitos.
4. Confira a resposta correta e a explicação de cada questão. Os erros geram recomendações específicas de estudo, agrupadas por assunto, mesmo quando a meta de 75% foi atingida.
5. Use **Voltar à simulação** para revisar Contexto/Objetivo, Teoria, o código ou o histórico. **Tentar novamente** limpa as respostas e inicia uma nova tentativa.

A visualização e a liberação do quiz são persistidas por conta no servidor. Recarregar ou trocar de dispositivo preserva a liberação, notas e conclusões. As respostas ainda não enviadas ficam apenas na visita atual; o envio registra a tentativa e o servidor calcula a nota. Veja [Aprendizado](learning.md).

### Backend · API e comunicação HTTP

**Acesso:** `/modulos/backend/api-http`. Esta introdução aparece no início do catálogo. A casa representa a aplicação cliente, o estudante representa a pessoa e o CCT em preto e branco representa o backend. A aparência do personagem é sorteada entre os sprites da equipe a cada nova execução bem-sucedida, sem repetir imediatamente o anterior. Pausa, revisão e reinício da reprodução preservam o elenco; o ID consultado é independente da aparência.

A ponte apresenta a preparação do contrato em três partes: rota, método/parâmetro e formato. Só depois de pronta o envelope de requisição atravessa até o CCT; a resposta volta pelo mesmo caminho. O estudante permanece em casa. A API pronta não precisa ser reconstruída a cada consulta real: repetir a construção em outra execução é um recurso didático. Retroceder no histórico restaura o estágio anterior da ponte sem refazer chamadas.

| Configuração | Resultado ilustrado |
| --- | --- |
| IDs 1, 2 ou 3; funcionamento normal | GET /api/horarios?alunoId={id}; HTTP 200 com disciplina, sala e horário fictícios. |
| ID 99; funcionamento normal | HTTP 404, código TIMETABLE_NOT_FOUND: rota reconhecida, horário ausente. |
| Rota incorreta | GET /api/horario?alunoId={id}; HTTP 404, código ROUTE_NOT_FOUND. |
| Serviço de horários indisponível | HTTP 503, código SERVICE_UNAVAILABLE; é uma resposta do serviço, não ausência de conexão. |

A rota incorreta tem precedência sobre as demais condições; serviço indisponível tem precedência sobre horário ausente. Nenhum caso altera registros. A ponte permanece pronta mesmo quando o atendimento devolve erro. A requisição GET não possui corpo: o ID está na URL e Accept anuncia JSON; a resposta inclui Content-Type e um corpo JSON.

A interface oferece configurações na lateral em computadores e abaixo em telas menores, legendas Iniciante/Técnico, reprodução de 0,5× a 2×, HTTP, Código, Estado, Histórico, Contexto/Objetivo e Teoria. Os balões de mensagem aparecem após a animação do envelope ou da construção. Movimento reduzido e revisão mostram o destino imediatamente. O quiz possui oito questões, exige reproduzir todas as etapas e usa o mesmo critério de 75% e recomendações das outras aulas. Salvar configuração conserva apenas preferências em `nara-lab.backend.api-bridge.settings.v1`.

**API real do simulador:** GET `/api/http-bridge/scenarios` e POST `/api/http-bridge/simulations`, com `{ "studentId": 1, "failure": "none" }`. `studentId` é inteiro positivo; `failure` aceita `none`, `wrong-route` ou `service-unavailable`. O POST retorna HTTP 200 real ao calcular oito etapas, inclusive em falhas didáticas; `simulatedResponse.status` guarda o resultado 200/404/503 do CCT. Configuração inválida gera HTTP 400 real. Os snapshots incluem estágio da ponte, requisição e resposta; esta só aparece a partir do envio de retorno.

**Limites:** não há consulta real a alunos ou sistemas da UEMA. A aula não publica GET /api/horarios nem constrói infraestrutura de rede. Arte aprovada e variação com ponte completa ficam em `backend/sprites/api/`; cópias WebP em `frontend/public/scenarios/api/`. O Canvas revela a ponte por partes e anima os envelopes. O panorama dos métodos HTTP e o recorte ficam em `backend-theory-overviews.mjs`, apresentados por `backend-theory-overview.jsx`. Os conteúdos, quiz e teoria ficam em `api-bridge-content.mjs`; a reprodução visual, em `api-bridge-scene.mjs` e `api-bridge-room.jsx`.

### Backend · Cadastro de Produtos

**Acesso:** `/modulos/backend/cadastro-de-produtos`. **Objetivo:** compreender como uma requisição percorre Controller, Service, Entity, Repository e banco, distinguindo validação e persistência.

| Configuração | Funcionamento |
| --- | --- |
| Nome do produto | Informe o nome enviado no campo `name`. Um nome em branco permite observar a recusa no Service. |
| Preço (R$) | Informe o campo `price`. O cadastro aceita valores positivos; zero e negativos demonstram a validação. |
| Falha simulada | Na aba **Falhas**, escolha **Nenhuma** ou **Banco indisponível**. |
| Exemplos prontos | Na aba **Cenários**, escolha cadastro válido, preço inválido ou banco indisponível. A seleção prepara o formulário; clique em executar para iniciar. |

| Cenário | Resposta simulada | Estado dos registros |
| --- | --- | --- |
| Nome preenchido e preço positivo | `201 Created` | Um produto cadastrado |
| Nome em branco ou preço zero/negativo | `400 Bad Request` | Nenhum produto cadastrado |
| Entrada válida e banco indisponível | `503 Service Unavailable` | Nenhum produto cadastrado |

Cada execução começa com registros vazios. O armazenamento é simulado em memória durante a demonstração.

**Contexto e fixação:** Contexto/Objetivo explica as responsabilidades das camadas, HTTP, JSON, objetos e métodos. O quiz verifica esses conceitos, os resultados de validação/indisponibilidade e a diferença entre criar um objeto e salvar seus dados.

### Backend · CRUD na escola

Abra **Backend → CRUD na escola**, cadastre uma nota e use o ID atribuído para consultar, atualizar ou excluir o registro. Professor e secretaria ficam voltados aos seus computadores; a prova e os envelopes representam a circulação dos dados.

**Acesso:** `/modulos/backend/crud-escolar`. **Objetivo:** compreender as quatro operações CRUD e seus efeitos nos registros.

| Configuração | Funcionamento |
| --- | --- |
| Operação | Escolha **Cadastrar**, **Consultar**, **Atualizar** ou **Excluir**. |
| Aluno, disciplina e nota | Aparecem em cadastro e atualização. Aluno e disciplina devem estar preenchidos, com até 120 caracteres; a nota deve estar entre 0 e 10. |
| Nota da sessão / ID da nota | Nas operações sobre um registro existente, selecione uma nota já cadastrada ou informe seu ID inteiro positivo. Outro ID positivo permite demonstrar o resultado 404. |
| Condição da secretaria | Na aba **Falhas**, escolha funcionamento normal ou banco de dados indisponível. |

| Operação | Requisição didática | Resultado normal |
| --- | --- | --- |
| Cadastrar | `POST /notas` | `201 Created` |
| Consultar | `GET /notas/{id}` | `200 OK` |
| Atualizar | `PUT /notas/{id}` com todos os campos | `200 OK` |
| Excluir nota | `DELETE /notas/{id}` | `204 No Content` |

Notas fora de 0 a 10 interrompem o fluxo no professor (`400` didático); um ID positivo inexistente produz `404`; secretaria indisponível produz `503`. As falhas preservam os registros. As notas ficam na memória da página entre operações, e os IDs excluídos não são reutilizados. Recarregar ou sair da página encerra a sessão de notas. Só as preferências são salvas explicitamente no navegador.

A execução aplica seu estado final uma única vez, ao concluir a reprodução ou avançar à última etapa. Voltar no Histórico revisa snapshots, sem repetir chamadas à API nem aplicar a alteração novamente. A exclusão remove a nota, não o aluno.

Para iniciar outra operação, conclua a execução atual ou avance até sua última etapa. Esse avanço confirma o estado da sessão, mas **não substitui a reprodução completa exigida para liberar o quiz**.

**Contexto e fixação:** Contexto/Objetivo apresenta campos, registros, listas, IDs e métodos HTTP. O quiz explora a escolha da operação, consulta sem alteração, atualização com o mesmo ID, exclusão da nota e preservação dos dados nas falhas.

### Backend · DTO e boletim escolar

Abra **Backend → DTO e boletim escolar** (`/modulos/backend/dto-escolar`). Informe aluno, disciplina e nota. A sequência mostra validação, mapeamento para entidade, persistência simulada e seleção dos campos do DTO de saída, representado por um boletim na tela.

**Objetivo:** distinguir o que o cliente envia, o que a aplicação mantém internamente e o que ela devolve.

| Configuração | Funcionamento |
| --- | --- |
| Aluno e disciplina | Campos do DTO de entrada, obrigatórios e com até 120 caracteres. |
| Nota | Aceita valores de 0 a 10. Uma nota 11 ou um campo vazio permite observar a validação. |
| Condição da secretaria | Na aba **Falhas**, alterne funcionamento normal e banco de dados indisponível. |
| ID e campos internos | São definidos pela aplicação, não pelo formulário. O inspetor permite acompanhá-los na entidade. |

| Representação | Campos |
| --- | --- |
| DTO de entrada | `student`, `subject`, `grade` |
| Entidade | `id`, `student`, `subject`, `grade`, `createdBy`, `internalNote` |
| DTO de saída | `id`, `student`, `subject`, `grade` |

O inspetor compara as três representações em cada etapa. O boletim aparece somente após o mapeamento da saída e acompanha o retrocesso no histórico. Uma nota inválida interrompe o fluxo antes de criar a entidade (`400` didático). Secretaria indisponível mantém a entidade preparada, sem persistência e sem boletim (`503` didático). O sucesso retorna `201` didático. Cada execução é independente, começa vazia e não modifica a sessão do CRUD. O ID 0 representa uma entidade ainda não salva; o sucesso atribui ID 1.

DTOs não validam nem ocultam campos automaticamente. O exemplo demonstra validação e mapeamento explícitos. A entidade interna aparece apenas no inspetor educacional; não faz parte da resposta pública representada. Código Java, persistência e HTTP da escola são didáticos.

**Contexto e fixação:** Contexto/Objetivo relaciona o boletim ao contrato de saída e explica objetos, mapeamento e persistência. O quiz verifica a diferença entre DTO e entidade, a origem do ID, a seleção dos campos e a necessidade de validação explícita.

### Backend · Validação e tratamento de erros

Abra **Backend → Validação e tratamento de erros** (`/modulos/backend/validacao-e-erros`). Há exemplos de cadastro válido, campos vazios, nota fora do intervalo, consulta válida, nota inexistente e secretaria indisponível. Também é possível personalizar os campos e salvar preferências no navegador.

**Objetivo:** distinguir validação de entrada, sinalização de exceção e tradução do problema em resposta HTTP.

| Configuração | Funcionamento |
| --- | --- |
| Exemplos prontos | Os seis botões preenchem a configuração. Depois da escolha, execute o exemplo. |
| Operação | Escolha cadastro (`POST`) ou consulta (`GET`). |
| Campos do cadastro | Aluno, disciplina e nota. Campos vazios, nota fora de 0 a 10 e textos acima de 120 caracteres demonstram violações; o formulário permite digitar 121 caracteres para explorar esse limite. |
| ID da consulta | Use `1` para encontrar a nota inicial ou outro inteiro positivo para demonstrar 404. Um ID inválido é uma configuração rejeitada pela própria API do simulador. |
| Condição da secretaria | Na aba **Falhas**, escolha funcionamento normal ou banco de dados indisponível. Campos inválidos interrompem o cadastro antes de chegar a essa falha. |

| Situação | Resultado didático | Efeito nos registros |
| --- | --- | --- |
| Cadastro válido | `201` | Acrescenta nota de ID 2 |
| Consulta de ID 1 | `200` | Preserva os registros |
| Campos inválidos | `400` | Interrompe antes da secretaria |
| ID positivo inexistente | `404` | Preserva os registros |
| Armazenamento indisponível | `503` | Preserva os registros |

Cada execução começa com uma nota fictícia de Ana (ID 1), independentemente dos outros cenários. O inspetor e a ficha de retorno acompanham snapshots: primeiro aparecem os campos inválidos, depois a exceção e, quando tratada, a resposta. O corpo de erro tem `status`, `code`, `message`, `path` e `fieldErrors`, sem dados internos de conexão. A validação de entrada tem precedência sobre a indisponibilidade simulada.

O código didático apresenta `@Valid`, constraints, `@RestControllerAdvice` e `@ExceptionHandler`. A sequência é calculada deterministicamente; não executa esses trechos Java nem acessa um banco real. Contexto/Objetivo explica os conceitos antes da execução. O quiz de 8 questões segue o mesmo bloqueio por reprodução completa e a meta de 75%.

**Contexto e fixação:** a explicação introdutória define as regras de campos, exceções e tratamento centralizado em linguagem simples. O quiz verifica a interpretação dos status, dos campos da resposta e da diferença entre um erro didático e uma falha real do simulador.

### Backend · Persistência com Spring Data JPA

Abra **Backend → Persistência com Spring Data JPA** (`/modulos/backend/persistencia-jpa`). Informe aluno, disciplina e nota de 0 a 10. A sequência valida a entrada, prepara a entidade, mostra `save` e abre a ficha da tabela `notas` quando a gravação é confirmada. A sessão de leitura começa com a entidade fora do contexto, conserva a linha e usa `findById` com o ID produzido no cadastro.

- O inspetor mostra **Estado**, **HTTP**, **Código**, **SQL**, **Histórico**, **Contexto/Objetivo** e **Teoria**. Na aba SQL, o `INSERT` e o `SELECT` usam parâmetros e aparecem nas etapas correspondentes.
- O caminho normal representa `POST /notas` com `201` seguido de `GET /notas/{id}` com `200`. Dados inválidos retornam `400` antes de criar a entidade. Banco indisponível retorna `503`, abre a ficha vazia e encerra a escrita sem consulta.
- A ficha acompanha o snapshot ao voltar ou avançar. Cada execução começa com a tabela didática vazia. O cenário calcula os estados em memória e usa Java e SQL ilustrativos.
- Contexto/Objetivo explica persistência, mapeamento, chave primária e sessões. O quiz de oito questões é liberado após a reprodução completa.

### Backend · Relacionamentos entre entidades

Abra **Backend → Relacionamentos entre entidades** (`/modulos/backend/relacionamentos`). A escola possui duas salas e uma secretaria. Bruno, Júlio e Carlos começam vinculados à turma Computação A; Computação B começa vazia. Cada aluno tem seu próprio ID e uma referência à turma, representada por `classId` no estado e por `turma_id` no SQL didático.

- **Transferir um aluno:** escolha o estudante e a turma de destino. A secretaria confirma a alteração do vínculo antes de o estudante caminhar pelo corredor e se sentar na outra sala. O ID e o nome permanecem iguais; os demais estudantes não mudam de turma. A relação ilustrada é `Turma @OneToMany` e `Aluno @ManyToOne`.
- **Consultar alunos de uma turma:** veja a lista e o destaque dos estudantes associados. Uma turma existente sem alunos retorna `200` com lista vazia; uma turma inexistente retorna `404`.
- **Falhas:** selecione a turma inexistente (ID 99) ou simule a indisponibilidade da secretaria (`503`). Os vínculos e as posições permanecem iguais. Transferir para a turma atual também não movimenta o estudante.
- **Sessão:** operações concluídas conservam os vínculos enquanto a página estiver aberta. **Reiniciar turmas** restaura os três estudantes na turma A. Voltar pelo histórico revisa snapshots; não desfaz a sessão. Recarregar a página restaura o estado inicial. Salvar configuração conserva apenas as preferências.
- **Inspetor:** as abas **Relações**, **HTTP**, **Código**, **SQL**, **Estado**, **Histórico**, **Contexto/Objetivo** e **Teoria** explicam o vínculo visual, a chave estrangeira e os dois lados do relacionamento. O contexto apresenta os pré-requisitos em linguagem iniciante. O quiz tem 8 questões, exige reprodução completa, apresenta parabéns a partir de 75% e orienta a revisão conforme os erros.

A API didática usa `GET /api/school/relationships/state` e `POST /api/school/relationships/simulations`. O catálogo escolar identifica o cenário como `school-relationships`. Java, JPA e SQL são exemplos ilustrativos; os estados são calculados em memória, sem banco real. Uma sequência calculada retorna HTTP `200` na API, enquanto seu resultado didático fica em `simulatedResponse`.

### Backend · Transações com @Transactional

Abra **Backend → Transações com @Transactional** (`/modulos/backend/transacoes`). A aula reutiliza as duas salas, os três estudantes, o professor e a secretária com os sprites sentados atrás das mesas e os balões acompanhando quem fala. Escolha Bruno, Júlio ou Carlos para uma transferência da turma A para B.

A operação reúne **duas escritas no mesmo banco**: atualizar `alunos.turma_id` e inserir uma linha em `transferencias`. O inspetor **Transação** separa os registros confirmados da área de trabalho pendente. Um `saveAndFlush` pode enviar o SQL sem confirmar a transação; a posição do aluno acompanha apenas os dados confirmados.

| Condição em Falhas | Resultado representado |
| --- | --- |
| Funcionamento normal | UPDATE e INSERT ficam pendentes; o commit confirma os dois, depois o estudante caminha para B. HTTP didático 200. |
| Falha ao registrar histórico | A primeira escrita fica pendente e a segunda lança uma RuntimeException não suprimida. O rollback descarta as alterações: aluno em A e nenhuma transferência confirmada. HTTP didático 500. |
| Secretaria indisponível | O fluxo para na consulta, antes de qualquer escrita; a transação é encerrada sem confirmação. HTTP didático 503. |

Cada execução começa novamente com os três alunos em A e o histórico vazio, sem compartilhar a sessão da aula de relacionamentos. **Reiniciar exemplo** limpa a reprodução; **Salvar configuração** conserva apenas preferências em `nara-lab.school.transactions.settings.v1`.

As abas **Transação**, **HTTP**, **Código**, **SQL**, **Estado**, **Histórico**, **Contexto/Objetivo** e **Teoria** permitem estudar o conceito e comparar os retratos de cada etapa. Contexto/Objetivo explica os termos e pré-requisitos em linguagem iniciante. O quiz ao lado do título tem oito questões, exige reprodução completa, parabeniza a partir de 75% e recomenda revisão por assunto conforme os erros. Saltar ao final não libera o quiz.

API: `GET /api/school/transactions/state` e `POST /api/school/transactions/simulations`, com `{ "studentId": 3, "failure": "none" }`. As falhas aceitas são `none`, `history-write-failed` e `database-unavailable`. Configuração inválida gera HTTP 400 real; aluno positivo inexistente gera 404 didático. O catálogo escolar inclui `school-transactions`. Sequências calculadas retornam HTTP 200 real, com o resultado didático em `simulatedResponse`.

**Limites didáticos:** o simulador calcula snapshots sem banco ou transação reais. O código pressupõe um Service gerenciado pelo Spring, chamado por seu proxy, com infraestrutura transacional configurada e repositórios no mesmo banco. A falha usada é uma RuntimeException; checked exceptions podem precisar de regras específicas de rollback. Um status HTTP de erro sozinho não desfaz dados. E-mails ou outras ações externas não são desfeitos automaticamente. Isolamento, propagação e concorrência ficam para aulas posteriores. Referência: [documentação oficial de @Transactional](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html).

### Backend · Inicialização e injeção de dependência

Abra **Backend → Inicialização e injeção de dependência** (`/modulos/backend/inicializacao-spring`). A lanchonete é uma ampliação da arte usada na IA, com duas mesas adicionais e corredores livres. A arte original da IA não muda. Cada uma das duas mesas de configuração representa uma aplicação independente, executada uma por vez.

| Configuração | Recursos ilustrados |
| --- | --- |
| Mesa 1 · Combo simples | Página Pedidos ilustrativa, API HTTP `GET /api/pedidos`, porta 8081 e implementação Repository com lista em memória. Biblioteca Web. |
| Mesa 2 · Combo completo | Página Pedidos ilustrativa, API HTTP, porta 8082, validação disponível, JPA e H2 em memória. Bibliotecas Web, Validation, Data JPA e driver H2. |

O formulário permite escolher ponto do hambúrguer, salada, acompanhamento e bebida. Os clientes usam poses próprias de restaurante, sem caderno ou lapiseira. Na entrega, o hambúrguer, o acompanhamento escolhido e a bebida aparecem sobre a mesa; ao revisar etapas anteriores, o lanche da mesa ativa desaparece. Luca Maia representa o Service na chapa e Maria Eduarda representa o Repository na bancada de ingredientes, em postos separados dentro da cozinha, de costas para a câmera, com os pés no piso livre diante dos equipamentos. O balcão reduzido deixa esse corredor visível. Em computadores, o cenário se adapta à coluna principal e as configurações ficam à direita; em telas menores, ficam abaixo. André comunica o pedido pelo balcão, sem entrar na cozinha, e depois leva a entrega à mesa. Os clientes ficam centralizados nos assentos, com os rostos preservados acima dos tampos. Os balões de fala aparecem somente após o personagem chegar ao destino. As caminhadas duram de 0,8 a 2,4 segundos; depois disso, os textos ficam visíveis por pelo menos 4,2 segundos, com mínimo de 11 segundos para o pedido inicial e tempo adicional proporcional ao número de palavras, na velocidade padrão. Pausa e velocidade respeitam os dois momentos; na revisão e com movimento reduzido, o texto aparece diretamente no destino. O **texto exato do pedido** retornado pela API aparece no balão do cliente, no papel da comanda e no histórico. O lanche pertence à narrativa; os recursos técnicos são definidos pelo combo. A comanda completa inclui página, rota HTTP, porta, bibliotecas, propriedades do banco e componentes escritos pelo desenvolvedor.

- O cliente representa o desenvolvedor durante a configuração. O garçom representa o contêiner Spring. Todos os participantes já estão presentes na cena. A criação e a conexão dos objetos são acompanhadas nas etapas e no inspetor Componentes; a presença física de um personagem não indica que seu bean já esteja pronto.
- A aula distingue biblioteca disponível no projeto de colaborador recebido pelo construtor. Spring não escreve as regras de negócio nem cria a página HTML ao adicionar starters.
- Após montar os componentes, a aplicação fica pronta e uma consulta HTTP ilustrativa retorna dados para a prévia da página **Pedidos**. Só depois aparece a **ficha de entrega**, com resumo exato, recursos, objetos conectados e propriedades utilizadas. A entrega também é registrada em papel no histórico da execução.
- **Repository não registrado** interrompe as duas configurações. **Banco inválido** só pode ser escolhido no combo completo, e a URL incorreta aparece na comanda. A aplicação ilustrada não inicia, não produz entrega e não oferece resposta HTTP de teste; isso não representa um HTTP 500 enviado por um servidor que não iniciou.
- As mesas conservam o último resultado apenas durante a visita. **Reiniciar mesas** limpa as execuções; **Salvar configuração** conserva preferências em `nara-lab.backend.boot.settings.v1`. Cada montagem começa independente e não altera a outra aplicação.
- Inspetor: **Comanda**, **Entrega**, **Componentes**, **HTTP / Página**, **Código**, **Estado**, **Histórico**, **Contexto/Objetivo**, **Teoria**. A aba Teoria fica disponível antes da execução e apresenta seis blocos sobre dependências entre objetos, contêiner e beans, inicialização, relações entre camadas, exemplo Java comentado e falhas. Dois diagramas distinguem fluxo de inicialização de dependências entre objetos; o exemplo completo fica em um painel expansível, com links para a documentação oficial. As demais simulações do Backend também têm Teoria, com material próprio para cada assunto. Os documentos e a lista de beans acompanham o snapshot selecionado, inclusive ao retroceder. Quiz de 8 questões, reprodução completa obrigatória, meta de 75% e revisão orientada pelos erros.

Exemplo de chamada: `POST /api/boot/simulations`, com `{ "profile": "complete", "food": { "meatPoint": "ao ponto", "salad": true, "accompaniment": "batata frita", "drink": "refrigerante" }, "failure": "none" }`. `profile` aceita `simple`/`complete`; falhas: `none`, `missing-repository`, `invalid-database`. `GET /api/boot/scenarios` lista `boot-restaurant` e as duas configurações. A API retorna HTTP 200 para sequências calculadas, inclusive falhas didáticas; o resultado de inicialização fica em `startupResult`. Configurações inválidas geram HTTP 400 real.

**Limites:** exemplos de dependências do Spring Boot 3.5; nenhuma biblioteca é baixada, aplicação adicional iniciada, porta aberta, página gerada ou banco criado. H2 e lista são voláteis; o H2 com `create-drop`, usuário `sa` e senha vazia é somente um exemplo local. A cena mostra uma ordem lógica simplificada de montagem, não todos os eventos internos do Spring. Referências: [Beans e injeção de dependência](https://docs.spring.io/spring-boot/3.5/reference/using/spring-beans-and-dependency-injection.html) e [bancos SQL](https://docs.spring.io/spring-boot/3.5/reference/data/sql.html).

### Backend · Spring Security no CCT

**Acesso:** `/modulos/backend/spring-security`. A aula acontece dentro do CCT aprovado, com arquitetura preta e branca, portaria, catraca, corredor, sala de aula, laboratório geral e três ambientes específicos: Núcleo de Análise e Recursos Analíticos (NARA), Cibersegurança e Automação e Controle.

| Perfil | Credenciais fictícias | Regras de acesso |
| --- | --- | --- |
| Aluno | A001 / aluno123 | Assiste às aulas e acessa o laboratório geral. Precisa de autorização do responsável para entrar no laboratório específico escolhido. |
| Professor | P001 / prof123 | Ministra aulas, usa o laboratório geral e entra no laboratório específico pelo qual é responsável. Pode autorizar A001 somente nesse laboratório. |
| Visitante | Sem matrícula e senha | Permanece na portaria, sem acesso às salas ou laboratórios. |

**Configurações:** perfil, matrícula, senha fictícia, ambiente solicitado, laboratório do professor, autorização prévia de aluno, operação de acesso ou autorização, nível da legenda e velocidade. O formulário informa as credenciais de demonstração e permite alterá-las para estudar erros. A autorização prévia configura uma condição da história para o destino selecionado; não é uma permissão real concedida pelo aluno.

**Fluxo:** a pessoa chega à recepção; a portaria confere a identidade; credenciais inválidas encerram o pedido antes da catraca. Pessoas identificadas podem circular até a porta do ambiente, onde a política considera perfil, ação e vínculo com o laboratório. Apenas a autorização positiva abre a porta e permite entrar. Na operação de autorização, o professor responsável emite um registro ilustrativo com aluno A001, laboratório e matrícula do emissor. Essa emissão não persiste entre execuções: para demonstrar depois o acesso do aluno, escolha o perfil Aluno e a condição de autorização prévia.

| Situação | HTTP didático | Local final |
| --- | --- | --- |
| Visitante, matrícula incorreta ou senha incorreta | 401 | Portaria, antes da catraca |
| Aluno em aula ou laboratório geral | 200 | Ambiente solicitado |
| Aluno em laboratório específico sem autorização | 403 | Porta fechada do ambiente |
| Aluno identificado com autorização específica | 200 | Laboratório solicitado |
| Professor em seu laboratório ou autorizando A001 nele | 200 | Laboratório próprio; autorização aparece no inspetor quando emitida |
| Professor no laboratório de outro responsável | 403 | Porta fechada do ambiente |
| Aluno tentando emitir autorização | 403 | Operação negada |

O elenco tem solicitante e responsável pela portaria, com sprites distintos. Uma nova execução válida sorteia outra aparência para cada papel, sem repetição imediata; pausa, revisão e reinício da reprodução preservam o elenco. As caminhadas duram 2,2 segundos na velocidade padrão. Só depois da chegada aparece o balão, com leitura mínima de 4,5 segundos ou 1,8 segundo mais 350 ms por palavra, prevalecendo o maior tempo. Velocidade e pausa usam o relógio compartilhado. Revisão e movimento reduzido mostram o destino imediatamente. As portas e a catraca acompanham os snapshots, inclusive ao retroceder.

O cenário se adapta à coluna principal e as configurações ficam ao lado em computadores; no celular o formulário fica abaixo e o cenário permite rolagem horizontal. As abas **Acesso**, **HTTP**, **Código**, **Estado**, **Histórico**, **Contexto/Objetivo** e **Teoria** mostram a decisão, seu motivo e seus limites. A Teoria começa pelo panorama de autenticação, autorização, sessões, tokens/JWT e OAuth2/OpenID Connect e delimita o recorte executado. O quiz tem oito questões, bloqueio até reproduzir todas as etapas, meta de 75% e recomendações por erro.

**API real do simulador:** GET `/api/security/scenarios` lista `security-cct`. POST `/api/security/simulations` recebe, por exemplo:

~~~json
{
  "role": "student",
  "registration": "A001",
  "password": "aluno123",
  "target": "general",
  "professorLab": "nara",
  "studentAuthorized": false,
  "operation": "access"
}
~~~

`role` aceita `student`, `professor` ou `visitor`; `target` aceita `classroom`, `general`, `nara`, `cyber` ou `automation`; `professorLab` aceita os três laboratórios específicos; `operation` aceita `access` ou `grant`. Matrícula e senha podem ficar vazias para visitante. Tipos e valores inválidos da configuração são recusados com HTTP 400 real; senha ou matrícula incorretas são uma execução válida com 401 didático. A API retorna HTTP 200 real para roteiros calculados, inclusive negativas. A resposta contém `schemaVersion`, `steps` e `simulatedResponse`; cada etapa possui fala, movimento com origem/destino, legendas e histórico iniciante/técnico e snapshot da identidade, política, permissão, portas, localização, autorização emitida e resposta. `allowed: null` indica decisão ainda pendente. A resposta HTTP representada aparece só na última etapa. Senhas nunca são devolvidas nesses snapshots.

**Persistência e limites:** preferências em `nara-lab.backend.security.settings.v1` excluem matrícula e senha. Elenco e autorização emitida não são salvos. Visualização, notas e conclusão ficam registradas na conta, conforme [Aprendizado](learning.md). Cada execução é independente. Perfil, responsabilidade e autorização são condições didáticas enviadas para calcular o roteiro; uma aplicação real deve obter essas informações de fontes confiáveis no servidor. A aula não instala proteção Spring Security nas outras APIs, não cria usuários, sessões ou tokens e não é uma implementação de login para produção. O Código mostra trechos com SecurityFilterChain, @PreAuthorize e PasswordEncoder para relacionar a analogia aos mecanismos reais. Os status 401/403 pertencem ao contrato ilustrado; outras configurações podem redirecionar para login.

**Arquivos:** `SecuritySimulationController.java`, `security-simulator.jsx`, `security-room.jsx`, `security-scene.mjs` e `security-content.mjs`. A arte original fica em `backend/sprites/security/cct.png`; a variação com portas abertas, em `cct-portas-abertas.png`; cópias WebP ficam em `frontend/public/scenarios/security/`.

### Inteligência Artificial

- **Biblioteca**. Um integrante da equipe pergunta qual status o cadastro simula quando o banco fica indisponível. O assistente consulta a documentação e mostra a evidência. A opção de fonte indisponível demonstra como comunicar que o status ainda não pôde ser confirmado.
- **Hamburgueria**. Dois clientes fazem o mesmo pedido com níveis diferentes de detalhe. O atendente pede esclarecimentos para um deles e confirma o outro de imediato. Três cozinheiros executam as comandas, que terminam iguais. O inspetor compara as duas rodadas de atendimento.

Cada execução sorteia **Codex ou Claude Code** e os integrantes da equipe que participam. Os ícones flutuantes representam o assistente ao longo de uma sequência didática pré-calculada no Spring Boot. As duas simulações funcionam localmente sem serviços externos de IA.

## Mapa do Nivelamento NARA

Rota pública `/modulos/nivelamento`; `/modulos/logica` leva para ela. São quatro paradas: Lógica de Programação, GitHub, FastAPI, Dados e projeto final. As três primeiras estão abertas: a de GitHub exige Lógica concluída, e a de FastAPI, as cinco aulas de GitHub, sem a prática.

- **Mapa e Lista:** clicar em uma parada mostra os detalhes na mesma página. O mapa abre na parada em que a pessoa está. Lógica tem oito salas; GitHub, cinco; e FastAPI, cinco, com o estado de cada aula: concluída, próxima, falta o quiz, bloqueada ou em breve. Somente o servidor libera uma aula.
- **Personagem:** na primeira visita com conta, o servidor sugere um dos dez integrantes, de preferência entre os menos usados. O aluno fica com ele, sorteia outro ou escolhe. A escolha fica na conta e vale em qualquer aparelho; **Trocar personagem** não muda o progresso. Fechar sem confirmar não grava, e a pergunta volta na próxima visita.
- **Caminhada:** o personagem fica na próxima aula e anda até ela quando uma aula foi concluída desde a última visita naquele navegador. Só segue para o GitHub com as oito aulas de Lógica concluídas.
- **Outros casos:** visitante vê o mapa sem links; quem cursa outra trilha recebe o caminho para trocar; o administrador abre qualquer aula publicada sem gravar.

## Módulo Lógica de Programação · Guia das simulações

Para quem nunca programou. A linguagem é Python e cada aula acontece em um lugar do campus. Não há mini aula nem histórico: as abas são **Simulação**, **Teoria** e **Quiz**.

### Aula 1 · print e input (Recepção)

Rota `/modulos/logica/print-e-input`. O programa tem três linhas: dá boas-vindas, pergunta o nome e cumprimenta.

- **Simulação:** o painel da parede mostra o que o `print` escreve. No `input`, a reprodução para e só continua depois da resposta. O quadro “O que o programa guardou” passa de `nome = ?` para o nome digitado, que não é gravado no banco.
- **Erro para experimentar:** `print(Olá)`, sem aspas, mostra o `NameError` e a correção. Não conta como aula vista.
- **Teoria:** o que é Python, sua história, quem usa, `print`, `input`, o erro das aspas e o passo a passo para instalar Python e VS Code e executar o primeiro programa, com as fontes no fim da página. É consulta, não obrigatória.
- **Quiz:** seis questões de sintaxe; aprovação com cinco. Libera após ver a simulação até o fim.

| Operação | Contrato |
| --- | --- |
| `GET /api/logic/print-input/state` | Etapas da abertura e do exemplo de erro; não inicia progresso |
| `POST /api/logic/print-input/simulations` | Recebe `name` (1 a 30 caracteres, uma linha) e devolve as quatro etapas |

O servidor não executa Python: calcula as etapas, e as saídas exibidas foram conferidas no interpretador real.

### Aula 2 · Variáveis e tipos (Armários)

Rota `/modulos/logica/variaveis-e-tipos`, liberada após a aprovação na aula 1. Cada variável é um armário com etiqueta (nome), conteúdo (valor) e tipo.

- **Simulação:** quatro linhas enchem os armários `nome`, `idade`, `altura` e `caloura`; o `print` consulta dois deles sem esvaziá-los. Na linha 6, `idade = ____`, o programa para e o aluno completa o código com outro número inteiro. O valor novo entra no lugar do 18.
- **Avisos ao completar:** decimal, texto, número fora de 1 a 120 e o próprio 18 recebem explicações diferentes, sem perder a simulação.
- **Erro para experimentar:** `print("Idade: " + idade)` mostra o `TypeError` e a correção com vírgula. Não conta como aula vista.
- **Teoria:** variável, troca de valor, os tipos `str`, `int`, `float` e `bool`, regras para nomes e, como curiosidade, os oito tipos primitivos de Java comparados com Python. A curiosidade não cai no quiz.
- **Quiz:** seis questões de sintaxe; aprovação com cinco.

| Operação | Contrato |
| --- | --- |
| `GET /api/logic/variables/state` | Etapas da abertura e do exemplo de erro; não inicia progresso |
| `POST /api/logic/variables/simulations` | Recebe `age` (inteiro de 1 a 120, diferente de 18) e devolve as oito etapas |

### Aula 3 · Operadores aritméticos (Cantina)

Rota `/modulos/logica/operadores`, liberada após a aprovação na aula 2. O caixa soma dois sucos e um pastel, calcula o troco e divide a conta.

- **Simulação:** o painel mostra a conta como na escola (`2 × 5 + 8`) enquanto o código usa `*` e `/`. A linha 3 tem duas etapas, primeiro a multiplicação e depois a soma. Na linha 5, `pago = ____`, o programa para e o aluno informa o pagamento, de 18 a 100. A divisão mostra `9.0`, porque `/` sempre devolve decimal.
- **Avisos ao completar:** vazio, texto, decimal, valor que não cobre o total e valor acima de 100 recebem explicações diferentes.
- **Erro para experimentar:** `print(total / pessoas)` com `pessoas = 0` mostra o `ZeroDivisionError` e a correção. Não conta como aula vista.
- **Teoria:** os quatro operadores, ordem das contas, parênteses, contas com variáveis e divisão por zero. `//`, `%` e `**` aparecem como curiosidade, fora do quiz.
- **Quiz:** seis questões de sintaxe; aprovação com cinco.

| Operação | Contrato |
| --- | --- |
| `GET /api/logic/operators/state` | Etapas da abertura e do exemplo de erro; não inicia progresso |
| `POST /api/logic/operators/simulations` | Recebe `paid` (inteiro de 18 a 100) e devolve as onze etapas |

### Aula 4 · Condicionais (Catraca)

Rota `/modulos/logica/condicionais`, liberada após a aprovação na aula 3. O programa confere os créditos do cartão e decide se a catraca abre.

- **Simulação:** na linha 2, `creditos = ____`, o aluno informa de 0 a 10. O painel mostra a pergunta (`3 >= 1`) e a resposta (`True` ou `False`). As linhas do caminho não escolhido ficam apagadas, e a última roda sempre, por não ter recuo. No fim, um botão convida a ver o outro caminho; é opcional.
- **Movimento:** a pessoa entra e anda até a catraca. Com crédito, a barra abre e ela atravessa; sem crédito, dá um passo para trás e vai à recarga. Pausar congela a caminhada, a velocidade muda o passo e voltar etapas mostra o lugar anterior. Com movimento reduzido, ela aparece já no lugar final.
- **Avisos ao completar:** vazio, texto, decimal, zero à esquerda e valor acima de 10 recebem explicações diferentes.
- **Erro para experimentar:** `print` sem recuo mostra o `IndentationError` e a correção. O programa nem começa, então ninguém se mexe. Não conta como aula vista.
- **Teoria:** condição, `if` e `else`, sinais de comparação, `=` e `==`, dois pontos e recuo. `elif` aparece como passo além, fora do quiz.
- **Quiz:** seis questões de sintaxe; aprovação com cinco.

| Operação | Contrato |
| --- | --- |
| `GET /api/logic/conditionals/state` | Etapas da abertura e do exemplo de erro; não inicia progresso |
| `POST /api/logic/conditionals/simulations` | Recebe `credits` (inteiro de 0 a 10) e devolve oito etapas, com `gate`, `place` e `skipped` |

### Aula 5 · Repetição (Impressora de crachás)

Rota `/modulos/logica/repeticao`, liberada após a aprovação na aula 4. A aula tem duas partes na mesma simulação.

- **Parte 1, `for` e `range`:** quatro pessoas esperam nos lugares 0 a 3. O aluno escolhe se o range recebe um, dois ou três números (fim; começo e fim; começo, fim e pulo). A cada volta, a pessoa do número da vez busca o crachá e sai, e o destaque volta para a linha do `for`. O terceiro número é o pulo, não a quantidade de voltas.
- **Parte 2, `while`:** o aluno informa de 0 a 4 pessoas. Antes de cada volta o painel mostra a pergunta (`3 > 0`) e a resposta; com `True`, uma pessoa é atendida e a fila anda.
- **Erros:** aspas no range (`TypeError`) e `while` sem diminuir a fila, interrompido depois de três voltas com `KeyboardInterrupt`.
- **Limites da sala, não do Python:** começo de 0 a 3, fim de 0 a 4 e pulo de 1 a 3. O pulo negativo aparece só na Teoria.
- **Quiz:** seis perguntas, três de `range`, duas de `while` e uma de recuo; passa com cinco e só abre depois das duas partes.

| Endereço | O que faz |
|---|---|
| `GET /api/logic/loops/state` | Abertura até o range e os dois exemplos de erro; não inicia progresso |
| `POST /api/logic/loops-range/simulations` | Recebe `range` (lista de um a três textos) e devolve a parte 1 até a pergunta da fila; não inicia progresso. Exige login, mas não a aprovação na aula 4 |
| `POST /api/logic/loops/simulations` | Recebe `range` e `queue` e devolve as duas partes; é a execução avaliada. A quantidade de etapas depende das respostas |

### Aula 6 · Estruturas de dados (Almoxarifado)

Rota `/modulos/logica/estruturas-de-dados`, liberada após a aprovação na aula 5. A aula tem duas partes na mesma simulação, e nas duas o aluno dá um palpite antes de executar.

- **Palpite:** escolhido em botões junto da linha a completar. Não vai ao servidor, não é gravado nem vale nota: a página só o mostra ao lado do que apareceu.
- **Parte 1, lista:** `append` coloca o motor na posição 3, o aluno escolhe uma posição de 0 a 3, `len` conta os itens e o `for` percorre a lista. Maria Eduarda vai até cada caixa.
- **Parte 2, dicionário:** Bruno Raphael pede uma peça e uma quantidade de 1 a 9. Há três caminhos: entrega (a caixa muda de mãos e o valor diminui), quantidade insuficiente e peça não cadastrada. As placas da prateleira passam a mostrar a quantidade. “Fazer outro pedido” refaz só esta parte.
- **Erros:** posição que não existe (`IndexError`), chave que não existe (`KeyError`) e mudança em uma **tupla** (`TypeError`), com cadeado nas caixas. A leitura da tupla funciona; com lista, a mesma troca dá certo.
- **Teoria:** lista e dicionário, com adicionar, modificar e remover (pelo índice na lista, pela chave no dicionário), tupla com exemplos, quadro para escolher entre os três e conjunto como passo além.
- **Quiz:** seis perguntas, três de sintaxe (uma sobre tupla) e três de leitura de código; passa com cinco e só abre depois das duas partes.

| Endereço | O que faz |
|---|---|
| `GET /api/logic/structures/state` | Abertura até a posição e os três exemplos de erro; não inicia progresso |
| `POST /api/logic/structures-list/simulations` | Recebe `position` e devolve a parte 1 até o pedido; não inicia progresso. Exige login, mas não a aprovação na aula 5 |
| `POST /api/logic/structures/simulations` | Recebe `position`, `order` e `quantity` e devolve as duas partes; é a execução avaliada |

### Aula 7 · Funções (Oficina)

Rota `/modulos/logica/funcoes`, liberada após a aprovação na aula 6. A máquina da oficina é a função: as esteiras de entrada têm o nome dos parâmetros, e a de saída traz o que o `return` devolve.

- **Parte 1, `media(a, b)`:** o aluno informa duas notas inteiras de 0 a 10 e dá um palpite da média. André leva os valores, o destaque do código entra na função e ele volta com o resultado. As variáveis de dentro aparecem em um quadro próprio, que some quando a função termina.
- **Parte 2, `situacao(nota, minimo=7)`:** um `for` chama a função para Ana, Carlos e Pedro. O aluno informa a nota mínima (5, 6 ou 7) ou não informa e usa o padrão, em cinza na esteira. O palpite é quantas pessoas serão aprovadas. “Mudar a nota mínima” refaz só esta parte.
- **Erros:** falta um valor (`TypeError`), `print` no lugar de `return` (sem mensagem de erro, mas o resultado é `None`) e variável da função usada fora dela (`NameError`).
- **Teoria:** o que é e por que usar; partes; criar e chamar; parâmetro e argumento; valor padrão; `return`, `print` e `None`; vários valores; escopo; função que usa outra; listas; funções prontas e módulos; boas práticas; erros comuns; e, como passo além, `*args`, `**kwargs`, `lambda`, recursão e dicas de tipo.
- **Quiz:** seis perguntas, três de sintaxe e três de leitura de código; passa com cinco e só abre depois das duas partes.

| Endereço | O que faz |
|---|---|
| `GET /api/logic/functions/state` | Abertura até a chamada e os três exemplos de erro; não inicia progresso |
| `POST /api/logic/functions-average/simulations` | Recebe `first` e `second` e devolve a parte 1 até a nota mínima; não inicia progresso. Exige login, mas não a aprovação na aula 6 |
| `POST /api/logic/functions/simulations` | Recebe `first`, `second` e `minimum` (vazio usa o padrão) e devolve as duas partes; é a execução avaliada |

### Aula 8 · Orientação a objetos (Fábrica de robôs)

Rota `/modulos/logica/orientacao-a-objetos`, liberada após a aprovação na aula 7. A classe é o projeto; cada robô é um objeto. “O que o programa guardou” mostra a ficha da classe e a de cada objeto, com os próprios atributos.

- **Parte 1, `class Robo`:** o Beto chega sem características, e o `__init__` preenche `nome` e `bateria`, um atributo de cada vez. O aluno escolhe a bateria da Lia (30 a 100) e dá um palpite de com quanto ela fica depois que o Beto trabalha. Só a bateria do Beto muda, e a etiqueta `self` aponta quem está agindo.
- **Parte 2, herança e polimorfismo:** `Pintor` e `Entregador` herdam de `Robo` e trocam o método `trabalhar`. O aluno escolhe a classe do Max e diz o que ele vai fazer. A mesma chamada no `for` leva cada robô ao seu posto. “Mudar a classe do Max” refaz só esta parte.
- **Erros:** método sem `self` (`TypeError`), atributo que não existe e `__bateria` lida fora da classe (`AttributeError`).
- **Teoria:** o que é e quando usar; classe, objeto, atributo e método; atributos em seção própria (criar, ler, mudar, valor padrão, do objeto e da classe); partes da classe; `self`; criação do objeto; métodos; os quatro pilares; composição; `__str__`; boas práticas; erros comuns; e, como passo além, `@property`, `@dataclass`, `@classmethod`, `@staticmethod`, herança múltipla e a mesma ideia em Java.
- **Quiz:** seis perguntas, três de sintaxe e três de leitura de código; passa com cinco e só abre depois das duas partes. Com a aprovação, a trilha de Lógica fica concluída e o personagem segue para a parada GitHub.

| Endereço | O que faz |
|---|---|
| `GET /api/logic/objects/state` | Abertura até a criação da Lia e os três exemplos de erro; não inicia progresso |
| `POST /api/logic/objects-robot/simulations` | Recebe `battery` e devolve a parte 1 até a escolha da classe; não inicia progresso. Exige login, mas não a aprovação na aula 7 |
| `POST /api/logic/objects/simulations` | Recebe `battery` e `kind` (`Robo`, `Pintor` ou `Entregador`) e devolve as duas partes; é a execução avaliada |

## Módulo GitHub · Guia das simulações

### Aula 1 · Primeiro commit (Estúdio de fotos)

Rota `/modulos/github/primeiro-commit`, liberada para quem concluiu Lógica. Um commit é uma foto do projeto: cada pessoa leva um arquivo, `git add` a põe no palco e `git commit` tira a foto, que vai para a parede do histórico. O terminal mostra as respostas em inglês, como no Git; nenhum comando é executado no servidor, e os códigos dos commits são fictícios.

- **Parte 1:** `ls`, `git init`, `git status` e `git add ____`. O aluno escolhe `jogo.py`, `README.md` ou o ponto e dá um palpite de quantos arquivos saem na foto. O ponto leva também `senhas.txt`, com um alerta.
- **Parte 2:** um arquivo guardado muda e passa de novo por `git add`. O aluno escreve a mensagem do segundo commit (3 a 50 caracteres) e dá um palpite sobre a primeira foto; `git log --oneline` mostra as duas.
- **Onde está cada arquivo:** três quadros, com a pasta, o palco (preparados) e o histórico.
- **Erros:** commit sem `git add`, pasta sem `git init` e Git sem nome e e-mail.
- **Teoria:** o que são Git e GitHub, como funcionam, história, as três áreas, cada comando e suas partes, passo a passo de instalação do Git e do VS Code nos três sistemas, conta, acesso, senhas e erros comuns.
- **Quiz:** seis perguntas, três de comandos e três de leitura do terminal; passa com cinco e só abre depois das duas partes.

| Endereço | O que faz |
|---|---|
| `GET /api/git/commit/state` | Abertura até o `git add` e os três exemplos de erro; não inicia progresso |
| `POST /api/git/commit-first/simulations` | Recebe `target` e devolve a parte 1 até a mensagem do segundo commit; não inicia progresso. Exige login, mas não a conclusão de Lógica |
| `POST /api/git/commit/simulations` | Recebe `target` e `message` e devolve as duas partes; é a execução avaliada |

### Aula 2 · Histórico e desfazer (Arquivo de fotos)

Rota `/modulos/github/historico-e-desfazer`, liberada após a aprovação na aula 1. Continua o mesmo jogo, com dois commits e `senhas.txt` ainda à vista. Quem mudou vai à mesa de comparação; quem é ignorado passa ao tapete `.gitignore`, mas não sai da sala.

- **Parte 1:** `git diff` mostra o número trocado sem querer (7 por 70), com as duas versões lado a lado, e `git restore` descarta a mudança. O aluno escolhe a linha do `.gitignore` (`senhas.txt`, `*.txt` ou `*.py`) e dá um palpite de quantos arquivos novos somem do `git status`. Com `*.py` nenhum some, porque o Git já acompanha `jogo.py`, e a aula corrige a linha.
- **Parte 2:** com três fotos na parede, o aluno escolhe qual commit desfazer e dá um palpite de quantas ficam. São quatro: `git revert` acrescenta uma foto. Ao desfazer “Ignora as senhas”, a senha volta para a lista.
- **O que mudou e onde está:** a comparação, a pasta, a lista do `.gitignore` e o histórico.
- **Erros:** `git restore` com o nome errado, `git revert` com mudança não guardada e `.gitignore` criado depois do commit da senha.
- **Teoria:** qual comando usar em cada situação, cada comando e suas partes, como ler o `git diff`, regras e modelo do `.gitignore`, erros comuns e, fora do quiz, `git reset` e `git commit --amend`.
- **Quiz:** seis perguntas, três de comandos e três de leitura; passa com cinco.

| Endereço | O que faz |
|---|---|
| `GET /api/git/history/state` | Abertura até a escolha do `.gitignore` e os três exemplos de erro; não inicia progresso |
| `POST /api/git/history-ignore/simulations` | Recebe `pattern` e devolve a parte 1 até a escolha do commit; não inicia progresso. Exige login, mas não a aprovação na aula 1 |
| `POST /api/git/history/simulations` | Recebe `pattern` e `commit` (`b4ce1d7` ou `e25a9c3`) e devolve as duas partes; é a execução avaliada |

### Aula 3 · Enviar e baixar (Correio)

Rota `/modulos/github/enviar-e-baixar`, liberada após a aprovação na aula 2. Continua o mesmo jogo, com três commits. Cada commit é um pacote, e a sala tem três lugares: o computador do aluno, a agência do GitHub e o computador do colega. Os pacotes só mudam de lugar quando chega quem os leva. O endereço do repositório é fictício, e nada é enviado ao GitHub.

- **Parte 1:** `git remote add` cadastra o endereço, `git push -u` envia os três commits e o colega usa `git clone`. O aluno escolhe fazer 0, 1 ou 2 commits novos e dá um palpite de quantos pacotes chegam no próximo `git push`. Com 0, a resposta é `Everything up-to-date`.
- **Parte 2:** o colega envia o `README.md`, e o `git status` do aluno ainda diz que está tudo em dia. O aluno escolhe `git fetch`, `git pull` ou `git push` e dá um palpite: o arquivo já aparece na pasta? O `fetch` deixa o pacote fechado na prateleira `origin/main`; o `pull` atualiza a pasta; o `push` é recusado. Os três caminhos terminam com o `git pull` feito e os três lugares iguais.
- **Onde está cada commit:** uma tabela com uma linha por commit e uma coluna por lugar, os arquivos da pasta do aluno e o endereço `origin`.
- **Erros:** `git push` sem endereço, `git remote add` repetido (resolvido com `git remote set-url`) e commits dos dois lados, em arquivos diferentes (resolvido com `git pull --no-rebase`). Conflito na mesma linha fica para a aula 4.
- **Teoria:** as palavras (`origin`, `main`, `origin/main`), as diferenças entre comandos parecidos, cada comando e suas partes, o que o `git status` diz sobre o GitHub, como enviar o primeiro projeto, público ou privado, o que nunca enviar, como entrar na conta, a rotina diária, erros comuns e, fora do quiz, `git push --force`.
- **Quiz:** seis perguntas, três de comandos e três de leitura; passa com cinco.

| Endereço | O que faz |
|---|---|
| `GET /api/git/remote/state` | Abertura até a escolha dos commits e os três exemplos de erro; não inicia progresso |
| `POST /api/git/remote-push/simulations` | Recebe `commits` (`0`, `1` ou `2`) e devolve a parte 1 até a escolha do comando; não inicia progresso. Exige login, mas não a aprovação na aula 2 |
| `POST /api/git/remote/simulations` | Recebe `commits` e `command` (`fetch`, `pull` ou `push`) e devolve as duas partes; é a execução avaliada |

### Aula 4 · Branches e conflitos (Duas bancadas)

Rota `/modulos/github/branches-e-conflitos`, liberada após a aprovação na aula 3. Cada branch é uma bancada, e cada mudança é uma peça com encaixe próprio. `git switch` leva a pessoa de uma para a outra; `git merge` leva a peça de `dicas` até a `main`.

- **Parte 1:** `git switch -c dicas` cria a branch, e um commit muda a pergunta do jogo. **Primeiro palpite:** a mudança aparece ao voltar para a `main`? Não chama o servidor. Depois, o aluno escolhe o que houve na `main` (nada, ou um commit no `README.md`) e dá o segundo palpite: nasce um commit de união? Com a `main` parada, ela só avança (`Fast-forward`).
- **Parte 2:** as duas branches mudam a mesma linha, e o `git merge` para em `CONFLICT`. A aula explica as marcas, o aluno escolhe a linha que fica (a da `main`, a de `dicas` ou as duas combinadas) e dá o terceiro palpite: salvar basta? Não: faltam `git add` e `git commit`. No fim, `git branch -d` apaga a branch já unida.
- **As duas linhas:** o histórico desenhado, com a branch atual destacada, e o `jogo.py`, com a origem de cada linha.
- **Erros:** trocar de branch com mudança não guardada, `git commit` com conflito aberto e uma marca esquecida, que o Python recusa.
- **Teoria:** o que é uma branch e quando criar, cada comando e suas partes, **o que é um conflito, quando acontece, como ler as marcas e como resolver passo a passo**, também no VS Code e no `git pull`, como evitar, bons nomes, a branch no GitHub, erros comuns e, fora do quiz, `git stash` e `git rebase`.
- **Quiz:** seis perguntas, três de comandos e três de leitura; passa com cinco.

| Endereço | O que faz |
|---|---|
| `GET /api/git/branches/state` | Abertura até a escolha sobre a `main` e os três exemplos de erro; não inicia progresso |
| `POST /api/git/branches-merge/simulations` | Recebe `main` (`same` ou `other`) e devolve a sequência até o conflito; não inicia progresso. Exige login, mas não a aprovação na aula 3 |
| `POST /api/git/branches/simulations` | Recebe `main` e `line` (`main`, `dicas` ou `both`) e devolve as duas partes; é a execução avaliada |

### Aula 5 · Pull request (Sala de revisão)

Rota `/modulos/github/pull-request`, liberada após a aprovação na aula 4. A tarefa desce pelo quadro (Aberta, Em revisão, Aprovada, Na main); a proposta vai para a mesa, o colega revisa e, no merge, ela entra na prateleira da `main`. **Nada é enviado ao GitHub:** a página do pull request é uma simulação.

- **Parte 1:** a issue #1 pede um contador de tentativas. O aluno cria a branch, faz o commit e envia. Depois escolhe a descrição do pull request (`Closes #1`, `Ajuda na tarefa #1` ou `Atualiza o jogo`) e dá o palpite: a issue vai fechar sozinha no merge? Só com `Closes`.
- **Parte 2:** o colega testa a branch, acha um erro na contagem e marca Request changes. O aluno escolhe corrigir na mesma branch ou abrir outro pull request e dá o palpite: a correção aparece no #2? Em outro, não: a conversa fica para trás, e a aula mostra o caminho de volta. Com a aprovação, vêm o merge, `git pull`, `git branch -d` e `git fetch --prune`.
- **A página no GitHub:** issue, situação, descrição, conversa, commits e linhas mudadas, com os nomes em inglês do site e a tradução ao lado.
- **Erros:** commit direto na `main`, pull request com conflito e esquecer o `git pull` depois do merge.
- **Teoria:** **issues** (o que são, para que servem, como abrir, um exemplo bom e um ruim, organização e etiquetas, como ligar ao pull request, conversar e fechar), pull request (como abrir, revisar e receber uma revisão), três formas de merge, cada comando e suas partes, proteção da `main`, fork, erros comuns, o ciclo completo e, fora do quiz, o programa `gh`.
- **Quiz:** seis perguntas, três de fluxo e três de leitura; passa com cinco.

| Endereço | O que faz |
|---|---|
| `GET /api/git/pull/state` | Abertura até a escolha da descrição e os três exemplos de erro; não inicia progresso |
| `POST /api/git/pull-open/simulations` | Recebe `description` (`closes`, `mentions` ou `none`) e devolve a sequência até o pedido de mudança; não inicia progresso. Exige login, mas não a aprovação na aula 4 |
| `POST /api/git/pull/simulations` | Recebe `description` e `fix` (`same` ou `new`) e devolve as duas partes; é a execução avaliada |

### Prática · Seu primeiro repositório

Rota `/modulos/github/pratica`, liberada após a aula 5. Não tem sala nem quiz: à esquerda, cinco passos que abrem um de cada vez, com os comandos; à direita, o código da conta, o campo do link e a lista de conferência. Aqui o aluno usa o Git e o GitHub de verdade. Regras, rotas e limites em [Meu aprendizado](learning.md#prática-de-github).

## Módulo FastAPI · Guia das simulações

Uma mesma API cresce em cinco aulas: a **Biblioteca do NARA**. O visitante é quem pede, a atendente é a API, a placa do balcão é a rota e a estante guarda os dados. O servidor não executa Python: monta as respostas copiadas do FastAPI 0.170.7. O navegador da tela também é simulado.

### Aula 1 · Primeira API (Balcão)

Rota `/modulos/fastapi/primeira-api`, liberada após as cinco aulas de GitHub. O `main.py` tem uma rota, que devolve três livros.

- **Parte 1:** o aluno escreve o endereço do `@app.get` e dá o palpite: o navegador mostra a lista, o código ou uma página vazia? Com o servidor ligado, a biblioteca abre; o visitante leva o pedido GET, a atendente procura a rota, busca na estante e volta com `200` e o JSON.
- **Parte 2:** ele pede um endereço que não criou e dá o palpite. A resposta é `404`, com o servidor ainda ligado. No fim, `/docs` mostra a rota que ele escreveu.
- **Erros:** esquecer o `@app.get`, digitar o endereço errado e pedir com o servidor desligado, em que não há código de resposta.
- **Teoria:** API, HTTP, endereço, tipos de pedido, códigos, JSON, história e uso do FastAPI, o código linha por linha, criação da API no computador (`venv`, `pip`, `fastapi dev`), cada comando, leitura do terminal, `/docs`, erros comuns, `.gitignore` e, fora do quiz, `uv`, `fastapi run` e `async def`.
- **Quiz:** seis perguntas, metade de leitura; passa com cinco.

| Endereço | O que faz |
|---|---|
| `GET /api/fastapi/first/state` | Abertura até a escrita da rota e os três exemplos de erro; não inicia progresso |
| `POST /api/fastapi/first-route/simulations` | Recebe `route` e devolve a sequência até a segunda pergunta; não inicia progresso |
| `POST /api/fastapi/first/simulations` | Recebe `route` e `address` (`/autores`, `/revistas` ou `/filmes`) e devolve as duas partes; é a execução avaliada |

### Aula 2 · Parâmetros (Estantes)

Rota `/modulos/fastapi/parametros`, liberada após a aprovação na aula 1. A API guarda três livros, cada um com `id`, `titulo` e `autor`. As três perguntas ficam dentro do navegador, e o endereço é montado com a escolha.

- **Parte 1:** o aluno escolhe o número de `/livros/__` e dá o palpite: qual livro volta? O FastAPI transforma o texto em número, e a atendente confere os livros na ordem da lista até achar.
- **Parte 2:** ele escolhe o autor de `/livros?autor=__` e dá o palpite: quantos livros voltam? Ela percorre a estante, e só os livros daquele autor ficam em destaque. Clarice devolve `[]` com `200`.
- **Parte 3:** ele pede `/livros/dois` ou `/livros/2.5`. A resposta é `422`, e a atendente não sai do balcão: a função não é executada.
- **Erros:** nomes diferentes na rota e na função, rota fixa depois da rota com chaves e livro que não existe (`null` com `200`; o `404` fica para a aula 4).
- **Teoria:** caminho e consulta, os dois códigos linha por linha, leitura do endereço, dois filtros, espaços e acentos, tipos, obrigatório e opcional, leitura do `422`, `404` ou `422`, ordem das rotas, continuação do projeto no computador, `/docs` e erros comuns.
- **Quiz:** seis perguntas, metade de leitura; passa com cinco.

| Endereço | O que faz |
|---|---|
| `GET /api/fastapi/params/state` | Abertura até a escolha do número e os três exemplos de erro; não inicia progresso |
| `POST /api/fastapi/params-path/simulations` | Recebe `book` (1 a 3) e devolve a sequência até a segunda pergunta; não inicia progresso |
| `POST /api/fastapi/params-query/simulations` | Recebe `book` e `author` (`Machado`, `Rachel` ou `Clarice`) e devolve até a terceira pergunta; não inicia progresso |
| `POST /api/fastapi/params/simulations` | Recebe também `number` (`dois` ou `2.5`) e devolve as três partes; é a execução avaliada |

### Aula 3 · Receber dados (Recebimento de livros)

Rota `/modulos/fastapi/receber-dados`, liberada após a aprovação na aula 2. A estante tem três livros e um quarto lugar vazio. O aluno escolhe entre fichas prontas; o JSON ele escreve no próprio computador, pela página `/docs`.

- **Parte 1:** ele escolhe o livro e dá o palpite: qual código volta? O FastAPI confere a ficha com o modelo `Livro`, a função calcula o `id`, e a atendente leva o livro à estante. A resposta é `201`.
- **Parte 2:** ele escolhe o problema da ficha (sem o ano ou ano `"mil"`) e dá o palpite: o livro entra? A resposta é `422`, a atendente não sai do balcão, e a estante não muda.
- **Parte 3:** ele pede a lista e dá o palpite: quantos livros há? São quatro. A última etapa avisa que a lista volta ao começo quando o servidor recarrega; o motivo fica para a aula 4.
- **Erros:** `get` no lugar de `post` (`405`), função sem o `BaseModel` (`422` com `query`) e vírgula sobrando no JSON. Nos dois primeiros, quem envia é um aplicativo, porque a página `/docs` se adapta ao código e não mandaria essa ficha.
- **Teoria:** corpo do pedido, modelo e rota linha por linha, regras do JSON, campos obrigatórios e opcionais, o que o modelo aceita, leitura do `422` do corpo, `GET` e `POST` comparados, por que o navegador só faz `GET`, `405`, continuação do projeto no Windows, Linux e macOS e erros comuns.
- **Quiz:** seis perguntas, quatro delas de leitura; passa com cinco.

| Endereço | O que faz |
|---|---|
| `GET /api/fastapi/body/state` | Abertura até a escolha da ficha e os três exemplos de erro; não inicia progresso |
| `POST /api/fastapi/body-send/simulations` | Recebe `title` (`Vidas Secas`, `Capitães da Areia` ou `Iracema`) e devolve a sequência até a segunda pergunta; não inicia progresso |
| `POST /api/fastapi/body-check/simulations` | Recebe também `problem` (`sem o ano` ou `ano mil`) e devolve até a terceira pergunta; não inicia progresso |
| `POST /api/fastapi/body/simulations` | Recebe `title` e `problem` e devolve as três partes; é a execução avaliada |
