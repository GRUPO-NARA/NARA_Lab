# Case final de Backend: Central de Seleção do NARA

**Situação:** aprovado e implementado em 26/12/2026. Os ajustes estão na seção 9.

**Atenção:** contém o gabarito dos desafios. Não divulgar aos estudantes.

## 1. O que é

Depois das dez aulas de Backend, o estudante usa o que aprendeu para resolver um caso real: criar a API que organiza a seleção do Nivelamento NARA. Ele **lê código, escolhe a solução e vê o resultado acontecer** em uma cena em pixel art. Não escreve código, não instala nada e não usa GitHub.

**Por que assim:** passar da teoria e das simulações direto para um projeto inteiro seria um salto grande. O case é o degrau do meio: exige raciocinar sobre código de verdade, com ajuda.

> **História apresentada ao estudante**
>
> O NARA abriu 20 vagas para o nivelamento. As inscrições chegam por mensagem, há nomes repetidos e ninguém sabe quantas vagas restam. Você foi chamado para construir a API que vai organizar tudo. Hoje, a Central de Seleção é só um terreno. Cada parte da API que você resolver ergue uma ala do prédio.

![Mapa completo da Central de Seleção](mapa-completo.png)

## 2. Regras

| Regra | Como funciona | Origem |
| --- | --- | --- |
| Quem entra | Só quem concluiu as dez aulas de Backend | Aprovada |
| Aprovação | Acertar **todos** os desafios dos seis estágios | Aprovada |
| Limite de erros | 3 chances; ao esgotar, pausa de 15 minutos | Aprovada |
| Onde o limite conta | Por **estágio**, não por pergunta | Aprovada |
| Volta da pausa | Refaz só o estágio atual, com 3 chances novas e alternativas em outra ordem | Aprovada |
| Estágios anteriores | Continuam concluídos e podem ser revistos | Aprovada |
| Progresso do módulo | O case é uma conquista à parte; os 100% de quem já concluiu não mudam | Aprovada |

**Por que contar por estágio:** com três alternativas e três tentativas por pergunta, qualquer pessoa passaria por eliminação. Contando por estágio, há espaço para errar e aprender, mas chutar tudo raramente funciona.

Detalhes que evitam injustiça:

- Cada resposta errada gasta uma chance, inclusive em "ordenar" e "ligar", que são corrigidos como uma resposta só.
- Se a internet cair no envio, repetir a mesma resposta não gasta outra chance.
- A alternativa errada fica marcada como "já testada" até o fim daquela rodada.
- Ao concluir um estágio, o seguinte começa com 3 chances.
- Recarregar a página ou trocar de aparelho não muda chances nem tempo de pausa.

## 3. O caminho do estudante

1. No mapa de Backend, surge abaixo das dez fases o cartão **Projeto final · Central de Seleção**. Antes da conclusão, ele aparece bloqueado, com "Conclua as 10 aulas para liberar".
2. A primeira tela conta a história, mostra o terreno vazio e explica as regras em quatro linhas.
3. O estudante entra no estágio atual e resolve um desafio por vez.
4. Acertou: a cena mostra o resultado, uma explicação diz **por que** funciona e o trecho entra no painel **Sua API**.
5. Errou: a cena mostra **o que aquele código causaria**, vem uma dica e ele tenta de novo.
6. Estágio concluído: a ala é erguida no mapa.
7. Depois do sexto estágio: comemoração e leitura da API completa que ele montou.

![A Central cresce a cada estágio](mapa-evolucao.png)

### Tela de um desafio

```text
┌──────────────────────────────────────────────────────────────┐
│ ← Mapa    Estágio 4 · A última vaga     Desafio 1 de 4   ●●○ │
├──────────────────────────────┬───────────────────────────────┤
│                              │ Resta 1 vaga e há 2 inscritos.│
│   cena em pixel art          │ Qual código aprova sem passar │
│   avaliador, candidatos,     │ do limite?                    │
│   placa "VAGAS 01"           │                               │
│                              │ ( ) código A                  │
│                              │ ( ) código B                  │
│                              │ ( ) código C                  │
│                              │                               │
│                              │ [ ▶ Executar solução ]        │
├──────────────────────────────┴───────────────────────────────┤
│ ▸ Sua API (3 partes prontas)          ▸ Rever a aula         │
└──────────────────────────────────────────────────────────────┘
```

