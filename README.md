# NARA Lab

O NARA Lab é uma plataforma educativa de simulações interativas. Em uma sala isométrica em pixel art, personagens representam componentes de um sistema para ajudar professores e estudantes a relacionar o que acontece em cada etapa com o código, os dados e o resultado da operação.

## O que a plataforma contempla

- Página inicial responsiva com ícones animados, catálogo por áreas e uma aba **Como funciona** com a proposta didática e orientações para a primeira demonstração.
- **Spring Security no CCT**: identificação na portaria, acesso por perfil e laboratório, autorização de alunos pelo responsável e resultados 200/401/403.
- **API e comunicação HTTP**: a ponte entre casa e CCT apresenta o contrato; envelopes representam consulta e resposta, com resultados 200, 404 e 503.
- Módulo **Backend** com o cenário **Cadastro de Produtos**, que acompanha um `POST /produtos` simulado no Spring Boot. Cliente, Controller, Service, Entity, Repository e Banco têm papéis identificáveis na sala.
- **CRUD na escola**: aluno, professor e secretaria demonstram cadastro, consulta, atualização e exclusão de registros de notas, com histórico detalhado em níveis iniciante e técnico.
- **DTO e boletim escolar**: compare DTO de entrada, entidade e DTO de saída; o boletim exibe somente os campos selecionados para a resposta.
- **Validação e tratamento de erros**: acompanhe a conferência dos campos, a interrupção por exceção e a preparação de uma resposta orientativa, com exemplos de 400, 404 e 503.
- **Persistência com Spring Data JPA**: acompanhe a gravação de uma nota, veja a linha em uma ficha da tabela e consulte o registro em uma nova sessão.
- **Relacionamentos entre entidades**: duas salas de aula, três estudantes e uma secretaria demonstram o vínculo entre aluno e turma, consultas e transferências.
- **Transações com @Transactional**: compare duas escritas confirmadas juntas com o rollback de uma transferência quando a segunda escrita falha.
- **Inicialização e injeção de dependência na lanchonete**: duas mesas representam configurações independentes; o pedido exato, a comanda, os beans e a entrega conectam bibliotecas, propriedades e construtores.
- Módulo **Inteligência Artificial** com a **Biblioteca**, sobre respostas apoiadas em documentação, e a **Hamburgueria**, sobre como a precisão de um prompt muda o atendimento.
- Laboratório em pixel art inspirado na sala real, com estações de trabalho, data center e dez sprites da equipe. Cada execução sorteia seis integrantes distintos, um por papel. Os personagens caminham para entregar o envelope, e Service, Repository e Entity têm postos sentados.
- Configuração de nome, preço, falha simulada, nível da legenda e velocidade. As preferências podem ser salvas no navegador.
- Controles para reproduzir, pausar, retomar, avançar, voltar e reiniciar. O inspetor mostra requisição e resposta HTTP, código Java, estado e histórico da etapa selecionada.
- Aba **Contexto/Objetivo** nas simulações de Backend, disponível antes da execução: explica por que aprender o conceito, o significado dos elementos da cena e os conhecimentos necessários, com definições para iniciantes e objetivos de aprendizagem.
- Aba **Teoria** nas dez simulações de Backend, com conteúdo específico, diagramas, exemplos comentados, cuidados e referências oficiais em inglês, disponível antes da execução.
- **Quiz ao lado do título** em cada simulação de Backend: 8 questões, liberadas após reproduzir todas as etapas de uma execução. Saltar ao fim não libera o acesso. A correção explica as respostas, mostra parabéns a partir de 6 acertos (75%) e recomenda o que estudar conforme os erros. A liberação vale durante a visita à página, sem cadastro ou armazenamento de resultados, e o quiz permite novas tentativas.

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

A liberação permanece durante a visita à simulação, inclusive após executar outros exemplos nela. Recarregar ou sair da rota exige visualizar uma execução novamente. As respostas ficam em memória enquanto o componente do quiz estiver montado; não há cadastro, envio de notas ou armazenamento permanente dos resultados.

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

