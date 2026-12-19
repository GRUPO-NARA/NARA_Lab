import { securityTheory } from './security-content.mjs';
import { apiBridgeTheory } from './api-bridge-content.mjs';
const mvc = ['Spring MVC · Rotas e métodos HTTP', 'https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html'];
const persistence = ['Spring Data JPA 3.5 · Salvar entidades', 'https://docs.spring.io/spring-data/jpa/reference/3.5/jpa/entity-persistence.html'];
const jakarta = ['Jakarta Persistence · @Entity', 'https://jakarta.ee/specifications/platform/10/apidocs/jakarta/persistence/Entity.html'];

export const backendTheories = {
  security: securityTheory,
  api: apiBridgeTheory,
  products: {
    title: 'Como uma requisição vira um produto cadastrado?',
    introduction: 'Um POST não é apenas “salvar um formulário”. A aplicação interpreta a entrada, verifica regras, prepara um registro e produz uma resposta. Cada camada tem uma responsabilidade.',
    concept: ['O cliente envia método, endereço e dados. POST /produtos solicita um cadastro; o JSON transporta nome e preço. O Controller recebe essa entrada e chama o Service.', 'O Service aplica as regras do produto antes de usar o Repository. A Entity representa os dados internos; o Repository abstrai o acesso ao armazenamento. Dentro da aplicação, essas colaborações são chamadas de métodos, não novas requisições HTTP.'],
    terms: [['Requisição', 'Pedido enviado à API, com método, rota e, neste cadastro, um corpo JSON.'], ['Regra de negócio', 'Uma condição exigida pelo domínio: aqui, nome preenchido e preço maior que zero.'], ['Entidade', 'Objeto que representa os dados do produto. Criá-lo na memória ainda não significa salvá-lo.'], ['Resposta HTTP', 'Status e dados que informam ao cliente o resultado da operação.']],
    diagram: [['Receber', 'O Controller interpreta POST /produtos e os campos enviados.'], ['Validar', 'O Service verifica nome e preço; entrada inválida encerra este caminho.'], ['Persistir', 'A entidade é encaminhada ao Repository e ao armazenamento.'], ['Responder', 'O sucesso devolve o registro e HTTP 201; a falha segue outro resultado.']],
    diagramNote: 'Caminho de sucesso simplificado. A validação pode interromper o fluxo antes da persistência.',
    codeTitle: 'Validar antes de salvar · trecho do Service',
    code: `public Produto cadastrar(String nome, BigDecimal preco) {
    if (nome == null || nome.isBlank()
            || preco == null || preco.signum() <= 0) {
        throw new IllegalArgumentException("Nome e preço inválidos");
    }
    // Só prepara e salva o produto após conferir as regras.
    Produto produto = new Produto(nome, preco);
    return repository.save(produto);
}`,
    codeExplanation: 'repository é um colaborador recebido pelo Service. O construtor de Produto, os imports e o Controller não estão neste trecho. O Controller e o tratamento de erros precisam converter os resultados em respostas HTTP; lançar uma exceção não define sozinho o status.',
    cautions: ['Nesta aula, preço inválido resulta em 400 e o Repository não é chamado. Banco indisponível resulta em 503. Esses status fazem parte do contrato ilustrado, não de uma regra automática para qualquer exceção Java.', 'A API calcula o roteiro em memória. HTTP 200 da API do simulador significa que o roteiro foi calculado; o status do cadastro representado fica na resposta simulada.'],
    practice: 'Compare um cadastro válido, preço zero e banco indisponível. No Histórico e no Estado, identifique onde cada caso para e se algum produto foi acrescentado.',
    sources: [mvc, persistence],
  },
  crud: {
    title: 'Criar, consultar, atualizar e excluir: o que muda nos dados?',
    introduction: 'CRUD reúne quatro operações sobre registros. Na escola, cada registro representa uma nota, e o ID permite escolher exatamente qual nota consultar ou alterar.',
    concept: ['Create cria um registro; Read consulta sem modificar; Update altera um registro existente; Delete o remove. Uma consulta não é uma etapa obrigatória de todo cadastro: cada operação atende a uma necessidade diferente.', 'A API organiza essas ações em rotas HTTP. Nesta aula, POST /notas cadastra, GET /notas/{id} consulta, PUT /notas/{id} substitui os campos editáveis e DELETE /notas/{id} exclui a nota escolhida.'],
    terms: [['Registro', 'Conjunto de informações de uma nota: aluno, disciplina, valor e identificador.'], ['ID', 'Identificador do registro. Não é a posição do elemento em uma lista.'], ['PUT', 'Neste contrato, recebe aluno, disciplina e nota juntos para atualizar o registro indicado.'], ['Estado', 'Conjunto de registros em determinado momento; comparar estados revela o efeito de cada operação.']],
    diagram: [['Escolher', 'Defina a operação; para consultar, atualizar ou excluir, informe o ID.'], ['Conferir', 'Valide os campos necessários e a existência do registro, quando aplicável.'], ['Aplicar', 'Create acrescenta; Read preserva; Update modifica; Delete remove.'], ['Responder', 'A API informa o resultado e devolve dados quando o contrato exige.']],
    diagramNote: 'A etapa “Aplicar” executa somente a operação escolhida, não as quatro em sequência.',
    codeTitle: 'Consultar pelo ID · trecho do Controller',
    code: `@GetMapping("/notas/{id}")
public Nota buscar(@PathVariable long id) {
    // Optional representa a possibilidade de não encontrar a nota.
    return repository.findById(id)
        .orElseThrow(() -> new ResponseStatusException(
            HttpStatus.NOT_FOUND, "Nota não encontrada"));
}`,
    codeExplanation: 'A consulta não chama save nem delete. Este trecho simplifica a resposta retornando a entidade; a aula de DTO mostra como definir uma representação de saída própria. Imports e declaração do Repository foram omitidos.',
    cautions: ['ID inexistente não deve criar uma nota durante a consulta ou a atualização desta aula. O contrato representado devolve 404. Dados inválidos e indisponibilidade também devem preservar os registros.', 'HTTP 201 indica criação, 200 indica consulta ou atualização bem-sucedida e 204 indica exclusão sem corpo de resposta neste exemplo. Excluir uma nota não exclui o aluno.'],
    practice: 'Cadastre uma nota, consulte o ID, corrija o valor e exclua o mesmo registro. Compare o Estado em cada etapa e tente consultar novamente após a exclusão.',
    sources: [mvc, ['Spring Data 3.5 · Operações do CrudRepository', 'https://docs.spring.io/spring-data/commons/docs/3.5.x/api/org/springframework/data/repository/CrudRepository.html']],
  },
  dto: {
    title: 'Por que a entrada, a entidade e o boletim têm campos diferentes?',
    introduction: 'DTO significa Data Transfer Object: um objeto que transporta um conjunto definido de dados. Ele ajuda a estabelecer o contrato de entrada ou de saída de uma operação.',
    concept: ['O cliente informa aluno, disciplina e nota. A aplicação ainda pode precisar de ID, autoria e observações internas. O objeto usado internamente não precisa ser o mesmo enviado ao cliente.', 'Mapear é converter uma representação em outra. O mapeamento de entrada prepara a entidade; o de saída seleciona os campos públicos para montar o boletim. Não é necessário usar uma biblioteca para fazer essa seleção.'],
    terms: [['DTO de entrada', 'Define os dados aceitos pela operação. O cliente não escolhe automaticamente os campos controlados pela aplicação.'], ['Entidade', 'Modelo interno que pode incluir informações de persistência e campos que não pertencem à resposta.'], ['DTO de saída', 'Define quais informações serão devolvidas ao cliente. Nesta aula, corresponde ao boletim.'], ['Mapeamento', 'Código que copia ou transforma valores entre essas representações.']],
    diagram: [['Receber a entrada', 'student, subject e grade chegam no DTO de entrada.'], ['Preparar e salvar', 'A aplicação valida, cria a entidade e recebe o registro salvo com ID.'], ['Selecionar a saída', 'O mapeamento escolhe id, student, subject e grade.'], ['Entregar o boletim', 'A resposta transporta esses campos, sem os dados internos.']],
    diagramNote: 'A entidade mantém seus campos internos; criar a saída não apaga nem transforma a entidade no próprio DTO.',
    codeTitle: 'Selecionar os campos da saída · trecho de mapeamento',
    code: `record NotaSaida(long id, String student,
                 String subject, double grade) {}

NotaSaida paraSaida(Nota nota) {
    // createdBy e internalNote ficam fora deste contrato.
    return new NotaSaida(nota.getId(), nota.getStudent(),
                         nota.getSubject(), nota.getGrade());
}`,
    codeExplanation: 'record é uma forma compacta de declarar uma classe de dados em Java. O método cria outro objeto com os valores selecionados. A classe Nota e o código que chama o mapeamento foram omitidos.',
    cautions: ['Ter um DTO não valida os valores automaticamente. A aplicação precisa declarar e acionar a validação. Também precisa usar o DTO ao responder, em vez de devolver a entidade por engano.', 'Uma entidade preparada na memória pode ainda não ter sido salva. Na falha de armazenamento desta simulação, não há boletim de sucesso.'],
    practice: 'Execute o exemplo e compare os três conjuntos na aba Dados. Localize o ID e explique por que createdBy e internalNote aparecem na entidade, mas não no boletim.',
    sources: [['Spring MVC · Objeto de entrada com @RequestBody', 'https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html'], ['Spring MVC · Objeto de saída com @ResponseBody', 'https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responsebody.html']],
  },
  validation: {
    title: 'Como recusar dados inválidos e explicar um erro ao cliente?',
    introduction: 'Validar é conferir se a entrada respeita regras. Tratar erros é transformar uma falha em uma resposta compreensível e consistente. São responsabilidades relacionadas, mas diferentes.',
    concept: ['No Spring MVC, um DTO pode declarar restrições com Jakarta Validation. @Valid no parâmetro de entrada aciona a validação desse objeto, com a infraestrutura de validação configurada. Restrições como @NotBlank e limites numéricos verificam os campos.', 'Nem todo problema é um campo inválido: uma nota pode não existir ou o armazenamento pode falhar. Um tratamento centralizado com @RestControllerAdvice pode reunir as respostas dessas situações sem repetir a lógica em cada Controller.'],
    terms: [['Constraint', 'Restrição declarada em um campo, como não aceitar texto em branco.'], ['Exceção', 'Sinal de que uma operação não pôde continuar normalmente. Não é uma resposta HTTP por si só.'], ['Tratador de erro', 'Código que identifica uma falha e monta o status e os dados da resposta.'], ['Erro por campo', 'Explicação associada a uma entrada específica, para orientar a correção.']],
    diagram: [['Receber', 'O Controller recebe o DTO e solicita a validação.'], ['Conferir', 'Restrições verificam aluno, disciplina e nota antes da persistência.'], ['Seguir ou tratar', 'Entrada válida segue para a operação; uma falha segue para seu tratador.'], ['Responder', 'O cliente recebe o resultado ou um erro com mensagem e detalhes úteis.']],
    diagramNote: 'Há dois caminhos no terceiro passo. Uma falha de validação não deve seguir para a gravação desta aula.',
    codeTitle: 'Declarar e acionar a validação · trechos de DTO e Controller',
    code: `record NotaEntrada(
    @NotBlank String student,
    @NotBlank String subject,
    @NotNull @DecimalMin("0") @DecimalMax("10") BigDecimal grade
) {}

@PostMapping("/notas")
public ResponseEntity<NotaSaida> criar(
        @Valid @RequestBody NotaEntrada entrada) {
    NotaSaida saida = service.criar(entrada);
    return ResponseEntity.status(201).body(saida);
}`,
    codeExplanation: 'As anotações de validação vêm de jakarta.validation e jakarta.validation.constraints. @NotNull também é necessário porque limites numéricos não substituem a obrigatoriedade. Imports, Service e o tratamento de exceções foram omitidos.',
    cautions: ['Nesta aula, entrada inválida resulta em 400, registro inexistente em 404 e armazenamento indisponível em 503. O corpo do erro inclui mensagem e erros de campos quando pertinentes; não deve expor detalhes internos desnecessários.', 'A validação da entrada ocorre antes da tentativa de salvar. Se houver campos inválidos e indisponibilidade ao mesmo tempo, a demonstração apresenta primeiro os erros da entrada.'],
    practice: 'Envie aluno em branco e nota acima de 10. Observe todos os erros de campo. Depois use dados válidos e compare a falha de banco com uma consulta a ID inexistente.',
    sources: [['Spring MVC · Validation', 'https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html'], ['Spring MVC · @ExceptionHandler', 'https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html']],
  },
  jpa: {
    title: 'Como um objeto Java se relaciona com uma linha na tabela?',
    introduction: 'Persistir é guardar informações para recuperá-las depois. JPA define mecanismos de mapeamento entre objetos e dados relacionais; Spring Data JPA facilita operações por interfaces de Repository.',
    concept: ['Uma classe marcada com @Entity representa dados persistentes; @Id identifica a entidade. Hibernate é uma implementação de JPA, enquanto o banco é o sistema que armazena as linhas. Esses nomes não significam a mesma coisa.', 'O contexto de persistência acompanha entidades gerenciadas em uma sessão de trabalho. Em outra sessão, a aplicação pode consultar o mesmo ID e reconstruir um objeto a partir dos dados armazenados. Isso não depende de manter o objeto Java anterior vivo.'],
    terms: [['Entidade e linha', 'Representações relacionadas: um objeto na aplicação e um registro na tabela.'], ['Repository', 'Abstração usada pela aplicação para salvar e consultar entidades.'], ['Flush', 'Sincronização das mudanças pendentes com o banco. Não significa, sozinho, confirmar a transação.'], ['Commit', 'Confirmação da transação. Persistência após reiniciar a aplicação também depende do tipo e da configuração do banco.']],
    diagram: [['Preparar a entidade', 'Os campos da nota são organizados em um objeto Java.'], ['Salvar e confirmar', 'A operação de persistência participa de uma transação que precisa ser concluída.'], ['Encerrar a sessão', 'O contexto anterior é encerrado; o registro armazenado pode continuar existindo.'], ['Consultar em nova sessão', 'O ID permite recuperar os dados e montar outra instância da entidade.']],
    diagramNote: 'A aula calcula esses estados em memória. O SQL exibido ilustra uma aplicação JPA; não é executado pelo simulador.',
    codeTitle: 'Declarar o Repository e consultar · trechos Java',
    code: `interface NotaRepository extends JpaRepository<Nota, Long> {}

// Em um método da aplicação, com infraestrutura configurada:
Nota salva = repository.save(novaNota);
Long id = salva.getId();

// Em outra sessão de trabalho, após confirmar a gravação:
Nota recuperada = repository.findById(id)
    .orElseThrow(() -> new IllegalArgumentException("Nota ausente"));`,
    codeExplanation: 'save usa os mecanismos de persistência da JPA conforme o estado da entidade. Use o objeto retornado pela operação. O trecho separa dois momentos; não abre sessões ou transações sozinho. Entidade, imports e serviços foram omitidos.',
    cautions: ['save não deve ser entendido como “commit imediato de toda a operação”. A fronteira transacional determina quando o conjunto de mudanças é confirmado.', 'Um banco em memória pode perder os dados ao encerrar. A permanência não é garantida por @Entity ou por JpaRepository. Nesta aula, uma nova execução reinicia os dados simulados.'],
    practice: 'Observe a ficha da secretaria após salvar. Compare a linha armazenada com o objeto recuperado na nova sessão e confira o ID. Depois execute com banco indisponível.',
    sources: [persistence, jakarta],
  },
  relationships: {
    title: 'Como ligar alunos e turmas sem repetir o cadastro?',
    introduction: 'Relacionamentos conectam registros distintos. Nesta escola, cada aluno pertence a uma turma, e uma turma pode reunir vários alunos: duas perspectivas do mesmo vínculo.',
    concept: ['Uma chave estrangeira guarda uma referência a outro registro. A coluna turma_id do aluno aponta para o ID da turma. Transferir um aluno troca essa referência; não cria outro aluno nem copia a turma inteira.', 'Em JPA, @ManyToOne descreve a referência do aluno para uma turma. @OneToMany descreve a coleção de alunos vista pela turma. No mapeamento bidirecional desta aula, Aluno.turma controla a chave; mappedBy indica esse atributo no lado inverso.'],
    terms: [['Chave estrangeira', 'Campo que referencia o identificador de outro registro. Aqui, turma_id.'], ['1:N e N:1', 'Uma turma pode ter vários alunos; cada aluno tem uma turma neste modelo.'], ['Lado proprietário', 'Lado do mapeamento que controla a referência gravada no banco: Aluno.turma.'], ['Lado inverso', 'Visão complementar do vínculo. mappedBy aponta para o nome do atributo Java proprietário.']],
    diagram: [['Identificar', 'Localize o aluno e a turma de destino pelos respectivos IDs.'], ['Validar o vínculo', 'Confira que ambos existem e que a transferência é permitida.'], ['Trocar a referência', 'Atualize turma_id do aluno para o ID da turma de destino.'], ['Consultar a turma', 'A lista de integrantes reflete o novo vínculo; os outros alunos permanecem onde estavam.']],
    diagramNote: 'O aluno mantém o mesmo ID. A caminhada do sprite ilustra a transferência já confirmada no cadastro.',
    codeTitle: 'Mapear os dois lados · campos das entidades',
    code: `// Em Aluno: lado proprietário da referência.
@ManyToOne
@JoinColumn(name = "turma_id")
private Turma turma;

// Em Turma: visão inversa do mesmo vínculo.
@OneToMany(mappedBy = "turma")
private List<Aluno> alunos = new ArrayList<>();

// Ao transferir, atualize aluno.setTurma(destino).
// Mantenha também as coleções em memória coerentes.`,
    codeExplanation: 'Anotações de mapeamento vêm de jakarta.persistence. Os campos pertencem a duas classes @Entity diferentes; IDs, construtores e demais métodos foram omitidos. mappedBy usa “turma”, o atributo Java, e não “turma_id”, a coluna SQL.',
    cautions: ['Alterar somente a lista inversa da turma não substitui atualizar o lado proprietário. Também é necessário concluir a persistência conforme a transação utilizada.', 'Relacionamento não implica excluir registros em cascata. Remover um aluno de uma lista não deve ser confundido com apagar o aluno do sistema; cascatas e orphanRemoval são configurações específicas.'],
    practice: 'Transfira um dos três alunos para a sala B. Compare as listas e a coluna turma_id. Consulte uma turma vazia e depois tente uma transferência para uma turma inexistente.',
    sources: [['Jakarta Persistence · @ManyToOne e lado proprietário', 'https://jakarta.ee/specifications/platform/10/apidocs/jakarta/persistence/ManyToOne.html'], ['Jakarta Persistence · @OneToMany e mappedBy', 'https://jakarta.ee/specifications/platform/10/apidocs/jakarta/persistence/OneToMany.html']],
  },
  transactions: {
    title: 'Como garantir que a transferência e o histórico sejam confirmados juntos?',
    introduction: 'Uma operação de negócio pode alterar mais de um registro. A transação delimita um conjunto de mudanças que deve ser confirmado junto ou desfeito quando ocorre uma falha abrangida pela regra de rollback.',
    concept: ['Na transferência escolar, atualizar a turma sem registrar o histórico deixaria as informações incompletas. Com as duas escritas na mesma transação de banco, a aplicação pode evitar esse resultado parcial.', 'Commit confirma as alterações; rollback desfaz as mudanças participantes da transação. O método do Service delimita o trabalho. @Transactional depende de infraestrutura configurada e de a chamada passar pelo mecanismo transacional do Spring.'],
    terms: [['Atomicidade', 'As mudanças abrangidas são confirmadas em conjunto ou desfeitas.'], ['Commit', 'Confirmação do trabalho da transação no banco.'], ['Rollback', 'Desfazimento das alterações ainda não confirmadas na transação.'], ['Proxy transacional', 'Camada do Spring que intercepta a chamada e administra a transação no modo usado pelo exemplo.']],
    diagram: [['Iniciar', 'O Controller chama o Service pelo proxy; a transação envolve as duas escritas.'], ['Atualizar a turma', 'A referência do aluno muda, mas ainda não representa confirmação definitiva.'], ['Registrar histórico', 'A segunda escrita registra a transferência e pode falhar.'], ['Confirmar ou desfazer', 'Sucesso leva ao commit. A falha RuntimeException desta aula leva ao rollback das duas escritas.']],
    diagramNote: 'O último passo tem dois resultados alternativos. Rollback preserva a turma e o histórico anteriores.',
    codeTitle: 'Uma fronteira para as duas escritas · trecho do Service',
    code: `@Transactional
public void transferir(long alunoId, long turmaId) {
    Aluno aluno = buscarAluno(alunoId);
    Turma destino = buscarTurma(turmaId);
    aluno.setTurma(destino);
    alunos.saveAndFlush(aluno); // Envia a alteração, não faz o commit externo.
    historicos.saveAndFlush(new Historico(alunoId, turmaId));
    // Se uma RuntimeException escapar, a regra padrão aplica rollback.
}`,
    codeExplanation: 'O método público pertence a um bean chamado por outro componente. Os dois repositórios devem participar da mesma transação e do banco usado. Imports, entidades e métodos auxiliares foram omitidos. No modo de proxy, uma chamada interna pelo próprio objeto não aciona uma nova interceptação.',
    cautions: ['Por padrão, RuntimeException e Error provocam rollback; checked exceptions podem precisar de uma regra explícita como rollbackFor. Capturar e esconder a falha pode impedir o comportamento esperado.', 'Devolver HTTP 500 não é o que desfaz as escritas. A regra transacional é que decide. A anotação também não desfaz automaticamente ações externas, como enviar um e-mail.'],
    practice: 'Compare sucesso com falha no registro do histórico. Na etapa da primeira escrita, observe a mudança provisória; após o rollback, confira a turma original e a ausência de um histórico parcial.',
    sources: [['Spring Framework · @Transactional', 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html'], ['Spring Framework · Rollback', 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html']],
  },
};