O texto fica curto. "Sua API" e "Rever a aula" abrem só quando o estudante quiser. A aula abre em outra aba, para ele não perder o lugar.

### Mensagens

| Momento | Texto |
| --- | --- |
| Acertou | "Funcionou!" + o que aconteceu e por quê |
| Errou | "Veja o que aconteceu" + consequência + dica + "Restam 2 chances neste estágio" |
| Última chance | "Esta é sua última chance neste estágio. Se quiser, reveja a aula antes de executar." |
| Pausa | "A ala entrou em manutenção. Volte às 15h42 para tentar de novo." + aulas indicadas pelos erros |
| Fim da pausa | "Manutenção concluída. Este estágio recomeça com 3 chances." |
| Conclusão | "A Central de Seleção está funcionando! Você resolveu os seis estágios." |

### Tipos de desafio

- **Escolher:** ler três trechos e executar um.
- **Ordenar:** colocar passos na sequência correta, com arrastar ou com os botões ↑ e ↓.
- **Achar a linha:** clicar na linha que causa o problema mostrado na cena.
- **Ligar:** associar cada situação a uma resposta da API.

## 4. Os 21 desafios

Os trechos omitem `import` e partes que não interessam à pergunta; a tela avisa isso. ✅ marca a solução. As alternativas são embaralhadas na exibição.

Modelo usado: `Turma` (nome, vagas e vagas ocupadas) e `Inscricao` (nome, e-mail, situação, observação interna, conta do candidato e turma).

### Estágio 1 · Abrir as portas

*O terreno está vazio. Antes das regras, a API precisa existir e responder.* Aulas: API e comunicação HTTP; Inicialização.

**1.1 · Escolher — Qual é o primeiro passo para colocar a API no ar?**

```java
// A ✅
@SpringBootApplication
public class SelecaoApplication {
    public static void main(String[] args) {
        SpringApplication.run(SelecaoApplication.class, args);
    }
}

// B
public class SelecaoApplication {
    public static void main(String[] args) {
        System.out.println("API no ar!");
    }
}

// C
@SpringBootApplication
public class SelecaoApplication {
    public static void main(String[] args) {
    }
}
```

- **A:** o servidor acende e a porta abre. `SpringApplication.run` inicia o Spring, que prepara a aplicação e fica aguardando requisições.
- **B:** aparece "API no ar!" em um balão, mas a porta continua fechada. O programa só escreveu uma frase e terminou.
- **C:** a placa é instalada e nada acende. A anotação configura, mas ninguém mandou o Spring iniciar.
- **Dica:** escrever que a API está no ar é diferente de iniciá-la. Qual código entrega o controle ao Spring?

**1.2 · Escolher — Como responder a `GET /turmas`?**

```java
// A ✅
@RestController
class TurmaController {
    @GetMapping("/turmas")
    List<String> listar() { return List.of("Nivelamento 2027.1"); }
}

// B
class TurmaController {
    @GetMapping("/turmas")
    List<String> listar() { return List.of("Nivelamento 2027.1"); }
}

// C
@RestController
class TurmaController {
    @PostMapping("/turmas")
    List<String> listar() { return List.of("Nivelamento 2027.1"); }
}
```

- **A:** o visitante pergunta no balcão e recebe `200` com a turma.
- **B:** não há atendente: `404`. Sem `@RestController`, o Spring não sabe que a classe atende requisições.
- **C:** o atendente recusa: `405`, método não permitido. A rota existe, mas só aceita `POST`; o visitante queria consultar.
- **Dica:** confira duas coisas: quem apresenta a classe ao Spring e qual método HTTP serve para consultar.

**1.3 · Ordenar — O que acontece ao iniciar a API e receber a primeira visita?**

1. `SpringApplication.run` inicia a aplicação.
2. O Spring cria o `TurmaService`.
3. O Spring entrega o `TurmaService` ao construtor do `TurmaController`.
4. O servidor fica pronto para receber requisições.
5. Um visitante faz `GET /turmas` e recebe a resposta.

