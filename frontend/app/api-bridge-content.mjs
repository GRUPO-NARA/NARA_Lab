export const apiBridgeLesson = {
  title: 'Como uma aplicação pede informações a outra?',
  concept: 'Uma API é uma interface que define como um programa pode usar recursos de outro. Nesta aula, usamos uma API HTTP: o cliente envia uma requisição e o backend devolve uma resposta.',
  why: 'Entender esse contrato ajuda a conectar telas e serviços, interpretar respostas e descobrir se um problema está no endereço, no dado consultado ou no atendimento.',
  elements: [
    ['Casa', 'Representa a aplicação cliente, como um site ou aplicativo usado pela pessoa.'],
    ['Estudante sorteado', 'Representa a pessoa que precisa descobrir sala e horário. Ele permanece em casa: a API transporta mensagens, não pessoas. Sua aparência não identifica o aluno fictício consultado.'],
    ['Ponte em construção', 'Apresenta a preparação do contrato: rota, método e formato. A API precisa estar disponível antes da consulta. A construção é uma analogia; uma ponte não é um componente real do HTTP.'],
    ['CCT', 'Representa o sistema backend que interpreta a consulta e busca o horário fictício. Não há integração com sistemas reais da UEMA.'],
    ['Envelopes', 'O de ida representa a requisição; o de volta, a resposta. Até uma resposta de erro pode fazer o caminho de volta.'],
    ['HTTP e JSON', 'HTTP organiza a troca de mensagens; JSON é um formato para os dados. Nesta consulta, o ID vai na URL e o JSON aparece na resposta.'],
    ['Resultados', '200 indica horário encontrado; 404 pode significar rota incorreta ou horário ausente; 503 indica que o serviço de horários respondeu estar temporariamente indisponível.'],
  ],
  connection: 'GET /api/horarios?alunoId=1 significa consultar a rota /api/horarios passando alunoId=1 como parâmetro. O Controller pode receber o ID com @RequestParam. O cliente lê o status e os campos JSON para apresentar o resultado.',
  prerequisites: [['Entrada e saída', 'Um programa recebe uma solicitação e produz um resultado.'], ['Cliente e servidor', 'Cliente faz o pedido; servidor recebe e responde.'], ['Campos', 'Nomes como sala e horario identificam os valores que estão sendo transportados.']],
  preparation: 'Comece com o ID 1 e funcionamento normal. Depois compare ID 99, rota incorreta e serviço indisponível. Não é necessário instalar outro serviço nem conhecer Spring Boot para acompanhar a comunicação.',
  goals: ['Distinguir API, aplicação cliente e backend.', 'Identificar método, rota, parâmetro, cabeçalhos, status e corpo.', 'Explicar por que consultar não modifica os dados desta aula.', 'Reconhecer que a API pode responder com erro sem deixar de existir.'],
};

export const apiBridgeTheory = {
  title: 'API HTTP: do pedido do cliente à resposta do servidor',
  introduction: 'A interface combina operações, endereços e formatos para que programas se comuniquem. API é um conceito amplo; aqui estudamos uma API acessada por HTTP.',
  concept: ['O usuário precisa de uma informação. A aplicação cliente monta uma requisição para uma rota oferecida pelo backend. Esse servidor interpreta o pedido e devolve uma resposta que a aplicação pode apresentar na tela.', 'A construção da ponte explica a preparação do contrato, antes do atendimento. Depois de disponível, o mesmo contrato pode receber outras consultas. Na reprodução de outra execução reconstruímos a ponte apenas para revisar o conceito.'],
  terms: [['Método e rota', 'GET informa uma consulta; /api/horarios identifica o recurso deste exemplo.'], ['Parâmetro', 'Em ?alunoId=1, o nome alunoId e o valor 1 indicam o aluno consultado.'], ['Cabeçalhos', 'Accept anuncia formatos aceitos pelo cliente; Content-Type informa o formato do corpo enviado.'], ['Status e corpo', 'O status resume o resultado. O corpo desta resposta contém campos JSON ou uma mensagem de erro.']],
  diagram: [['Preparar a API', 'Defina rota, operação, parâmetros e formato da resposta.'], ['Enviar a requisição', 'O cliente solicita GET /api/horarios?alunoId=1.'], ['Processar no CCT', 'O backend identifica a rota, lê o ID e tenta consultar o horário.'], ['Interpretar a resposta', 'O cliente lê o status e o JSON e mostra o resultado à pessoa.']],
  diagramNote: 'A pessoa permanece na casa. As setas representam a comunicação entre programas, não o deslocamento do usuário para dentro do servidor.',
  codeTitle: 'Requisição e resposta HTTP ilustrativas',
  code: `GET /api/horarios?alunoId=1 HTTP/1.1
Host: cct.exemplo
Accept: application/json

HTTP/1.1 200 OK
Content-Type: application/json

{"alunoId":1,"disciplina":"Programação","sala":"CCT-102","horario":"08:00"}`,
  codeExplanation: 'O trecho mostra duas mensagens HTTP, separadas para estudo. O domínio cct.exemplo é fictício. Esta consulta GET não tem corpo JSON; alunoId está na URL. Uma aplicação pode montar a requisição usando ferramentas como fetch.',
  cautions: ['Uma resposta 404 não significa sempre que a rota inexiste: nesta aula, também pode faltar o horário do aluno. Leia o corpo e o contrato para distinguir os casos.', 'O 503 deste exemplo é uma resposta enviada pelo serviço. Falhas de conexão sem resposta HTTP são outro caso. A API real da plataforma calcula o roteiro em POST /api/http-bridge/simulations; ela não consulta o CCT nem publica a rota ilustrada.'],
  practice: 'Compare o ID 1 com o ID 99 sem alterar a rota. Depois selecione a rota incorreta. Observe que os dois últimos casos retornam 404, mas têm mensagens e motivos diferentes.',
  sources: [['MDN · Métodos HTTP', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods'], ['MDN · Comunicação cliente-servidor', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/First_steps/Client-Server_overview'], ['Spring MVC · Rotas e métodos HTTP', 'https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html']],
};

