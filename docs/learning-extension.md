# Como preparar outra trilha

O mecanismo de aprendizagem é independente de Backend. Cada módulo publicado precisa definir **etapas ordenadas, critérios e avaliação**. Não cadastrar uma matrícula avaliativa para um módulo que só possui card visual ou uma prévia.

## Arquivos e responsabilidades

| Local | Papel |
| --- | --- |
| `frontend/app/learning-catalog.mjs` | Metadados públicos da trilha/rotas; não contém gabarito |
| `frontend/app/*content.mjs`, `backend-quiz-data.mjs` e `logic-quiz-data.mjs` | Fontes editoriais atuais das questões |
| `scripts/export-learning-catalog.mjs` | Exportação editorial revisada para recurso do backend |
| `backend/src/main/resources/learning/catalog.json` | Definição publicada e gabarito usados pelo servidor |
| `LearningCatalog` | Validação e persistência imutável dos snapshots |
| `LearningService` | Matrícula, bloqueios, recibos, nota, conclusão e resumo |
| `LearningExecutionConfiguration` | Integra endpoints reais com a política e registro de execução |
| `LearningProvider`, `simulationFetch`, player e heading | Envio de recibos e interface de avaliação |

O exportador não roda automaticamente no build. Sua saída é fonte versionada: revisar perguntas, ordens e metadados antes de publicar. Para uma nova versão editorial:

```bash
# versão do Backend, de Lógica, de GitHub e de FastAPI
node scripts/export-learning-catalog.mjs 1 4 2 2
```

Esse script hoje exporta Backend, Lógica, GitHub e FastAPI e declara os demais módulos como prévia/planejados. Para publicar outro módulo, ampliar a exportação com sua definição, suas questões e seus metadados públicos. Não chamar o comando acima apenas para reconstruir a aplicação.

## Passos para um módulo novo

1. Definir ID estável, título, versão e status `tracked`. Enquanto incompleto, usar `planned` ou `preview`.
2. Criar as aulas com IDs estáveis, posição contínua, `required`, rota de página, endpoint POST de execução e, se necessário, endpoint de estado inicial. Mapear a página no catálogo público usado pelo guard.
3. Usar as mesmas regras acordadas de Contexto/Objetivo, Teoria, legendas, reprodução e quiz. O avaliador implementado é `assessment: quiz`, de 6 a 12 questões e aprovação de 75%. Outro formato exige um avaliador explícito e testes; não marcar como concluído por ausência de quiz.
4. Revisar opções, gabarito, explicações, assunto e recomendação de estudo. As questões públicas precisam de IDs estáveis e não podem ser corrigidas com nota recebida do navegador.
5. Publicar a definição e incrementar versão quando alterar uma já persistida. O backend recusa iniciar se o conteúdo de uma versão existente tiver sido sobrescrito.
6. Criar/registrar o simulador real e seu contrato de `steps`. O backend identifica a aula pelo endpoint configurado. A resposta com sequência recebe os metadados de execução; `simulationFetch` e o player compartilhado enviam recibos sem copiar lógica por módulo.
7. Adicionar endpoint à lista exata do BFF, regra de permissão no Spring, rota ao retorno seguro e guard dinâmico no servidor. A autorização nunca deve depender só de desabilitar cards.
8. Integrar a interface de quiz com `LearningProvider`. Se substituir o player, emitir o fim da etapa somente depois de reproduzi-la; navegação no histórico não equivale a visualização.
9. Testar matrícula/troca concorrente, pré-requisitos, persistência, erros didáticos válidos, recibos, notas/UUID repetido, duas contas, duas sessões e ADMIN sem estatísticas.
10. Atualizar documentação de contratos/cenário e manter o README como entrada curta, apontando para detalhes em `docs/`.

## Compatibilidade entre versões

Nunca editar silenciosamente um snapshot publicado nem apagar IDs usados em matrículas antigas. Concluintes mantêm sua versão; aulas novas da atual aparecem como adicionais para eles. Alunos que já começaram continuam com o conjunto obrigatório da matrícula. Novos alunos usam a versão publicada atual.