- **Consequência do erro:** a cena para no primeiro passo fora de lugar. Exemplo: o visitante bate em uma porta fechada, ou o balcão abre sem o atendente.
- **Dica:** ninguém pode receber algo que ainda não foi criado, e o visitante só é atendido com a casa pronta.

### Estágio 2 · Organizar as turmas

*A API responde, mas as turmas estão escritas à mão. Elas precisam ser guardadas e administradas.* Aulas: Cadastro; CRUD; Persistência com JPA.

**2.1 · Escolher — Qual classe pode virar uma tabela no banco?**

```java
// A ✅
@Entity
class Turma {
    @Id @GeneratedValue
    Long id;
    String nome;
    int vagas;
}

// B
class Turma {
    @Id @GeneratedValue
    Long id;
    String nome;
    int vagas;
}

// C
@Entity
class Turma {
    Long id;
    String nome;
    int vagas;
}
```

- **A:** o arquivo recebe a gaveta "Turma", e cada ficha ganha um número.
- **B:** a aplicação não inicia: `Not a managed type: class Turma`. Falta dizer ao JPA que a classe é uma entidade.
- **C:** a aplicação não inicia: `Entity 'Turma' has no identifier`. Sem identificador, não há como distinguir uma ficha da outra.
- **Dica:** o JPA precisa de duas informações: que a classe é uma entidade e qual campo identifica cada registro.

**2.2 · Escolher — Onde conferir se a turma tem ao menos uma vaga?**

```java
// A ✅
public Turma criar(DadosTurma dados) {
    if (dados.vagas() < 1) throw new VagasInvalidasException();
    return turmas.save(new Turma(dados.nome(), dados.vagas()));
}

// B
public Turma criar(DadosTurma dados) {
    Turma turma = turmas.save(new Turma(dados.nome(), dados.vagas()));
    if (dados.vagas() < 1) throw new VagasInvalidasException();
    return turma;
}

// C
public Turma criar(DadosTurma dados) {
    if (dados.vagas() < 1) throw new VagasInvalidasException();
    return new Turma(dados.nome(), dados.vagas());
}
```

- **A:** o pedido com -5 vagas é devolvido, e o mural continua limpo.
- **B:** o erro aparece, mas a ficha com -5 vagas já está no arquivo. Conferir depois de salvar é tarde.
- **C:** a turma é anunciada, mas o arquivo está vazio, e ela some na próxima consulta. Criar o objeto não é salvar.
- **Dica:** siga a ficha até o arquivo. Em que momento ela é conferida e em que momento é guardada?

**2.3 · Ligar — Qual requisição faz cada tarefa?**

| Tarefa | Requisição ✅ |
| --- | --- |
| Abrir uma turma nova | `POST /turmas` |
| Ver os dados da turma 1 | `GET /turmas/1` |
| Corrigir os dados da turma 1 | `PUT /turmas/1` |
| Remover a turma 1 | `DELETE /turmas/1` |

- **Consequência do erro:** o arquivista executa o que foi pedido ao pé da letra. Exemplo: trocar "ver" por `DELETE` faz a ficha ir para o lixo.
- **Dica:** só uma tarefa cria algo que ainda não tem número. As outras precisam dizer qual turma.

**2.4 · Achar a linha — Corrigiram a turma 1, e o mural passou a mostrar duas. Qual linha causou isso?**

```java
1  @Transactional
2  public Turma editar(Long id, DadosTurma dados) {
3      Turma turma = new Turma();
4      turma.setNome(dados.nome());
5      turma.setVagas(dados.vagas());
6      return turmas.save(turma);
7  }
```

- **Linha 3 ✅:** o método cria outra turma e nunca usa o `id`. Correção: `Turma turma = buscar(id);`.
- **Linhas 4 e 5:** os valores estão certos; estão indo para a ficha errada.
- **Linha 6:** salvar é necessário. O problema é qual ficha chegou até aqui.
- **Outras linhas:** definem o método e a transação, e não criam a ficha repetida.
- **Dica:** o método recebe um `id`. Procure onde ele é usado.

### Estágio 3 · Receber inscrições