**Persistência e limites:** preferências em `nara-lab.backend.security.settings.v1` excluem matrícula e senha. Elenco, execução, autorização emitida e resultado do quiz não são salvos. Cada execução é independente. Perfil, responsabilidade e autorização são condições didáticas enviadas para calcular o roteiro; uma aplicação real deve obter essas informações de fontes confiáveis no servidor. A aula não instala proteção Spring Security nas outras APIs, não cria usuários, sessões ou tokens e não é uma implementação de login para produção. O Código mostra trechos com SecurityFilterChain, @PreAuthorize e PasswordEncoder para relacionar a analogia aos mecanismos reais. Os status 401/403 pertencem ao contrato ilustrado; outras configurações podem redirecionar para login.

**Arquivos:** `SecuritySimulationController.java`, `security-simulator.jsx`, `security-room.jsx`, `security-scene.mjs` e `security-content.mjs`. A arte original fica em `backend/sprites/security/cct.png`; a variação com portas abertas, em `cct-portas-abertas.png`; cópias WebP ficam em `frontend/public/scenarios/security/`.

### Inteligência Artificial

- **Biblioteca**. Um integrante da equipe pergunta qual status o cadastro simula quando o banco fica indisponível. O assistente consulta a documentação e mostra a evidência. A opção de fonte indisponível demonstra como comunicar que o status ainda não pôde ser confirmado.
- **Hamburgueria**. Dois clientes fazem o mesmo pedido com níveis diferentes de detalhe. O atendente pede esclarecimentos para um deles e confirma o outro de imediato. Três cozinheiros executam as comandas, que terminam iguais. O inspetor compara as duas rodadas de atendimento.

Cada execução sorteia **Codex ou Claude Code** e os integrantes da equipe que participam. Os ícones flutuantes representam o assistente ao longo de uma sequência didática pré-calculada no Spring Boot. As duas simulações funcionam localmente sem serviços externos de IA.

## Tecnologias

| Parte | Tecnologias |
| --- | --- |
| Backend | Java 21, Spring Boot 3.5.16, Spring Web MVC e Maven |
| Frontend | Next.js 16.2.6, React 19.2.6, JavaScript com JSX, CSS e Canvas 2D |
| Comunicação | HTTP e JSON |
| Testes do backend | JUnit 5 e MockMvc |
| Preferências locais | `localStorage` |

## Executar localmente