Preservar rotas, contrato do simulador e material compatível para versões em uso. Versionar o currículo garante critérios/notas e não armazena uma cópia completa de cada componente React ou imagem. Uma mudança incompatível de cena precisa de renderer/rota compatível, não apenas incrementar o número no JSON.

## Próximas aulas de Lógica

Cada aula nova entra em `logicTrail`, ganha seu quiz em `logic-quiz-data.mjs` e exige aumentar a versão de Lógica se a atual já tiver sido publicada. A base é `logic-lesson.jsx`: abas, reprodução, quiz e a vez do aluno. Cada aula informa sala, Teoria, memória e textos, como em `logic-print-lesson.jsx`, `logic-variables-lesson.jsx`, `logic-operators-lesson.jsx` e `logic-conditionals-lesson.jsx`. O aluno pode responder na tela do programa ou completar uma linha do código (`inCode`). A sala usa `logic-room.jsx`; a arte vem de `scripts/generate-logic-scenes.py`; não editar `logic-scenes.mjs` à mão.

### Personagem que anda

Da aula 4 em diante, toda sala tem algum movimento ligado ao que o código fez. O servidor informa em cada etapa o lugar da pessoa (`place`); a página só anima do lugar anterior para o atual. Por isso, voltar uma etapa sempre mostra o lugar certo.

1. No gerador da cena, substituir a camada `visitante` pelos pontos do piso (`places`) e, se algo ficar à frente da pessoa, por uma camada `frente`.
2. Na sala, passar `actor={<LogicWalker … />}` para `logic-room.jsx`. `logic-walk.mjs` calcula posição e passada; `logic-walker.jsx` desenha. Pausa, velocidade e movimento reduzido já são tratados.
3. Cada pessoa que anda precisa das medidas das pernas em `legs`, no `logic-walker.jsx`. Hoje têm Pedro Mary, Ana Elisa, Carlos Vinícius e Gilberto. O que fica ao lado das pernas, como o cachorro e o gato, acompanha o dono sem passada.
4. Dar à etapa, em `durations`, tempo maior que o da caminhada; um teste confere. `pace`, na cena, acelera a passada quando o trajeto é longo.
5. Com várias pessoas, o servidor envia a lista `people` e `crowdPaths` descobre quem entra, anda ou sai. `exit` aparece só na etapa em que a pessoa sai; na seguinte, ela já não está na lista.

### Mais de uma pergunta na mesma aula

Na aula 5, a lição usa `inputs` em vez de `input`. Cada resposta parcial vai para o endereço em `path`, que devolve a continuação da abertura e **não** está no catálogo: por isso, não cria execução. Só a última resposta, com todas as anteriores, vai para o endereço avaliado, e a sequência devolvida começa pelas mesmas etapas já vistas. É assim que o quiz depende das duas partes. `Field` troca o campo de texto por um próprio, e `fill` mostra na linha do código o que o aluno está montando.

Na aula 6, `LogicGuessField` reúne as escolhas e um palpite. `body` define o que vai ao servidor (o palpite fica de fora), `compare(step, answers)` devolve o palpite e o resultado na etapa certa, e `askAgain` dá nome ao botão que refaz só a última pergunta. No quiz, código entre crases com mais de uma linha aparece em bloco. Quando a cena tem objetos que mudam atrás das pessoas, `LogicWalker` recebe `paintBack`; quem carrega algo recebe `carry`.

Na aula 7, um palpite sem `options` vira campo de número, e `blank` diz qual trecho da linha será completado quando não for só `____`. O estado pode trazer `local`, com as variáveis da função em execução: a memória as mostra em um quadro que some quando ela termina. Caixas e placas das salas são desenhadas por `logic-boxes.mjs`.

Na aula 8, `memoryFirst` coloca “O que o programa guardou” logo abaixo da sala, também nos exemplos de erro, porque os atributos são o assunto da aula. `LogicWalker` desenha os robôs (`robo-*`) no lugar das pessoas, e `above` põe a bateria, a classe e a etiqueta `self` acima de cada um.