*As turmas estão no mural e a fila começou. A API precisa aceitar só dados corretos e ligar cada pessoa a uma turma.* Aulas: DTO; Validação e tratamento de erros; Relacionamentos.

**3.1 · Escolher — Que dados o candidato pode enviar?**

```java
// A ✅
record NovaInscricao(
    @NotBlank String nome,
    @NotBlank @Email String email,
    @NotNull Long turmaId) {}

// B
record NovaInscricao(
    @NotBlank String nome,
    @NotBlank @Email String email,
    @NotNull Long turmaId,
    String situacao) {}

// C
record NovaInscricao(
    @NotBlank String nome,
    @NotBlank @Email String email) {}
```

- **A:** a ficha tem só o que o candidato deve informar.
- **B:** um candidato envia `"situacao": "APROVADA"`, e o sistema passa a depender de ninguém usar esse campo. A situação é decisão do avaliador.
- **C:** a ficha chega, mas ninguém sabe para qual turma.
- **Dica:** separe o que o candidato **informa** do que o NARA **decide**.
- **Explicação extra:** `@Email` confere o formato do e-mail e `@NotNull` exige que o campo venha preenchido.

**3.2 · Escolher — Como conferir os dados do JSON antes de usá-los?**

```java
// A ✅
criar(@Valid @RequestBody NovaInscricao dados)

// B
criar(@RequestBody NovaInscricao dados)

// C
criar(@Valid NovaInscricao dados)
```

- **A:** "ana" no lugar do e-mail volta com `400`, e a fila segue.
- **B:** "ana" é aceito como e-mail. As regras estão escritas na ficha, mas ninguém mandou conferi-las.
- **C:** até a ficha correta volta com `400`. Sem `@RequestBody`, o JSON não é lido e os campos chegam vazios.
- **Dica:** são duas tarefas: ler o corpo da requisição e conferir as regras.

**3.3 · Escolher — Como ligar a inscrição à turma, se uma turma tem muitos inscritos?**

```java
// A ✅
@ManyToOne
@JoinColumn(name = "turma_id")
private Turma turma;

// B
@OneToOne
@JoinColumn(name = "turma_id")
private Turma turma;

// C
private String turma;
```

- **A:** várias fichas apontam para a mesma turma.
- **B:** a primeira pessoa se inscreve, e a segunda é recusada pelo banco. "Um para um" permite só uma inscrição por turma.
- **C:** surgem "2027.1", "2027-1" e "turma que não existe". Um texto livre não garante ligação com uma turma real.
- **Dica:** leia em voz alta: "**muitas** inscrições pertencem a **uma** turma".

**3.4 · Ordenar — Qual é o caminho de uma inscrição válida?**

1. O Controller recebe o JSON e monta o `NovaInscricao`.
2. `@Valid` confere os campos.
3. O Service busca a turma e verifica se o e-mail já está inscrito nela.
4. O Repository salva a inscrição como pendente.
5. A API responde `201` com o DTO de saída.

- **Consequência do erro:** a ficha anda pela ordem escolhida. Exemplo: salvar antes de conferir deixa um e-mail repetido no arquivo.
- **Dica:** dados malformados nem devem chegar ao Service, e nada é guardado antes de todas as conferências.
- **Explicação extra:** e-mail repetido na mesma turma recebe `409`, conflito com algo que já existe.

### Estágio 4 · A última vaga

*A placa mostra uma vaga e há dois candidatos. Aprovar muda duas coisas: a vaga e a inscrição.* Aula: Transações.

**4.1 · Escolher — Como aprovar sem passar do limite?**

```java
// A
Turma turma = inscricao.getTurma();
turma.ocuparVaga();
inscricao.aprovar();

// B ✅
Turma turma = inscricao.getTurma();
if (turma.semVagas()) throw new TurmaSemVagasException();
turma.ocuparVaga();
inscricao.aprovar();

// C
Turma turma = inscricao.getTurma();
if (turma.semVagas()) return inscricao;
turma.ocuparVaga();
inscricao.aprovar();
```

