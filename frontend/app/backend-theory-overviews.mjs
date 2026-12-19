import { securityOverview } from './security-content.mjs';
export const theoryOverviews = {
  security: securityOverview,
  api: {
    panorama: 'APIs podem oferecer diferentes operações. Em HTTP, o método expressa a intenção do pedido; o contrato da API define a rota, os dados aceitos e os resultados. API não é sinônimo de GET nem de CRUD: também pode oferecer ações e outros tipos de comunicação.',
    variants: [
      ['GET', 'Solicita a representação de um recurso, como consultar um horário. A intenção é ler, sem alterar os dados de negócio.', 'GET /api/horarios?alunoId=1'],
      ['POST', 'Envia dados para processamento. É comum usá-lo para criar um recurso, mas ele também pode solicitar uma ação.', 'POST /api/horarios · cadastrar um horário'],
      ['PUT', 'Substitui a representação do recurso no endereço escolhido. Pode criá-lo se o contrato permitir; em nosso CRUD, atualiza um registro existente.', 'PUT /api/horarios/1 · enviar todos os campos editáveis'],
      ['PATCH', 'Solicita alterações parciais, com o formato de alteração definido pela API.', 'PATCH /api/horarios/1 · alterar somente a sala'],
      ['DELETE', 'Solicita a remoção do recurso identificado. O alcance da exclusão depende do contrato.', 'DELETE /api/horarios/1 · remover esse horário'],
      ['HEAD', 'Consulta os metadados de uma representação, como em GET, mas sem o corpo na resposta.', 'HEAD /api/horarios/1'],
      ['OPTIONS', 'Consulta opções de comunicação disponíveis para o recurso. Também participa de algumas verificações de CORS pelo navegador.', 'OPTIONS /api/horarios'],
    ],
    scope: 'A ponte demonstra apenas GET /api/horarios?alunoId=1, com o ID escolhido na configuração. Não há criação, atualização ou exclusão de horários. As outras rotas da tabela são exemplos para comparação e não estão implementadas. O POST /api/http-bridge/simulations pertence à API real que calcula a aula, não ao atendimento ilustrado do CCT.',
    note: 'PUT e PATCH não são equivalentes: PUT representa substituição, enquanto PATCH descreve alterações parciais. Usar o mesmo endereço com outro método não garante que a API ofereça essa operação.',
  },
  products: {
    panorama: 'Uma aplicação backend pode consultar, cadastrar, atualizar, excluir e executar outras ações. Separar entrada, regras e acesso a dados ajuda a organizar essas operações; a arquitetura em camadas é uma possibilidade, não o único desenho de backend.',
    variants: [['Consulta', 'Busca informações sem intenção de alterar dados; frequentemente usa GET.'], ['Cadastro', 'Recebe dados e cria um registro; frequentemente usa POST.'], ['Atualização', 'Pode substituir os campos editáveis com PUT ou aplicar alterações parciais com PATCH, conforme o contrato.'], ['Exclusão', 'Remove o recurso identificado; frequentemente usa DELETE.']],
    scope: 'Este cenário acompanha somente POST /produtos, passando por Controller, Service, Entity, Repository e armazenamento. Demonstra validação e indisponibilidade; não oferece consulta, edição ou exclusão de produtos.',
  },
  crud: {
    panorama: 'CRUD descreve quatro operações sobre dados e pode existir em uma API, em uma aplicação de terminal ou em outro tipo de sistema. Os métodos HTTP são uma forma de disponibilizar essas operações pela web, mas não são o próprio conceito de CRUD.',
    variants: [['Create', 'Cria um registro; na API desta aula, POST /notas.'], ['Read', 'Consulta um registro; nesta aula, GET /notas/{id}.'], ['Update', 'Altera um registro; PUT pode substituir a representação e PATCH pode aplicar mudanças parciais.'], ['Delete', 'Remove o registro escolhido; nesta aula, DELETE /notas/{id}.']],
    scope: 'A escola demonstra as quatro operações. A atualização usa PUT com aluno, disciplina e nota juntos; PATCH não está implementado. Excluir remove uma nota, não a pessoa do aluno.',
  },
  dto: {
    panorama: 'Um DTO transporta os dados necessários a uma interação. Uma aplicação pode ter formatos diferentes para cadastro, edição, listagem e detalhes, sem expor diretamente toda a entidade interna.',
    variants: [['Entrada de cadastro', 'Recebe os dados necessários para criar algo; pode deixar ID e autoria sob controle da aplicação.'], ['Entrada de atualização', 'Define quais alterações o cliente pode enviar; uma atualização parcial pode exigir outro formato e outras regras.'], ['Saída resumida', 'Seleciona poucos campos para uma lista ou resumo.'], ['Saída detalhada', 'Reúne os campos necessários a uma consulta específica; isso não significa devolver todos os campos internos.']],
    scope: 'O boletim demonstra um DTO de entrada de cadastro e um DTO de saída, comparados à entidade. Não implementa DTOs de edição nem múltiplas respostas de listagem. A seleção explícita deixa createdBy e internalNote fora do boletim.',
  },
  validation: {
    panorama: 'Conferir campos, aplicar regras do negócio, localizar recursos e lidar com infraestrutura são problemas diferentes. Cada um exige uma resposta coerente; validar o formulário na tela não substitui conferir os dados no servidor.',
    variants: [['Validação estrutural', 'Verifica presença, tamanho e formato dos valores recebidos.'], ['Regra de negócio', 'Confere condições do domínio, como uma nota entre 0 e 10. Algumas regras simples podem ser expressas por constraints.'], ['Recurso inexistente', 'A entrada pode ser válida, mas o registro procurado não existir.'], ['Falha de infraestrutura', 'A operação pode ser válida e ainda falhar por indisponibilidade de um serviço ou armazenamento.']],
    scope: 'A aula cobre cadastro e consulta de notas, constraints com @Valid, tratamento centralizado e respostas 400, 404 e 503. Não implementa autenticação, autorização nem todos os possíveis erros HTTP.',
  },
  jpa: {
    panorama: 'Aplicações podem usar listas em memória, SQL direto ou mecanismos de mapeamento objeto-relacional. Persistir dados e mantê-los após reiniciar dependem do armazenamento e de sua configuração, não apenas de uma anotação Java.',
    variants: [['Lista em memória', 'Guarda objetos no processo, sem garantir permanência após o encerramento.'], ['JDBC e SQL', 'Permitem executar comandos SQL e trabalhar com resultados de forma explícita.'], ['JPA', 'Define mecanismos para mapear entidades e gerenciar sua relação com os dados; Hibernate é uma implementação.'], ['Spring Data JPA', 'Oferece abstrações de Repository que usam os mecanismos da JPA.']],
    scope: 'Esta aula ilustra a gravação de uma entidade e sua recuperação pelo ID em outra sessão. Os estados são calculados em memória; não executamos JPA ou SQL real. Relacionamentos e transações têm simulações próprias.',
  },
  relationships: {
    panorama: 'Relacionamentos descrevem quantos registros podem se associar e como esse vínculo é representado. A escolha depende das regras do sistema: um modelo escolar pode ser diferente de outro.',
    variants: [['Um para um · 1:1', 'Um registro se associa a no máximo um do outro lado, conforme o modelo; por exemplo, aluno e uma ficha de perfil.'], ['Um para muitos · 1:N', 'Um registro se associa a vários; por exemplo, uma turma e seus alunos.'], ['Muitos para um · N:1', 'Vários registros apontam para um; por exemplo, vários alunos para a mesma turma.'], ['Muitos para muitos · N:N', 'Vários registros de cada lado podem se associar; por exemplo, alunos e disciplinas, frequentemente com uma tabela de associação.']],
    scope: 'A escola demonstra apenas Turma 1:N Aluno e Aluno N:1 Turma, duas perspectivas do mesmo vínculo. Cada aluno tem uma turma neste modelo. Não implementamos 1:1 ou N:N; inscrições em várias disciplinas exigiriam outro desenho.',
  },
  transactions: {
    panorama: 'Transações agrupam trabalho com dados. Além de confirmar ou desfazer mudanças, o tema envolve como operações simultâneas se enxergam e como chamadas transacionais se relacionam.',
    variants: [['Atomicidade', 'Define que as mudanças participantes sejam confirmadas juntas ou desfeitas em caso de falha abrangida pela regra.'], ['Consistência', 'Relaciona as alterações às regras e restrições dos dados; uma transação não inventa essas regras.'], ['Isolamento', 'Trata da visibilidade entre operações concorrentes; o comportamento depende do nível e do banco.'], ['Durabilidade', 'Trata da preservação das mudanças confirmadas no armazenamento.'], ['Propagação', 'Define como uma chamada participa de uma transação existente ou inicia outra, conforme a configuração.']],
    scope: 'A simulação demonstra atomicidade com duas escritas no mesmo banco: mudança de turma e histórico. Compara commit e rollback por uma RuntimeException. Não simula concorrência, níveis de isolamento, modos de propagação ou transações distribuídas.',
  },
  boot: {
    panorama: 'Injeção de dependência significa fornecer os colaboradores de um objeto. Ela pode ser feita manualmente ou por um contêiner. A inicialização é mais ampla: também envolve configurações, infraestrutura e preparação da aplicação para atender.',
    variants: [['Pelo construtor', 'Os colaboradores são declarados nos parâmetros usados para construir o objeto.'], ['Por método ou setter', 'Os colaboradores podem ser fornecidos por chamadas a métodos depois da construção.'], ['Por campo', 'O framework pode preencher um campo anotado; essa forma existe, mas deixa as necessidades menos explícitas no construtor.'], ['Descoberta e configuração', 'Beans podem ser descobertos por anotações ou declarados explicitamente, por exemplo com @Bean; bibliotecas e propriedades também influenciam a auto-configuração.']],
    scope: 'A lanchonete demonstra componentes descobertos pelo Spring e injeção pelo construtor na cadeia Controller → Service → Repository. Compara uma implementação em memória com outra apoiada em JPA; não simula setters, injeção por campo nem todos os mecanismos de inicialização.',
  },
};
