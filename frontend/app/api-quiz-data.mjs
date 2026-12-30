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
  ]
};