- **A:** os dois são aprovados, e a placa mostra **-1**.
- **B:** o primeiro é aprovado; o segundo recebe `409 Turma sem vagas` e continua pendente.
- **C:** a API responde que deu certo, mas o segundo continua pendente e ninguém é avisado. Um erro silencioso é difícil de descobrir.
- **Dica:** a regra precisa impedir a aprovação **e** avisar quem pediu.

**4.2 · Escolher — O banco falha depois de ocupar a vaga. Qual código não deixa a operação pela metade?**

```java
// A ✅
@Transactional
public void aprovar(Long id) {
    Inscricao inscricao = buscar(id);
    ocuparVaga(inscricao.getTurma());
    marcarAprovada(inscricao);
}

// B
public void aprovar(Long id) {
    Inscricao inscricao = buscar(id);
    ocuparVaga(inscricao.getTurma());
    marcarAprovada(inscricao);
}

// C: o Controller chama os dois métodos em sequência
@Transactional
public void ocuparVaga(Long turmaId) { /* salva a vaga */ }

@Transactional
public void marcarAprovada(Long id) { /* salva a inscrição */ }
```

- **A:** a falha desfaz tudo. A vaga volta, e a inscrição continua pendente.
- **B:** a vaga some e ninguém foi aprovado. Cada gravação foi confirmada sozinha.
- **C:** acontece o mesmo. São duas transações, e a primeira já terminou quando a segunda falhou.
- **Dica:** as duas mudanças precisam estar dentro da **mesma** transação.
- **Explicação extra:** nos três códigos, os métodos auxiliares salvam no banco.

**4.3 · Achar a linha — Cancelaram uma inscrição ainda pendente, e a placa mostrou 21 vagas de 20. Qual linha causou isso?**

```java
1  @Transactional
2  public void cancelar(Long id) {
3      Inscricao inscricao = buscar(id);
4      Turma turma = inscricao.getTurma();
5      turma.liberarVaga();
6      inscricao.cancelar();
7  }
```

- **Linha 5 ✅:** devolve uma vaga que nunca foi ocupada. Correção: `if (inscricao.estaAprovada()) turma.liberarVaga();`.
- **Linhas 3 e 4:** encontram a inscrição e a turma corretas.
- **Linha 6:** cancelar era o objetivo.
- **Outras linhas:** definem o método e a transação. A operação foi gravada por inteiro; a regra é que está errada.
- **Dica:** quem está pendente já ocupava uma vaga?

**4.4 · Ligar — O que a API responde em cada situação?**

| Situação ao aprovar | Resposta ✅ |
| --- | --- |
| Há vaga | `200` |
| Não há vagas | `409` |
| A inscrição 99 não existe | `404` |
| O banco está fora do ar | `503` |

- **Consequência do erro:** o avaliador recebe a mensagem trocada e toma a decisão errada. Exemplo: com `404`, ele procura uma ficha que existe.
- **Dica:** separe três perguntas: a ficha existe? A regra permite? O sistema está disponível?

### Estágio 5 · Quem pode aprovar

*Tudo funciona, até para quem não deveria. Falta controlar o acesso.* Aula: Spring Security.

**5.1 · Ligar — O que acontece com cada pessoa que tenta aprovar uma inscrição?**

| Quem | Resposta ✅ |
| --- | --- |
| Visitante sem login | `401` |
| Candidata com login | `403` |
| Avaliador com login | `200` |

- **Consequência do erro:** a catraca abre ou fecha para a pessoa errada.
- **Dica:** primeiro, sabemos quem é? Depois, essa pessoa pode?

**5.2 · Escolher — Qual regra deixa só o avaliador aprovar?**

```java
// A ✅
.requestMatchers(GET, "/turmas").permitAll()
.requestMatchers(POST, "/inscricoes/*/aprovar").hasRole("AVALIADOR")
.anyRequest().authenticated()

// B
.requestMatchers(GET, "/turmas").permitAll()
.requestMatchers(POST, "/inscricoes/*/aprovar").authenticated()
.anyRequest().authenticated()

// C
.requestMatchers(GET, "/turmas").permitAll()
.anyRequest().authenticated()
.requestMatchers(POST, "/inscricoes/*/aprovar").hasRole("AVALIADOR")
```