**Acesso:** os comandos abaixo iniciam os processos e o catálogo. Para abrir e executar simulações, é obrigatório habilitar as contas e configurar PostgreSQL/SMTP nos dois serviços. O fluxo completo com Docker está em [Contas reais e autenticação](#contas-reais-e-autenticação); as regras estão em [Permissões e acesso](docs/access-control.md). Desabilitar contas não libera as aulas.

Em um terminal, com JDK 21 e Maven:

~~~sh
cd backend
mvn spring-boot:run
~~~

Em outro terminal, com Node.js 22.12 ou superior e npm:

~~~sh
cd frontend
npm ci
npm run dev
~~~

O comando `npm run dev` usa Webpack explicitamente. Essa é uma alternativa ao compilador padrão para investigar a demora observada neste ambiente, cujo log apresentou `Slow filesystem detected` e ficou em `Compiling /…`. Se o servidor já estava aberto ao alterar o comando, encerre-o com `Ctrl+C` e execute `npm run dev` novamente. O backend deve rodar separadamente e a infraestrutura de contas precisa estar configurada para executar simulações.

Acesse [NARA Lab em localhost:3000](http://localhost:3000), abra **Acessar módulos** e escolha **Backend** para ver as dez simulações ou **Inteligência Artificial** para os cenários de IA. O Next.js encaminha as chamadas da API para o Spring em `http://127.0.0.1:8080` por padrão. Para outro endereço, defina a variável `SPRING_API_URL` no frontend.

Para verificar o projeto, execute `mvn test` em `backend/` e `npm run build` em `frontend/`.

Em `frontend/`, `node --test tests/*.test.mjs` verifica a movimentação escolar e as regras dos quizzes: quantidade de questões, pontuação, limite de 75%, recomendações e verificação de etapas concluídas.

## Documentação da API

### Acessar o Swagger na porta 8080

1. Na pasta `backend/`, execute `mvn spring-boot:run`. Se uma versão anterior do backend já estiver rodando na porta `8080`, encerre aquela instância e inicie o projeto novamente.
2. Aguarde o Spring Boot indicar que o servidor iniciou na porta `8080` e abra o [Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html).
3. Expanda **`Módulo backend\Springboot`** ou **Módulo — Inteligência Artificial** para ver os endpoints da área.

O Swagger é servido diretamente pelo Spring Boot. Basta iniciar o backend para consultar a interface ou baixar a [especificação OpenAPI em JSON](http://127.0.0.1:8080/v3/api-docs).

- `GET /api/scenarios` lista os cenários disponíveis e seus identificadores.
- `POST /api/simulations` recebe o identificador, os dados do produto e a opção de falha (`none` para nenhuma). Retorna as etapas ordenadas e o resultado didático.

A execução das simulações agora exige Bearer de conta real autorizada no backend. Sem credencial, **Try it out** retorna 401. O fluxo habitual de execução autenticada é pela interface após entrar em `/conta`; o JWT permanece no servidor. Quando autenticados, os três exemplos retornam HTTP `200` na API e exibem `201`, `400` ou `503` dentro de `simulatedResponse.status`. Se você enviar uma configuração inválida, a própria API retorna HTTP `400`.

- `GET /api/ia/scenarios` lista os cenários `biblioteca` e `hamburgueria`.
- `POST /api/ia/simulations` recebe `scenario` e retorna o assistente sorteado, as etapas e o resultado. Na biblioteca, use `sourceAvailable: false` para simular falha de acesso à documentação. O Swagger oferece exemplos para os dois cenários.

- `GET /api/school/scenarios` lista os cenários escolares `school-grades`, `school-dto`, `school-validation`, `school-jpa`, `school-relationships` e `school-transactions`.
- `POST /api/school/simulations` calcula o CRUD a partir de `operation`, `inputs`, `records`, `nextId` e `failure`. HTTP `200` pertence ao cálculo; `simulatedResponse.status` representa o resultado didático. IDs/configurações inválidas geram HTTP `400` na própria API. O navegador envia o snapshot da sessão; não há armazenamento acadêmico real.
- `POST /api/school/dto/simulations` recebe `inputs` (`student`, `subject`, `grade`) e `failure` (`none` ou `database-unavailable`). Retorna `schemaVersion`, `steps` e `simulatedResponse`. Cada etapa inclui os snapshots `inputDto`, `entity`, `persisted` e `outputDto`, além de movimento, código, legenda e histórico nos dois níveis. A API retorna HTTP `200` quando calcula a demonstração; configurações inválidas retornam HTTP `400` na própria API. O Swagger oferece exemplos de sucesso, nota inválida e indisponibilidade.

O endpoint `POST /api/school/validation/simulations` recebe `operation` (`create` ou `read`), `inputs` e `failure` (`none` ou `database-unavailable`). A criação usa aluno, disciplina e nota; a consulta usa ID inteiro positivo. Retorna `schemaVersion`, `steps` e `simulatedResponse`, com snapshots de `requestBody`, `records`, `fieldErrors`, `exception`, `handled`, `responseBody` e `responseStatus`. Os HTTP didáticos são `201/200/400/404/503`; a API retorna HTTP `200` para sequências calculadas e HTTP `400` para configurações inválidas. O Swagger traz exemplos.

`POST /api/school/jpa/simulations` recebe `inputs` (`student`, `subject`, `grade`) e `failure` (`none` ou `database-unavailable`). Cada etapa contém o estado da sessão, a entidade, as linhas confirmadas, o ID de consulta e as respostas didáticas de escrita e leitura quando disponíveis. O SQL e seus parâmetros aparecem nas etapas correspondentes. `simulatedResponse` representa o desfecho da sequência.

## Créditos de interface

O carrossel de módulos é uma adaptação de **Skiper 49 / Carousel_003**, de [Skiper UI](https://skiper-ui.com/v1/skiper49), criado por [Gurvinder Singh](https://gxuri.me), utilizando Swiper.js. O crédito é mantido para o uso da versão gratuita do componente.

## Contas reais e autenticação

A primeira versão de **contas reais, JWT e sessões persistentes** está implementada. Veja [Autenticação: funcionamento, endpoints e execução](docs/authentication-implementation.md) e a [proposta original](docs/authentication-architecture.md). A simulação de Spring Security continua sendo uma aula independente das contas reais.


A página `/conta`, acessível por **Minha conta**, oferece cadastro, confirmação por código de e-mail, login, recuperação/troca de senha e saída da sessão atual ou de todos os dispositivos. Os catálogos permanecem públicos, mas as aulas e suas APIs exigem conta confirmada com papel `LEARNER` ou `ADMIN`. Notas, quizzes e mapa ainda não foram integrados às contas. Consulte [Permissões e acesso](docs/access-control.md).

- Spring Security valida JWT RS256, emissor, audiência, datas e sessão ativa no PostgreSQL. JWT dura até dez minutos; sessão tem limite absoluto de sete dias. Logout e recuperação/troca de senha revogam sessões imediatamente.
- O navegador recebe apenas cookie opaco HttpOnly/SameSite, Secure em produção. JWT e refresh ficam cifrados no banco do BFF; não chegam a URL, localStorage, props ou respostas públicas. Renovação automática usa refresh rotativo de uso único e bloqueio transacional para concorrência.
- Senhas usam PBKDF2-HMAC-SHA256 do Spring com 600.000 iterações, salt aleatório e identificação da versão do encoder. Regra: 8–128 caracteres, letras, números e símbolo. Contas precisam confirmar o e-mail antes de entrar.
- PostgreSQL/Flyway mantém usuários, papéis, sessões, hashes de refresh, desafios de e-mail, sessões web cifradas e limites de tentativas. O BFF só acessa sua tabela. CSRF e origem são verificados em toda mutação pública de conta, inclusive login.
- `/api/auth/*` é o contrato público documentado; `/internal/auth/*` é exclusivo da rede privada/BFF e está descrito no OpenAPI do backend quando contas estão habilitadas. O proxy genérico foi substituído por lista explícita de rotas de demonstração.

Para testar o fluxo completo com Docker/Compose e OpenSSL:

```bash
./scripts/setup-local-auth.sh
docker compose --profile dev up --build
```

Abra `http://localhost:3000/conta` e consulte o código na caixa local `http://localhost:8025`. Mailpit é exclusivo do desenvolvimento e não envia e-mails externos. O script preserva segredos existentes; `.env` e `.secrets/` ficam fora do Git e das imagens. Backend/banco não têm portas públicas. O Compose base é local; para VPS/Coolify, seguir a configuração HTTPS/SMTP e o override de produção descritos na documentação.

Sem essa infraestrutura, `NARA_AUTH_ENABLED` é falso por padrão: os processos e o catálogo continuam funcionando, mas as simulações ficam bloqueadas. Não há login fictício nem confirmação automática. Os arquivos principais têm Javadocs/JSDoc explicando limites, transações e proteção de credenciais.

Validação desta alteração: **50 testes gerais do backend e 12 testes de autenticação/permissões com PostgreSQL real passaram**, assim como 26 testes Node do frontend e o build de produção. O teste com Chromium verificou cadastro/SMTP/confirmação/login, cookie HttpOnly, retorno após recarregar, restrição do banco, CSRF/origem, refresh concorrente e automático, logout global, ausência de JWT nas respostas públicas e layout móvel. Também percorreu as 12 aulas como visitante, verificou o retorno seguro após login, execução autenticada, negativa administrativa para estudante, permissão real de ADMIN e sua remoção sem renovar o JWT, além da volta ao login após revogação da sessão. `npm audit` terminou sem vulnerabilidades reportadas após atualizar o Next.js para 16.5.3 e dependências transitivas. Os arquivos Compose foram validados; os contêineres não foram executados nesta sessão porque o ambiente não tem permissão de acesso ao daemon Docker. SMTP externo e deploy na VPS ainda precisam da configuração real do grupo.

### Permissões e acesso — etapa 1 concluída

- Visitantes veem apresentação e catálogos. Abrir uma das 12 aulas exige login confirmado; o destino é preservado e validado por lista de páginas internas.
- Spring Security protege execução e estados das aulas, consultando papéis reais no banco a cada requisição. Estudantes não acessam a administração; mudanças de papel e revogação de sessão valem sem esperar outro login.
- O BFF encaminha JWT somente no servidor e exige CSRF/origem nas execuções. Desabilitar contas ou perder conexão não libera a aula.
- `/admin` e `/api/admin/access` formam a área restrita inicial. A primeira conta administrativa pode ser criada pelo comando local abaixo; dashboard e MFA ainda pertencem às etapas seguintes. Não há senha administrativa padrão nem promoção pelo cadastro.
- A próxima entrega é persistir progresso e quizzes e oferecer “Meu aprendizado”. Regras, matriz de acesso e contratos estão em [access-control.md](docs/access-control.md).

### Primeiro administrador — criação controlada

Com o Docker acessível e o arquivo privado `.secrets/admin-bootstrap.json` preparado, execute na raiz:

```bash
./scripts/create-admin.sh
```

O comando reconstrói o backend e provisiona a conta com papel ADMIN, senha em hash e e-mail confirmado pela operação do responsável pelo servidor. Lê as credenciais por stdin, não as registra nem inclui nas imagens e remove o arquivo de entrada após sucesso. Não sobrescreve senhas, não promove contas comuns existentes e não cria outro administrador quando já há um provisionado. Veja [detalhes e limites](docs/access-control.md#provisionar-o-primeiro-administrador). Após sucesso, entre em `/conta` para acessar `/admin`. Dashboard e segundo fator ainda serão implementados.

## Passos futuros

O catálogo já exibe as áreas abaixo. Os conteúdos indicados são propostas iniciais para as próximas implementações.

| Módulo a implementar | Primeiro cenário proposto |
| --- | --- |
| Lógica de Programação | Percorrer condicionais e laços, observando o valor das variáveis a cada passo |
| Frontend | Acompanhar eventos de formulário, validação e atualização da interface |
| Banco de Dados | Simular operações CRUD e visualizar os efeitos de uma transação |
| Arquitetura | Acompanhar a troca de dados entre componentes com responsabilidades diferentes |
| DevOps | Simular as etapas de build, teste e entrega de uma aplicação |
| Metodologias Ágeis | Acompanhar um fluxo Kanban, com limites de trabalho em andamento e bloqueios |

No Backend, os fundamentos atuais incluem segurança com autenticação e autorização, API e HTTP, inicialização, injeção de dependência, CRUD, DTO, validação, persistência, relacionamentos e transações. Os próximos aprofundamentos serão definidos conforme a evolução da trilha. Em Inteligência Artificial, as próximas demonstrações aprofundarão agentes, ferramentas, skills e harness. Consulte o [contexto técnico do NARA Lab](context.md) para o contrato da API, a lógica de reprodução e o inventário dos sprites.

As próximas simulações, inclusive em outros módulos, seguirão o padrão de animações com movimento reduzido, legendas iniciante/técnica, histórico explicativo, Contexto/Objetivo, Teoria com diagramas e referências, inspetor pertinente ao tema e quiz de 6 a 12 questões com liberação após a visualização, meta de 75% e revisão orientada pelos erros. Esses recursos de contexto, teoria e quiz estão implementados atualmente no Backend; os cenários de IA existentes ainda não foram migrados.
