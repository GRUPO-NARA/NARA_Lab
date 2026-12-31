# Meu aprendizado e progresso

A primeira trilha avaliativa publicada é **Backend v1**, com dez simulações obrigatórias. O [projeto final](case-backend/design.md) é liberado depois dela e tem regras próprias. **Lógica de Programação v4** tem oito aulas em sequência: `print` e `input`, variáveis e tipos, operadores aritméticos, condicionais, repetição, estruturas de dados, funções e orientação a objetos. Quem conclui as oito aparece com o módulo concluído em Meu aprendizado e, no mapa, segue para a parada GitHub. **GitHub v2** tem, por enquanto, cinco aulas em sequência: primeiro commit, histórico e desfazer, enviar e baixar, branches e conflitos, e pull request. A v1 tinha as duas primeiras. Depois delas vem a [prática](#prática-de-github), que não faz parte do catálogo nem muda a conclusão da trilha; no mapa, a parada GitHub só termina com ela. **FastAPI v2** tem, por enquanto, as aulas 1 (primeira API), 2 (parâmetros) e 3 (receber dados); a v1 tinha só a primeira. Usa `requires: "github"`: abre com as cinco aulas de GitHub, sem exigir a prática. No catálogo, `requires: "logic"` faz a trilha abrir só para quem concluiu todas as aulas obrigatórias da versão atual de Lógica, em qualquer versão; antes disso, a API responde `403 LESSON_LOCKED`. Quem já se matriculou continua com acesso, mesmo que Lógica ganhe aulas depois. Da aula 4 em diante, elas entraram como adicionais, também em ordem, e a conclusão de uma adicional vale nas versões seguintes. Quem começou em uma versão menor continua nela. A IA permanece como prévia autenticada, sem matrícula avaliativa ou percentual; outros módulos estão planejados. O mecanismo é compartilhado, mas não considera um módulo futuro concluído antes de ele ter critérios de avaliação publicados.

## Jornada e estados

```mermaid
stateDiagram-v2
    [*] --> NaoIniciada
    NaoIniciada --> EmAndamento: Executar um exemplo válido
    EmAndamento --> AguardandoQuiz: Visualizar todas as etapas
    AguardandoQuiz --> AguardandoQuiz: Nota inferior a 75%
    AguardandoQuiz --> Concluida: Aprovar no quiz
    Concluida --> Concluida: Revisar ou tentar novamente
```

- Abrir catálogo, página ou consulta de progresso não inicia uma aula.
- Escolher “Começar trilha” pode selecionar a matrícula ativa, ainda sem `started_at`. O início efetivo para indicadores só ocorre quando a API calcula uma sequência válida de simulação.
- Falha de configuração da API real (HTTP 400) não inicia progresso. Uma execução que demonstra erro de negócio, como 503 didático, é uma sequência válida e pode liberar avaliação.
- Etapa seguinte exige aprovação de todas as anteriores obrigatórias. Estado “concluída” e melhor nota nunca regridem por repetir ou errar uma nova tentativa.
- O módulo conclui quando todas as suas aulas obrigatórias foram visualizadas e aprovadas. O projeto final é uma conquista à parte e não entra na contagem.

A página `/meu-aprendizado` mostra trilha ativa, etapas, bloqueios, melhor nota, percentual e “Continuar de onde parei”. O botão abre a primeira etapa ainda não concluída disponível da trilha ativa; não restaura frame/posição da animação. As conclusões/notas são por conta, independentes do dispositivo.

## Uma trilha ativa

O estado da matrícula é `ACTIVE`, `PAUSED` ou `COMPLETED`. Há um índice parcial único por estudante para `ACTIVE`, além do bloqueio transacional da linha do usuário. Confirmação da troca inclui o ID da matrícula que estava ativa na tela. Se outra aba trocou antes, a confirmação antiga é recusada e precisa ser revista.

Revisões de etapas concluídas e módulos concluídos não substituem a trilha ativa. Uma etapa ainda incompleta de módulo pausado exige retomá-lo. Ao concluir um módulo, sua matrícula deixa de estar ativa e libera a escolha seguinte.

Neste momento só Backend tem trilha avaliativa. Não mostramos uma troca fictícia para módulos sem currículo. A IA é identificada explicitamente como **prévia**, não como segunda trilha em andamento. O mecanismo de confirmação/troca entre duas trilhas publicadas já está implementado e testado com um segundo currículo isolado no banco de testes.

## Execução e registro de visualização

O interceptor consulta pré-requisitos antes de executar uma simulação. Uma `ResponseBodyAdvice` registra somente respostas calculadas com `steps`, após verificar novamente o estado da trilha sob transação. Acrescenta ao JSON existente:

```json
{"learning":{"mode":"tracked","lessonId":"backend-api","runId":"UUID da execução"}}
```

As etapas, o status didático e os snapshots anteriores continuam no mesmo contrato. O run guarda no servidor o dono, a versão, a aula e a sequência de IDs emitida pelo simulador. Dura 24 horas para receber novos recibos. No modo ADMIN retorna `mode: preview`, sem run/matrícula/nota de aluno.

O relógio compartilhado envia um evento somente ao terminar uma etapa reproduzida. Saltar pelo histórico não envia recibo. O provider organiza os recibos visualizados em ordem e os salva pelo BFF; falhas preservam a fila para “Tentar salvar novamente”. Duplicatas são aceitas sem duplicar progresso, saltos/IDs incorretos são recusados. Uma espera mínima de 100 ms entre recibos novos, exceto a etapa final, evita confirmação instantânea em lote. Ela não substitui o tempo de leitura configurado na animação.

**Limite:** o navegador é controlado pelo próprio usuário. Esse protocolo valida identidade, run emitido, sequência, validade e os eventos do player; não prova atenção humana nem é mecanismo de fiscalização de prova. A plataforma é formativa. A avaliação no servidor evita nota arbitrária/ID de outro aluno, mas não impede consultar material, código aberto ou respostas após uma correção.

O quiz só fica disponível após o servidor persistir `viewed_at`; a liberação permanece ao recarregar ou trocar de dispositivo. Nova execução não desfaz uma visualização anterior. Runs expirados são limpos; progresso e tentativas permanecem.

## Correção e repetição segura

GET da aula retorna questões/opções sem gabarito ou explicação de correção. O envio contém somente `requestId` e alternativas escolhidas. O servidor confere quantidade, índices, pré-requisitos e visualização e usa o gabarito do snapshot publicado. A partir de 75%, grava a conclusão e libera a etapa seguinte. A resposta traz nota, aprovação, correções e recomendações agrupadas por assunto.

O UUID de tentativa é gerado no cliente e repetido quando a resposta de rede se perde. A chave é `(user_id, request_id)`: repetir o mesmo corpo devolve o resultado salvo; mudar aula/respostas com a mesma chave é conflito. Notas menores em novas tentativas não apagam aprovações e não reduzem `best_correct`.

Administradores podem visualizar/corrigir quizzes para explorar conteúdo; não geram matrícula, run, progresso ou tentativa de aluno. Alterar papéis no navegador não seleciona esse modo: o controller lê authorities reais do Spring.

## Contrato público via BFF

Todos exigem conta confirmada LEARNER/ADMIN. POST exige CSRF, origem e JSON. JWT permanece no servidor. Não existe parâmetro de estudante escolhido pelo cliente.

| Método e rota | Corpo / resposta |
| --- | --- |
| GET `/api/learning` | Módulos, estado, versões, etapas, progresso próprio e continuação |
| GET `/api/learning/character` | `character` salvo ou nulo e `suggestion`, sorteada entre os menos usados; não grava |
| POST `/api/learning/character` | `{characterId}`, um dos dez do catálogo; guarda ou troca sem alterar progresso. ADMIN não grava |
| POST `/api/learning/modules/{id}/activate` | `{confirmSwitch, expectedActiveEnrollmentId}`; resumo atualizado |
| GET `/api/learning/lessons/{id}` | Aula, liberação do quiz, conclusão/melhor nota e questões públicas |
| POST `/api/learning/runs/{run}/steps` | `{index, stepId}`; estado atualizado da aula |
| POST `/api/learning/lessons/{id}/attempts` | `{requestId, answers:[0,1,...]}`; correção calculada pelo servidor |

Principais negativas reais: 401 sem sessão; 403 papel/pré-requisito/quiz bloqueado; 404 run não encontrado ou de outra conta; 409 trilha ativa, confirmação desatualizada, matrícula pausada, recibo fora de ordem/precoce, execução vencida ou UUID de tentativa usado com outro corpo; 400 respostas/etapas inválidas. Não confundir com `simulatedResponse.status`.

O Swagger descreve o grupo **Aprendizado e progresso**. O proxy BFF aceita apenas formatos fixos de rotas/métodos e corpos de até 16 KiB para esse contrato. As APIs privadas usam `Cache-Control: no-store`.

## Banco e versões

A migração V2 acrescenta:

| Tabela | Responsabilidade |
| --- | --- |
| `learning_courses` | Snapshot JSON imutável por módulo/versão |
| `learning_enrollments` | Matrícula fixada em uma versão, ativa/pausada/concluída e datas |
| `learning_progress` | Visualização, melhor resultado e conclusão por etapa |
| `learning_runs` | Execução, sequência de etapas, recibos e validade |
| `learning_attempts` | Respostas/correção e chave de repetição segura |

O BFF não ganha acesso direto a essas tabelas; tudo passa pelo Spring. V2 não apaga contas ou sessões existentes. Os quizzes que antes só existiam na memória do navegador não têm histórico para migrar: o acompanhamento persistente começa com as novas execuções. `user_id` vem do JWT, com transações serializando as escritas de uma conta. Migração aplicada na inicialização do backend.

Publicar nova versão não muda a matrícula já existente. Concluintes mantêm sua versão e percentual; aulas novas aparecem como conteúdo adicional, sem retirar conquista. Alunos novos recebem a versão publicada atual. O histórico antigo de quiz permanece vinculado ao snapshot da época. Versionar a trilha não congela automaticamente imagens/código de renderização das cenas: manter compatibilidade de rotas/IDs e conteúdo ao evoluir.

## Projeto final de Backend

Tabelas da V5: `case_definitions` (conteúdo por versão), `case_progress` (início e conclusão), `case_stages` (rodada, chances, pausa e conclusão) e `case_answers` (respostas, com `requestId` para repetição segura). Nada é gravado em `learning_progress`.

| Rota | Função |
| --- | --- |
| `GET /api/learning/cases/backend` | Situação, desafio atual sem gabarito, chances, pausa e código montado |
| `POST /api/learning/cases/backend/start` | Inicia o projeto |
| `POST /api/learning/cases/backend/answers` | Corrige uma resposta e devolve consequência, dica ou explicação |

Erros de regra usam `403` (aulas pendentes) e `409` (pausa, desafio fora de ordem, rodada alterada ou alternativa já testada). A alternativa é enviada pela posição exibida, que muda a cada rodada.

## Prática de GitHub

O aluno cria um repositório público de verdade e entrega o link em `/modulos/github/pratica`. Só o sistema confere; o administrador vê a página em prévia e não faz entregas. Abre quando todas as aulas de GitHub publicadas estão concluídas; antes disso, `403 PRACTICE_LOCKED`.

| Rota | O que faz |
|---|---|
| `GET /api/learning/practices/github` | Código da conta, último link, itens conferidos e segundos de espera |
| `POST /api/learning/practices/github/check` | Recebe `repository` e confere no GitHub |

Itens: repositório público, não vazio e que não seja fork; pelo menos 3 commits; `README.md` com o código da conta (`NARA-7K2P9`); `.gitignore`; um arquivo `.py`; um pull request unido; uma issue fechada. O programa do aluno não é executado. O que falta traz a correção e a aula para rever.

- **Espera:** tentativas ilimitadas, com um minuto entre elas (`409 PRACTICE_WAIT`). Prática concluída não é conferida de novo.
- **Um repositório por conta:** a unicidade usa o id numérico do repositório, então renomear não permite reaproveitar.
- **Limite do GitHub:** sem token, são 60 consultas por hora para o servidor inteiro, e uma conferência usa até 5, ou seja, cerca de 12 por hora. Ao atingir o limite, a API responde `503 GITHUB_LIMIT` com o horário de liberação e guarda o link. `GITHUB_TOKEN` (opcional, sem nenhuma permissão marcada) sobe o limite para 5.000; se for recusado, o servidor registra um aviso e segue sem ele.
- **Segurança:** só endereços `github.com/usuario/repositorio` são aceitos; o servidor consulta apenas o host configurado, não segue redirecionamentos e tem prazo total menor que o do BFF.
- **Banco:** `V7__github_practice.sql` cria `github_practice`, uma linha por conta.

## Verificação e limites de entrega

Testes PostgreSQL verificam bloqueio, dono do run, recibos, correção/idempotência, melhor nota, conclusão das dez aulas, troca e modo ADMIN. Chromium cobre execução pelo player, quiz, persistência, retorno e outro contexto de navegador. Testes de animação/contratos continuam disponíveis.

Ainda fora: gestão de turmas, instituições, certificados e publicação efetiva na VPS. Não há novo sistema de assinaturas ou cobrança nesta etapa.

O build de produção utiliza Webpack, assim como o desenvolvimento, para evitar a espera excessiva de I/O observada com Turbopack neste ambiente. O teste PostgreSQL usa `initdb --no-sync` apenas no diretório temporário que será removido; ele verifica transações/regras e não ensaia recuperação após queda da máquina. As configurações do banco de produção não são alteradas.

Resultado da entrega em 19/12/2026: 50 testes gerais Java + 21 testes únicos PostgreSQL, 27 testes Node, build de produção Webpack e fluxo Chromium passaram. Versão antiga concluída, conteúdo adicional, troca concorrente e contrato Swagger foram verificados. Em 23/12/2026, os testes Java e PostgreSQL passaram novamente, assim como 30 testes Node e o build; a jornada Chromium foi repetida com sucesso após o segundo fator administrativo. A migração V2 é aplicada na inicialização do backend, e os logs da instalação local do grupo já indicam o schema na versão 2.