- **A:** a catraca libera o avaliador e recusa a candidata com `403`.
- **B:** a candidata aprova a si mesma. Ter login não é ter permissão.
- **C:** a aplicação não inicia. `anyRequest` significa "todo o resto" e precisa ser a última regra.
- **Dica:** das regras específicas para a geral. E "está logado" responde à pergunta certa?

**5.3 · Escolher — Como a candidata vê só a própria inscrição?**

```java
// A ✅
@GetMapping("/inscricoes/minha")
List<InscricaoResposta> minha(Authentication login) {
    return service.doCandidato(login.getName());
}

// B
@GetMapping("/inscricoes/minha")
List<InscricaoResposta> minha(@RequestParam String email) {
    return service.doEmail(email);
}

// C
@GetMapping("/inscricoes/minha")
List<InscricaoResposta> minha() {
    return service.todas();
}
```

- **A:** a candidata recebe só a própria ficha. A identidade vem do login já conferido.
- **B:** ela troca o e-mail no endereço e lê a ficha de outra pessoa.
- **C:** ela recebe as fichas de todos. Esconder na tela não resolve: os dados já saíram do servidor.
- **Dica:** qual informação a pessoa **não** consegue inventar?

### Estágio 6 · Dia da seleção

*O prédio está de pé. Antes de abrir ao público, uma última revisão com tudo funcionando junto.* Aulas: todas.

**6.1 · Ordenar — Do envio à aprovação, o que acontece com a inscrição da Ana?**

1. Ana envia seus dados com `POST /inscricoes`.
2. `@Valid` confere os campos.
3. O Service salva a inscrição como pendente.
4. O avaliador, com login, pede a aprovação.
5. A vaga e a inscrição são atualizadas na mesma transação.
6. Ana consulta a própria inscrição e vê "Aprovada".

- **Dica:** acompanhe a situação da ficha: enviada, conferida, pendente, aprovada, consultada.

**6.2 · Achar a linha — Ana leu na resposta uma observação interna do avaliador. Qual linha permitiu isso?**

```java
1  @GetMapping("/inscricoes/{id}")
2  public Inscricao consultar(@PathVariable Long id, Authentication login) {
3      return service.buscarDoCandidato(id, login.getName());
4  }
```

- **Linha 2 ✅:** o método devolve a entidade inteira, com `observacaoInterna`. Correção: devolver `InscricaoResposta`, um DTO só com os campos públicos.
- **Linha 1:** a rota está correta para consultar uma inscrição.
- **Linha 3:** busca só a inscrição da própria Ana. O acesso está certo; os campos é que sobram.
- **Dica:** a pessoa podia ver a ficha, mas não a ficha **inteira**. O que define os campos da resposta?

**6.3 · Ligar — Resta uma vaga. O que a API responde a cada pedido, nesta ordem?**

| Pedido | Resposta ✅ |
| --- | --- |
| O avaliador aprova Ana | `200` |
| O avaliador aprova Luca em seguida | `409` |
| Luca, com login de candidato, tenta aprovar a si mesmo | `403` |
| Alguém se inscreve com o e-mail "ana" | `400` |

- **Dica:** responda a cada pedido lembrando do que o anterior mudou.

**Final:** a cena roda os quatro pedidos com as respostas corretas, a faixa "APROVADOS" sobe e o painel "Sua API" mostra o projeto completo, organizado em Controller, Service, Repository, DTO e segurança.

### Os códigos são conferidos por teste

`scripts/test-case-api.sh` extrai do conteúdo os 17 arquivos do painel "Sua API", compila e executa a API com Spring Boot e banco H2: são 5 testes da API final e 7 das consequências de alternativas erradas. As alternativas 3.3 C e 5.3 B/C não têm teste próprio; foram revisadas por leitura.

## 5. Como construir

| Opção | Vantagem | Limitação |
| --- | --- | --- |
| A. Transformar o case na 11ª aula | Reaproveita quase tudo | Muda o percentual de quem já concluiu; não tem chances nem pausa |
| **B. Mecanismo próprio, ao lado da trilha (recomendada)** | Regras claras e nenhum efeito nas aulas atuais | Exige tabelas e rotas novas |
| C. Executar de verdade o código escolhido | Realismo máximo | Risco de segurança e custo, sem ganho: os resultados já são conhecidos |

