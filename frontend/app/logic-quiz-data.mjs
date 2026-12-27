/** Mini quizzes de sintaxe do módulo Lógica. Fonte editorial: o servidor corrige pelo catálogo exportado. Trechos entre crases aparecem como código. */
export const logicQuizzes = {
  'print-input': [
    {
      question: 'Qual linha mostra a palavra Olá na tela?',
      options: ['`print("Olá")`', '`print(Olá)`', '`print "Olá"`', '`"Olá"(print)`'], answer: 0,
      explanation: 'O texto vai entre aspas, e as aspas vão dentro dos parênteses: `print("Olá")`.',
      topic: 'Aspas e parênteses', study: 'Reveja "print: o programa fala" na Teoria e compare as aspas e os parênteses.'
    },
    {
      question: 'Esta linha dá erro: `print("Olá)`. O que falta?',
      options: ['Fechar as aspas depois de Olá', 'Um ponto final depois de Olá', 'Escrever `input` antes de `print`', 'Trocar Olá por um número'], answer: 0,
      explanation: 'Toda aspa que abre precisa fechar. O correto é `print("Olá")`.',
      topic: 'Aspas e parênteses', study: 'Reveja "print: o programa fala" na Teoria e compare as aspas e os parênteses.'
    },
    {
      question: 'Qual palavra completa a linha para o programa perguntar e esperar a resposta? `nome = ____("Qual é o seu nome? ")`',
      options: ['`print`', '`nome`', '`input`', '`texto`'], answer: 2,
      explanation: '`input` mostra a pergunta e para o programa até a pessoa responder. `print` só mostra a mensagem.',
      topic: 'print ou input', study: 'Execute a simulação outra vez e observe em qual linha o programa para.'
    },
    {
      question: 'Por que `Print("Oi")` dá erro?',
      options: ['Porque Oi é um texto muito curto', 'Porque `print` se escreve com letra minúscula', 'Porque faltou um ponto e vírgula no fim', 'Porque `print` só mostra números'], answer: 1,
      explanation: 'Para o Python, `Print` e `print` são nomes diferentes. O comando que existe é `print`, com letra minúscula.',
      topic: 'Letras maiúsculas e minúsculas', study: 'Reveja o quadro "Detalhes que mudam tudo" na Teoria.'
    },
    {
      question: 'O programa guardou `nome = "Ana"`. O que `print("nome")` mostra?',
      options: ['Ana', '"Ana"', 'Uma mensagem de erro', 'nome'], answer: 3,
      explanation: 'Entre aspas, `"nome"` é só um texto. Para mostrar o que foi guardado, escreva sem aspas: `print(nome)`.',
      topic: 'Texto ou valor guardado', study: 'Na Teoria, compare `print("nome")` com `print(nome)`.'
    },
    {
      question: 'O programa guardou `nome = "Bia"`. O que `print("Olá, " + nome + "!")` mostra?',
      options: ['Olá, nome!', 'Olá, Bia!', 'Olá, + Bia + !', 'Bia'], answer: 1,
      explanation: 'O sinal `+` junta os textos. Como `nome` está sem aspas, o Python usa o que foi guardado: Bia.',
      topic: 'Texto ou valor guardado', study: 'Na Teoria, compare `print("nome")` com `print(nome)`.'
    }
  ],
  variables: [
    {
      question: 'Qual linha guarda um texto?',
      options: ['`cidade = 65`', '`cidade = "São Luís"`', '`"São Luís" = cidade`', '`cidade "São Luís"`'], answer: 1,
      explanation: 'O nome da variável vem antes do `=`, e o texto vai entre aspas depois dele.',
      topic: 'Guardar um valor', study: 'Reveja "O que é uma variável?" na Teoria.'
    },
    {
      question: 'Qual destes nomes de variável o Python aceita?',
      options: ['`minha idade`', '`2idade`', '`minha-idade`', '`minha_idade`'], answer: 3,
      explanation: 'O nome não pode ter espaço nem hífen e não pode começar com número. Para separar palavras, use `_`.',
      topic: 'Nomes de variáveis', study: 'Reveja "Como dar nome a uma variável" na Teoria.'
    },
    {
      question: 'Qual é o tipo de `"18"`, com aspas?',
      options: ['Texto (`str`)', 'Número inteiro (`int`)', 'Número decimal (`float`)', 'Sim ou não (`bool`)'], answer: 0,
      explanation: 'As aspas fazem do valor um texto, mesmo quando dentro delas só há números.',
      topic: 'Tipos', study: 'Reveja "Os quatro tipos desta aula" na Teoria.'
    },
    {
      question: 'Como guardar a altura 1,65 como número decimal?',
      options: ['`altura = 1,65`', '`altura = "1.65"`', '`altura = 1.65`', '`1.65 = altura`'], answer: 2,
      explanation: 'O decimal usa ponto e vai sem aspas. Com vírgula, o Python entende dois valores separados.',
      topic: 'Tipos', study: 'Reveja "Os quatro tipos desta aula" na Teoria.'
    },
    {
      question: 'Qual linha guarda o valor "sim" do tipo `bool`?',
      options: ['`caloura = true`', '`caloura = True`', '`caloura = "True"`', '`caloura = sim`'], answer: 1,
      explanation: '`True` começa com letra maiúscula e vai sem aspas. Com aspas, seria só um texto.',
      topic: 'Letras maiúsculas e aspas', study: 'Reveja o quadro "Detalhes que mudam tudo" na Teoria.'
    },
    {
      question: 'O programa executou `idade = 18` e depois `idade = 20`. O que `print(idade)` mostra?',
      options: ['18', '18 20', '38', '20'], answer: 3,
      explanation: 'A variável guarda um valor por vez. O 20 entrou no lugar do 18.',
      topic: 'Trocar o valor', study: 'Execute a simulação outra vez e observe o armário `idade` na linha 6.'
    }
  ],
  operators: [
    {
      question: 'Qual linha multiplica 3 por 4?',
      options: ['`print(3 x 4)`', '`print(3 . 4)`', '`print(3 * 4)`', '`print("3 * 4")`'], answer: 2,
      explanation: 'O sinal de vezes em Python é o asterisco `*`. Com aspas, `"3 * 4"` seria só um texto.',
      topic: 'Sinais das contas', study: 'Reveja "O que é um operador?" na Teoria.'
    },
    {
      question: 'O que `print(2 + 3 * 4)` mostra?',
      options: ['14', '20', '24', '2 + 3 * 4'], answer: 0,
      explanation: 'A multiplicação vem primeiro: `3 * 4` dá 12. Depois, 2 mais 12 dá 14.',
      topic: 'Ordem das contas', study: 'Reveja "Qual conta vem primeiro?" na Teoria.'
    },
    {
      question: 'Qual linha soma 2 e 3 antes de multiplicar por 4?',
      options: ['`print(2 + 3 * 4)`', '`print((2 + 3) * 4)`', '`print("2 + 3" * 4)`', '`print(2 + (3 * 4))`'], answer: 1,
      explanation: 'O que está entre parênteses é calculado antes: `2 + 3` dá 5, e 5 vezes 4 dá 20.',
      topic: 'Ordem das contas', study: 'Reveja "Mudar a ordem com parênteses" na Teoria.'
    },
    {
      question: 'O que `print(10 / 2)` mostra?',
      options: ['5', '5,0', '10 / 2', '5.0'], answer: 3,
      explanation: 'A barra `/` sempre devolve um número decimal, e o decimal em Python usa ponto: 5.0.',
      topic: 'Divisão', study: 'Reveja o quadro "Detalhes que mudam tudo" na Teoria.'
    },
    {
      question: 'O programa guardou `pago = 50` e `total = 18`. Qual linha guarda o troco?',
      options: ['`pago - total = troco`', '`troco = "pago - total"`', '`troco = pago - total`', '`troco = total - pago`'], answer: 2,
      explanation: 'O nome vem antes do `=`, e a conta vem depois, sem aspas. O troco é o que foi pago menos o total.',
      topic: 'Guardar o resultado', study: 'Execute a simulação outra vez e observe a linha 6.'
    },
    {
      question: 'O que `print("2 + 3")` mostra?',
      options: ['5', '2 + 3', '23', 'Uma mensagem de erro'], answer: 1,
      explanation: 'Entre aspas, `"2 + 3"` é um texto, e texto não é calculado. Sem aspas, `print(2 + 3)` mostra 5.',
      topic: 'Texto ou conta', study: 'Na Teoria, compare a conta com aspas e a conta sem aspas.'
    }
  ]
};
