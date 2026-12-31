/** Perguntas das aulas de FastAPI: três sobre o código e três de leitura das respostas. */
export const apiQuizzes = {
  first: [
    {
      question: 'Qual linha faz a função logo abaixo responder no endereço `/cursos`?',
      options: ['`app.get = "/cursos"`', '`@app.get("cursos")`', '`@app.get("/cursos")`', '`def get("/cursos"):`'], answer: 2,
      explanation: 'O `@app.get` fica na linha acima da função, e o endereço vai entre aspas, começando com a barra.',
      topic: 'Criar uma rota', study: 'Reveja a etapa em que você completa a linha 5, na parte 1 da simulação.'
    },
    {
      question: 'O servidor está ligado com este código. O que aparece ao abrir `127.0.0.1:8000/turmas`?\n`@app.get("/turmas")\ndef listar():\n    return ["A", "B"]`',
      options: ['`["A","B"]`', '`return ["A", "B"]`', '`{"detail":"Not Found"}`', '`listar()`'], answer: 0,
      explanation: 'A função é executada, e o que ela devolve vira JSON. O navegador recebe os dados, nunca o código.',
      topic: 'Da função à resposta', study: 'Reveja "O caminho de um pedido", na Teoria.'
    },
    {
      question: 'Leia o código. Qual endereço responde com 404?\n`@app.get("/")\ndef inicio():\n    return {"ok": True}\n\n@app.get("/livros")\ndef livros():\n    return ["O Quinze"]\n\ndef autores():\n    return ["Rachel de Queiroz"]`',
      options: ['`/`', '`/livros`', '`/docs`', '`/autores`'], answer: 3,
      explanation: 'A função `autores` existe, mas não tem `@app.get` em cima dela. Sem rota, nenhum endereço chega até ela.',
      topic: 'Função sem rota', study: 'Execute o exemplo de erro "esquecer o @app.get".'
    },
    {
      question: 'O terminal mostrou esta linha. O que aconteceu?\n`"GET /livro HTTP/1.1" 404 Not Found`',
      options: ['O servidor desligou', 'O servidor respondeu que não há rota `/livro`', 'A função de `/livro` tem um erro', 'O navegador não encontrou o servidor'], answer: 1,
      explanation: 'O 404 é uma resposta: o servidor recebeu o pedido, não achou a rota e avisou. Ele continua ligado.',
      topic: 'Ler o código 404', study: 'Reveja a parte 2 da simulação e "Os códigos de resposta", na Teoria.'
    },
    {
      question: 'O navegador mostrou `ERR_CONNECTION_REFUSED` ao abrir sua API. O que conferir primeiro?',
      options: ['Se a lista da função está vazia', 'Se o nome da função está certo', 'Se o servidor está ligado no terminal', 'Se a rota está escrita no plural'], answer: 2,
      explanation: 'Conexão recusada quer dizer que ninguém respondeu. Se faltasse a rota, viria um 404, e não uma falha de conexão.',
      topic: 'Servidor desligado', study: 'Execute o exemplo de erro "servidor desligado".'
    },
    {
      question: 'Uma colega baixou seu projeto e quer saber quais endereços a API tem, sem ler o código. O que ela deve abrir, com o servidor ligado?',
      options: ['`127.0.0.1:8000/docs`', '`127.0.0.1:8000/main.py`', '`127.0.0.1:8000/get`', '`127.0.0.1:8000/404`'], answer: 0,
      explanation: 'O FastAPI cria a página `/docs` sozinho, com todas as rotas e um botão para testar cada uma.',
      topic: 'Documentação automática', study: 'Reveja a última etapa da simulação e "A página /docs", na Teoria.'
    }
  ],
  params: [
    {
      question: 'Você quer que `/alunos/7` mostre só o aluno de número 7. Como deve ser a rota?',
      options: ['`@app.get("/alunos/7")`', '`@app.get("/alunos/{aluno_id}")`', '`@app.get("/alunos?aluno_id")`', '`@app.get("/alunos/aluno_id")`'], answer: 1,
      explanation: 'As chaves marcam o pedaço que muda. Assim, a mesma rota atende `/alunos/7`, `/alunos/8` e todos os outros.',
      topic: 'Parâmetro de caminho', study: 'Reveja o começo da parte 1 da simulação.'
    },
    {
      question: 'Leia o código. O que volta em `/jogos?tipo=corrida`?\n`jogos = [\n    {"nome": "Rota", "tipo": "corrida"},\n    {"nome": "Torre", "tipo": "estratégia"},\n]\n\n@app.get("/jogos")\ndef listar(tipo: str = ""):\n    achados = []\n    for jogo in jogos:\n        if jogo["tipo"] == tipo:\n            achados.append(jogo)\n    return achados`',
      options: ['`{"nome":"Rota","tipo":"corrida"}`', '`[]`', 'Os dois jogos', '`[{"nome":"Rota","tipo":"corrida"}]`'], answer: 3,
      explanation: 'A função devolve a lista `achados`. Mesmo com um item só, ela continua sendo uma lista, entre colchetes.',
      topic: 'Filtrar uma lista', study: 'Reveja a parte 2 da simulação com o autor Rachel.'
    },
    {
      question: 'Leia o código. Por que `/livros/2` responde 422?\n`@app.get("/livros/{livro_id}")\ndef buscar(numero: int):\n    return numero`',
      options: ['O nome nas chaves é diferente do nome na função', 'O número 2 não é um inteiro', 'Falta um valor padrão na rota', 'O endereço precisa de um `?`'], answer: 0,
      explanation: 'O FastAPI liga os dois pelo nome. Como `numero` não está nas chaves, ele o procura depois do `?` e não acha.',
      topic: 'Mesmo nome na rota e na função', study: 'Execute o exemplo de erro "nomes diferentes".'
    },
    {
      question: 'Qual endereço pede os livros de Rachel, no máximo 5?',
      options: ['`/livros?autor=Rachel?limite=5`', '`/livros/autor=Rachel/limite=5`', '`/livros?autor=Rachel&limite=5`', '`/livros&autor=Rachel&limite=5`'], answer: 2,
      explanation: 'O `?` aparece uma vez, depois da rota. Entre um parâmetro e outro, vai o `&`.',
      topic: 'Ler o endereço', study: 'Reveja "Como ler o endereço", na Teoria.'
    },
    {
      question: 'A API respondeu isto. O que você deve corrigir?\n`"loc":["path","livro_id"],\n"msg":"Input should be a valid integer",\n"input":"abc"`',
      options: ['A rota, que não existe', 'O valor `abc`, que deveria ser um número inteiro', 'O servidor, que está desligado', 'A lista de livros, que está vazia'], answer: 1,
      explanation: '`loc` mostra onde está o problema, e `input`, o que chegou. O parâmetro `livro_id` espera um inteiro e recebeu `abc`.',
      topic: 'Ler o erro 422', study: 'Reveja a parte 3 da simulação e "Como ler o 422", na Teoria.'
    },
    {
      question: 'As duas rotas estão nesta ordem. O que acontece em `/livros/novos`?\n`@app.get("/livros/{livro_id}")\ndef buscar(livro_id: int): ...\n\n@app.get("/livros/novos")\ndef novos(): ...`',
      options: ['A segunda função é executada', 'As duas funções são executadas', 'Responde 404, porque a rota não existe', 'Responde 422, porque `novos` não é um inteiro'], answer: 3,
      explanation: 'A primeira rota combina com o endereço, então a segunda nem é conferida. Rotas de endereço fixo devem vir antes.',
      topic: 'Ordem das rotas', study: 'Execute o exemplo de erro "rotas na ordem errada".'
    }
  ],
  body: [
    {
      question: 'Você quer que a API receba um aluno novo, com nome e idade. Qual linha começa a rota?',
      options: ['`@app.get("/alunos/novo")`', '`@app.get("/alunos", status_code=201)`', '`@app.post("/alunos", status_code=201)`', '`@app.post("/alunos?nome&idade")`'], answer: 2,
      explanation: '`POST` envia algo novo, e os dados vão no corpo do pedido. O `201` diz que algo foi criado.',
      topic: 'Rota com POST', study: 'Reveja o começo da parte 1 da simulação.'
    },
    {
      question: 'Leia o modelo. Qual ficha é aceita?\n`class Jogo(BaseModel):\n    nome: str\n    jogadores: int\n    online: bool = False`',
      options: ['`{"nome": "Rota", "jogadores": 4}`', '`{"nome": "Rota", "online": true}`', '`{"nome": "Rota", "jogadores": "quatro"}`', '`{"jogadores": 4, "online": true}`'], answer: 0,
      explanation: '`online` tem valor padrão, então pode faltar. `nome` e `jogadores` são obrigatórios, e `jogadores` precisa ser um inteiro.',
      topic: 'Campos obrigatórios e opcionais', study: 'Reveja "Campos obrigatórios e opcionais", na Teoria.'
    },
    {
      question: 'A API respondeu isto a um envio. O que aconteceu?\n`"type":"missing",\n"loc":["body","autor"],\n"msg":"Field required"`',
      options: ['O autor veio como número', 'O endereço não existe', 'A lista de autores está vazia', 'O campo `autor` não veio no corpo'], answer: 3,
      explanation: '`body` é o corpo do pedido, e `autor` é o campo. `Field required` quer dizer "campo obrigatório".',
      topic: 'Ler o 422 do corpo', study: 'Reveja a parte 2 da simulação e "Como ler o 422 do corpo", na Teoria.'
    },
    {
      question: 'Leia o código. A lista começa vazia, e a ficha `{"nome": "Ana"}` é enviada. O que volta em `GET /alunos` depois disso?\n`@app.get("/alunos")\ndef listar():\n    return alunos\n\n@app.post("/alunos", status_code=201)\ndef cadastrar(aluno: Aluno):\n    novo = {"id": 1, "nome": aluno.nome}\n    return novo`',
      options: ['`[{"id":1,"nome":"Ana"}]`', '`[]`', '`{"id":1,"nome":"Ana"}`', '`null`'], answer: 1,
      explanation: 'Falta o `alunos.append(novo)`. A função devolve o aluno, com 201, mas não o guarda na lista.',
      topic: 'Guardar com append', study: 'Reveja a etapa do `append`, na parte 1 da simulação.'
    },
    {
      question: 'Um aplicativo envia um `POST` para `/livros` e recebe `405 Method Not Allowed`. Qual é a causa mais provável?',
      options: ['O servidor está desligado', 'Falta um campo na ficha', 'A rota `/livros` só existe com `@app.get`', 'O endereço `/livros` não existe'], answer: 2,
      explanation: 'No 405, o endereço existe, mas não aceita aquele método. Se ele não existisse, seria 404.',
      topic: 'Método e endereço', study: 'Execute o exemplo de erro "get no lugar de post".'
    },
    {
      question: 'Leia a função. `livro` segue o modelo `Livro`. O que vai na lacuna?\n`@app.post("/livros", status_code=201)\ndef cadastrar(livro: Livro):\n    novo = {"id": 4, "titulo": ____}\n    livros.append(novo)\n    return novo`',
      options: ['`livro.titulo`', '`livro["titulo"]`', '`Livro.titulo`', '`"titulo"`'], answer: 0,
      explanation: '`livro` é um objeto, e o título é um atributo dele: usa-se o ponto. Os colchetes são dos dicionários.',
      topic: 'Objeto e dicionário', study: 'Reveja "A rota, linha por linha", na Teoria.'
    }
  ]
};