Na opção B, cada alternativa já tem sua consequência definida, como nas simulações atuais. O servidor decide se está certo; a tela só reproduz a cena.

### Dados (migração V5, sem alterar tabelas existentes)

- `case_progress`: quem iniciou, versão do case, início e conclusão.
- `case_stages`: por estágio, a rodada, as chances restantes, o fim da pausa e a conclusão.
- `case_answers`: cada resposta enviada, com identificador único para não contar duas vezes.

Desafios e gabarito ficam em um arquivo versionado no backend. Quem começou em uma versão termina nela.

### Rotas

| Rota | Função |
| --- | --- |
| `GET /api/learning/cases/backend` | Situação, estágio atual, desafio **sem gabarito**, chances, pausa e código montado |
| `POST /api/learning/cases/backend/start` | Inicia o case |
| `POST /api/learning/cases/backend/answers` | Corrige uma resposta e devolve consequência, dica ou explicação |

Recusas previstas: `401` sem sessão; `403` aulas não concluídas; `409` estágio em pausa (com o horário de volta) ou desafio fora de ordem; `400` resposta inválida.

### Segurança

- Identidade pela sessão; o navegador nunca informa quem é o estudante.
- Chances e pausa são controladas no servidor, com a conta bloqueada durante a correção, para duas abas não gastarem ou ganharem chances indevidas.
- O gabarito não vai para o navegador. **Limitação:** o repositório é público, então quem procurar no código encontra as respostas, como já ocorre com os quizzes. O case é formativo, não uma prova fiscalizada.
- Administradores exploram todos os estágios sem limite e sem gerar progresso.

### Visual e acessibilidade

- Página nova `/modulos/backend/projeto-final`, com a paleta, a tipografia e os personagens atuais. O mapa de Backend ganha só o cartão de entrada.
- Transições suaves: paredes sobem, móveis surgem e personagens reagem. Com movimento reduzido ativado, aparece direto o resultado.
- No celular, uma ala por vez, e código com rolagem dentro do próprio quadro.
- Tudo funciona por teclado. A consequência também aparece em texto, não só na cena.
- A arte final terá mais detalhe que o rascunho.

## 6. Ordem de entrega

1. **Regras no servidor:** chances, pausa, correção e testes.
2. **Piloto com os estágios 1 e 4:** um simples e um difícil, com o mapa. Teste com dois ou três colegas do NARA.
3. **Ajustes e demais estágios**, conforme o que o piloto mostrar.
4. **Acabamento:** animações, celular, testes no navegador e documentação.

O case só aparece para os estudantes quando os seis estágios estiverem prontos.

**O que observar no piloto:** a pessoa entende a pergunta sem ajuda? Consegue explicar por que a alternativa errada falhou? A pausa ajuda a revisar ou só irrita?

## 7. Fora desta entrega

- Escrever ou enviar código, GitHub e correção manual.
- Certificado, ranking e prazo.
- Números do case no dashboard administrativo.
- Aprovações simultâneas para a mesma vaga: é um problema de concorrência que as aulas ainda não ensinam.
- Nivelamento NARA, que será o próximo estágio do projeto.

## 8. Decisões aprovadas em 26/12/2026

1. As 3 chances contam **por estágio**, e só ele recomeça após a pausa.
2. Mecanismo próprio (opção B), sem mudar o percentual das aulas.
3. Os 21 desafios.
4. Todos os estágios de uma vez, em lugar do piloto com os estágios 1 e 4. O teste com colegas do NARA continua recomendado.
5. Duas abas bem visíveis, **Desafio** e **Mapa**, no computador e no celular.

## 9. Ajustes feitos na implementação

- **2.2 C:** a consequência passou a ser "as turmas corretas também somem", que é o que o código causa.
- **6.3:** o último pedido virou "Uma candidata com login se inscreve com o e-mail “ana”". Sem login, a resposta seria `401`, não `400`.
- **API final:** só o avaliador cria e corrige turmas, e a mesma pessoa não pode ser aprovada duas vezes.
- **Tela:** a barra única do rascunho deu lugar às duas abas. "Rever a aula" fica ao lado de "Executar solução".