export const apiBridgeQuiz = [
  { question: 'O que a ponte representa nesta aula?', options: ['A interface de comunicação disponibilizada pelo backend.', 'Uma tabela do banco.', 'O computador do aluno.', 'Uma senha.'], answer: 0, topic: 'API e contrato', study: 'Revise o significado da ponte em Contexto/Objetivo e sua preparação em Teoria.', explanation: 'A ponte é uma analogia para a interface, com rota, operação e formatos combinados.' },
  { question: 'Quem atravessa a ponte durante o atendimento?', options: ['A pessoa entra no servidor.', 'A casa inteira.', 'As mensagens de requisição e resposta.', 'Somente o banco.'], answer: 2, topic: 'Cliente e mensagens', study: 'Observe os envelopes de ida e volta e a posição do estudante.', explanation: 'A pessoa usa uma aplicação cliente; os dados são trocados entre programas.' },
  { question: 'Em GET /api/horarios?alunoId=3, o que GET indica?', options: ['Excluir o aluno.', 'Consultar o recurso.', 'Criar uma turma.', 'Definir o formato JSON.'], answer: 1, topic: 'Métodos HTTP', study: 'Revise Método e rota na aba Teoria.', explanation: 'GET solicita uma consulta e não altera os registros desta aula.' },
  { question: 'Onde está o ID nesta consulta?', options: ['Na cor do sprite.', 'No corpo JSON obrigatório do GET.', 'No status HTTP.', 'No parâmetro alunoId da URL.'], answer: 3, topic: 'Parâmetros', study: 'Compare a URL e os campos da requisição na aba HTTP.', explanation: 'O trecho ?alunoId=3 transporta o parâmetro usado na consulta.' },
  { question: 'Qual é o papel do JSON neste exemplo?', options: ['Definir uma senha.', 'Representar os campos do corpo da resposta.', 'Construir a ponte física.', 'Substituir o método HTTP.'], answer: 1, topic: 'Formatos e cabeçalhos', study: 'Revise JSON e Content-Type em Teoria e na resposta HTTP.', explanation: 'JSON é um formato de dados; o cabeçalho Content-Type identifica esse formato na resposta.' },
  { question: 'O ID 99 usa a rota correta, mas não tem horário cadastrado. O que acontece?', options: ['O aluno é criado automaticamente.', 'A ponte é apagada.', 'O CCT responde 404 explicando a ausência do horário.', 'O cliente sempre recebe 200.'], answer: 2, topic: 'Resultados e erros', study: 'Compare ID 99 e rota incorreta nas abas HTTP e Histórico.', explanation: 'Um recurso ausente pode gerar 404 mesmo quando a rota foi reconhecida.' },
  { question: 'O serviço respondeu 503. Qual interpretação corresponde à aula?', options: ['Há uma resposta de indisponibilidade, e a ponte permanece pronta.', 'Nunca existiu resposta HTTP.', 'A consulta alterou a nota.', 'O aluno recebeu seu horário normalmente.'], answer: 0, topic: 'Indisponibilidade', study: 'Execute serviço de horários indisponível e observe o envelope de retorno.', explanation: 'Este cenário ilustra o serviço respondendo 503; ausência total de conexão é uma situação diferente.' },
  { question: 'Por que a ponte é construída novamente ao executar outro exemplo?', options: ['Toda requisição precisa criar outra API.', 'GET sempre altera a API.', 'JSON destrói a ponte.', 'Para revisar didaticamente a preparação do contrato.'], answer: 3, topic: 'Preparação e atendimento', study: 'Diferencie a preparação do contrato do atendimento de consultas na aba Teoria.', explanation: 'Na aplicação real, um contrato disponível atende várias consultas sem ser reconstruído a cada pedido.' },
];