Nas aulas de GitHub, `Console: GitTerminal` troca o código e a tela do programa por um terminal único; `state.console` traz os comandos e as respostas, e `words` muda os textos dos botões. O mesmo `GitTerminal` mostra os exemplos da Teoria. Antes de escrever uma resposta do Git no servidor, executar o comando em um repositório descartável, com `LC_ALL=C`, e copiar o formato. `GitOutput` monta as respostas comuns, como `git status`; `git-theory-parts.jsx` traz os blocos de comando da Teoria e `git-file-sheet.mjs`, a folha com o nome e a situação do arquivo. Uma pergunta que é só um palpite usa `next`, com o nome da sequência que já veio na abertura e que a página continua sem chamar o servidor. Quando a etapa mostra o terminal de outra pessoa, `state.owner` muda o título (“Seu terminal” ou “Terminal do colega”).

Nos testes de celular, usar `settle(page, botão)` antes de clicar em um botão fora da tela: a página rola suavemente, e um clique no meio da rolagem faz a sala parar em outro ponto.

Uma parada do mapa pode terminar com uma prática: `practice`, em `journey-model.mjs`, acrescenta o cartão depois das aulas, e a situação dela vem do servidor, no campo `practice` do módulo. Página com liberação própria entra em `gates`, em `page-access.mjs`. Serviço externo é sempre simulado nos testes: `startServices` aceita variáveis extras para o backend.

Nas aulas de FastAPI, `Screen: GitTerminal` troca só a “Tela do programa” pelo terminal: o código continua visível, e a memória, que é o navegador (`ApiBrowser`), fica logo abaixo dele. Uma pergunta com `inMemory` aparece dentro do navegador. Quando o estado traz `request` com corpo, o `ApiBrowser` mostra a ficha enviada, marca o trecho de `problem` e põe a resposta abaixo, como na página `/docs`. `behind` desenha pessoas atrás de uma camada da sala, como a atendente atrás do balcão. Antes de escrever uma resposta da API no servidor, executar o código no FastAPI real e copiar o texto. `setup-steps.jsx` traz os passos de instalação das Teorias.

Uma trilha que depende de outra declara `requires` em `scripts/export-learning-catalog.mjs`; os números do comando são as versões de Backend, Lógica, GitHub e FastAPI, nessa ordem.

Os desenhos existem só de frente: planejar trajetos na diagonal, em direção a quem vê.

O mapa (`modulos/nivelamento`) lista as aulas previstas de Lógica, GitHub e FastAPI em `journey-model.mjs`: ao entrar em `logicTrail`, `gitTrail` ou `apiTrail`, a aula deixa de aparecer como “Em breve”. A ordem e o título precisam coincidir, e um teste confere. As miniaturas usam a cena de cada aula: ao mudar uma cena, rodar também `scripts/generate-journey-map.py`. Ao publicar Dados, incluir o id em `OPEN` no mesmo script e as salas (`rooms`) em `stops`.

Os personagens vêm de `room-motion.mjs`; o exportador do catálogo envia os ids ao servidor. Retirar um deles faz a escolha ser pedida de novo a quem o usava.

Quando a aula espera uma resposta do aluno, como no `input`, a execução avaliada só nasce no envio da resposta. As etapas vistas antes disso são enviadas nesse momento, e `LearningProvider` respeita o intervalo mínimo entre recibos exigido pelo servidor.

## IA e outros módulos

IA possui dois cenários navegáveis, mas ainda não tem avaliação publicada. Não recebe percentuais nem matrícula da trilha neste estágio. Sua navegação de prévia não é uma segunda trilha ativa. Frontend, Banco, Arquitetura, DevOps e Métodos Ágeis têm metadados planejados sem operações de matrícula habilitadas.

Não incluir projeto final nestas trilhas por suposição: cada um precisa de escopo aprovado. O de Backend usa um mecanismo próprio (`CaseService` e `learning/cases/<módulo>.json`). Para outro módulo, o conteúdo pode seguir o mesmo formato, mas a condição de entrada, as rotas da página e a arte do mapa ainda são específicas de Backend.
