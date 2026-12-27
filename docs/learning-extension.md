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
# versão do Backend, versão de Lógica
node scripts/export-learning-catalog.mjs 1 3
```

Esse script hoje exporta Backend e Lógica e declara os demais módulos como prévia/planejados. Para publicar outro módulo, ampliar a exportação com sua definição, suas questões e seus metadados públicos. Não chamar o comando acima apenas para reconstruir a aplicação.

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

Cada aula nova entra em `logicTrail`, ganha seu quiz em `logic-quiz-data.mjs` e exige aumentar a versão de Lógica se a atual já tiver sido publicada. A base é `logic-lesson.jsx`: abas, reprodução, quiz e a vez do aluno. Cada aula informa sala, Teoria, memória e textos, como em `logic-print-lesson.jsx`, `logic-variables-lesson.jsx` e `logic-operators-lesson.jsx`. O aluno pode responder na tela do programa ou completar uma linha do código (`inCode`). A sala usa `logic-room.jsx`; a arte vem de `scripts/generate-logic-scenes.py`; não editar `logic-scenes.mjs` à mão.

O mapa (`modulos/nivelamento`) já lista as oito aulas em `journey-model.mjs`: ao entrar em `logicTrail`, a aula deixa de aparecer como “Em breve”. A ordem e o título precisam coincidir, e um teste confere. Depois de criar a cena da aula, trocar o desenho provisório pela cena em `ROOMS`, no `scripts/generate-journey-map.py`, e gerar de novo. Ao publicar GitHub, FastAPI ou Dados, incluir o id em `OPEN` no mesmo script e ampliar `journeyState`, que hoje só leva o personagem até a segunda parada.

Os personagens vêm de `room-motion.mjs`; o exportador do catálogo envia os ids ao servidor. Retirar um deles faz a escolha ser pedida de novo a quem o usava.

Quando a aula espera uma resposta do aluno, como no `input`, a execução avaliada só nasce no envio da resposta. As etapas vistas antes disso são enviadas nesse momento, e `LearningProvider` respeita o intervalo mínimo entre recibos exigido pelo servidor.

## IA e outros módulos

IA possui dois cenários navegáveis, mas ainda não tem avaliação publicada. Não recebe percentuais nem matrícula da trilha neste estágio. Sua navegação de prévia não é uma segunda trilha ativa. Frontend, Banco, Arquitetura, DevOps e Métodos Ágeis têm metadados planejados sem operações de matrícula habilitadas.

Não incluir projeto final nestas trilhas por suposição: cada um precisa de escopo aprovado. O de Backend usa um mecanismo próprio (`CaseService` e `learning/cases/<módulo>.json`). Para outro módulo, o conteúdo pode seguir o mesmo formato, mas a condição de entrada, as rotas da página e a arte do mapa ainda são específicas de Backend.
