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
  ],
  conditionals: [
    {
      question: 'Qual linha pergunta se `idade` é maior ou igual a 18?',
      options: ['`if idade => 18:`', '`if idade >= 18:`', '`if idade = 18:`', '`if "idade >= 18":`'], answer: 1,
      explanation: 'O sinal é `>=`, com o maior antes do igual. Entre aspas, seria só um texto.',
      topic: 'Sinais de comparação', study: 'Reveja "Os sinais de comparação" na Teoria.'
    },
    {
      question: 'O que falta nesta linha? `if creditos >= 1`',
      options: ['Os dois pontos no final', 'As aspas em `creditos`', 'Um ponto final', 'Nada, ela está certa'], answer: 0,
      explanation: 'Toda linha de `if`, `elif` e `else` termina com dois pontos: `if creditos >= 1:`.',
      topic: 'Dois pontos', study: 'Reveja "Dois pontos e recuo" na Teoria.'
    },
    {
      question: 'Como o Python sabe quais linhas pertencem ao `if`?',
      options: ['Pela cor das linhas', 'Pelas aspas', 'Pelo número da linha', 'Pelo recuo, que são os espaços no começo da linha'], answer: 3,
      explanation: 'As linhas com recuo logo abaixo do `if` pertencem a ele. O costume é usar quatro espaços.',
      topic: 'Recuo', study: 'Execute o exemplo de erro da simulação e veja o que muda.'
    },
    {
      question: 'Qual linha pergunta se `cor` é igual a `"azul"`?',
      options: ['`if cor = "azul":`', '`if cor equals "azul":`', '`if cor == "azul":`', '`if cor => "azul":`'], answer: 2,
      explanation: 'Um `=` guarda um valor. Dois, `==`, perguntam se os valores são iguais.',
      topic: 'Guardar ou perguntar', study: 'Reveja "Um igual ou dois?" na Teoria.'
    },
    {
      question: 'O programa guardou `creditos = 0`. Depois vem `if creditos >= 1:` e um `else:`. O que roda?',
      options: ['Só as linhas do `if`', 'As linhas do `if` e do `else`', 'Só as linhas do `else`', 'Nenhuma das duas'], answer: 2,
      explanation: '0 não é maior nem igual a 1, então a resposta é `False`. O programa pula o `if` e roda o `else`.',
      topic: 'Qual caminho roda', study: 'Execute a simulação com 0 créditos e observe a catraca.'
    },
    {
      question: 'Qual destas linhas de `else` está certa?',
      options: ['`else creditos < 1:`', '`else:`', '`else`', '`else = 0:`'], answer: 1,
      explanation: 'O `else` não leva pergunta: ele cobre todos os outros casos. Só precisa dos dois pontos.',
      topic: 'O else', study: 'Reveja "O que é uma condição?" na Teoria.'
    }
  ],
  loops: [
    {
      question: 'Quais números `range(4)` gera?',
      options: ['1, 2, 3, 4', '0, 1, 2, 3, 4', '0, 1, 2, 3', 'Só o 4'], answer: 2,
      explanation: 'Com um número, você diz só o fim. A contagem começa no 0, e o fim não entra.',
      topic: 'range com um número', study: 'Reveja "range com 1, 2 ou 3 números" na Teoria.'
    },
    {
      question: 'Quais números `range(0, 2)` gera?',
      options: ['0 e 1', '0, 1 e 2', '1 e 2', 'Só o 2'], answer: 0,
      explanation: 'Começa no 0 e para antes do 2. São duas voltas: 0 e 1.',
      topic: 'range com dois números', study: 'Execute a simulação com começo 0 e fim 2.'
    },
    {
      question: 'Em `range(0, 10, 3)`, o que o 3 faz?',
      options: ['Repete 3 vezes', 'Pula de 3 em 3: 0, 3, 6, 9', 'Termina no número 3', 'Começa no número 3'], answer: 1,
      explanation: 'O terceiro número é o pulo, e não a quantidade de voltas. Aqui são 4 voltas.',
      topic: 'O pulo do range', study: 'Execute a simulação com três números e veja quem é chamado.'
    },
    {
      question: 'Qual linha repete enquanto `fila` for maior que 0?',
      options: ['`while fila > 0`', '`for fila > 0:`', '`while fila > 0:`', '`while (fila = 0):`'], answer: 2,
      explanation: 'O `while` leva uma condição e termina com dois pontos.',
      topic: 'Escrever um while', study: 'Reveja "while: repetir enquanto for verdade" na Teoria.'
    },
    {
      question: 'Dentro de `while fila > 0:`, o que faz a repetição acabar?',
      options: ['Colocar um `print` no fim', 'Escrever o `while` duas vezes', 'Usar aspas em `fila`', 'Diminuir a fila: `fila = fila - 1`'], answer: 3,
      explanation: 'Sem diminuir a fila, a resposta é sempre `True` e o programa não para.',
      topic: 'Repetição sem fim', study: 'Execute o exemplo de erro "while sem fim".'
    },
    {
      question: 'Depois de `for numero in range(3):`, qual linha roda três vezes?',
      options: ['`print("Oi")`, sem espaços antes', '`    print("Oi")`, com recuo', 'As duas, com ou sem recuo', 'Nenhuma: o `for` não repete `print`'], answer: 1,
      explanation: 'Só as linhas com recuo fazem parte da repetição. As outras rodam uma vez, depois dela.',
      topic: 'Recuo na repetição', study: 'Reveja "Dentro ou fora da repetição" na Teoria.'
    }
  ],
  structures: [
    {
      question: 'Qual linha cria uma lista?',
      options: ['`pecas = ("cabo", "sensor")`', '`pecas = {"cabo": 5}`', '`pecas = ["cabo", "sensor"]`', '`pecas = "cabo, sensor"`'], answer: 2,
      explanation: 'Lista usa colchetes. Com parênteses, seria uma tupla; com chaves e dois pontos, um dicionário.',
      topic: 'Criar uma lista', study: 'Reveja "Qual usar?" na Teoria.'
    },
    {
      question: 'Qual linha coloca `"motor"` no fim da lista `pecas`?',
      options: ['`pecas.append("motor")`', '`append(pecas) = "motor"`', '`pecas["motor"]`', '`pecas = "motor"`'], answer: 0,
      explanation: 'O `append` sempre coloca no fim. Já `pecas = "motor"` trocaria a lista inteira por um texto.',
      topic: 'Colocar um item', study: 'Reveja "Mudar uma lista" na Teoria.'
    },
    {
      question: 'O que acontece neste programa?\n`medidas = (30, 20)\nmedidas[0] = 40`',
      options: ['O 30 vira 40', 'O 40 entra no fim', 'O programa apaga o 20', 'Dá erro: uma tupla não pode mudar'], answer: 3,
      explanation: 'Os parênteses criam uma tupla. Ela pode ser lida, mas não alterada. Para mudar, use uma lista.',
      topic: 'Tupla', study: 'Execute o exemplo de erro "mudar uma tupla".'
    },
    {
      question: 'O que este programa mostra?\n`pecas = ["cabo", "sensor", "placa"]\nprint(pecas[1])`',
      options: ['cabo', 'sensor', 'placa', '1'], answer: 1,
      explanation: 'A contagem começa no 0: cabo é a posição 0 e sensor é a posição 1.',
      topic: 'Posições da lista', study: 'Execute a parte 1 da simulação e compare o número com a prateleira.'
    },
    {
      question: 'O que este programa mostra?\n`estoque = {"cabo": 5}\nestoque["cabo"] = estoque["cabo"] - 2\nprint(estoque["cabo"])`',
      options: ['5', '-2', '3', 'cabo'], answer: 2,
      explanation: 'O programa busca o 5, tira 2 e guarda o 3 no lugar. Depois mostra o valor novo.',
      topic: 'Trocar um valor do dicionário', study: 'Execute a parte 2 da simulação e observe a linha que diminui o estoque.'
    },
    {
      question: 'O que este programa mostra?\n`notas = [8, 5, 7]\nfor nota in notas:\n    if nota >= 7:\n        print(nota)`',
      options: ['8 e 7', '8, 5 e 7', 'Só o 8', 'Só o 5'], answer: 0,
      explanation: 'O `for` passa pelas três notas, mas o `if` só deixa mostrar as que são maiores ou iguais a 7.',
      topic: 'Lista com for e if', study: 'Reveja "Percorrer com for" na Teoria e a aula de condicionais.'
    }
  ],
  functions: [
    {
      question: 'Qual linha começa uma função que recebe dois valores?',
      options: ['`soma(a, b) def:`', '`def soma(a, b):`', '`function soma(a, b)`', '`def soma = a, b`'], answer: 1,
      explanation: 'A ordem é `def`, o nome, os parâmetros entre parênteses e dois-pontos no fim.',
      topic: 'Criar uma função', study: 'Reveja "As partes de uma função" na Teoria.'
    },
    {
      question: 'Qual linha chama a função `media` com 8 e 6 e guarda a resposta em `nota`?',
      options: ['`def nota = media(8, 6)`', '`media = nota(8, 6)`', '`nota = media`', '`nota = media(8, 6)`'], answer: 3,
      explanation: 'Os parênteses com os valores chamam a função, e o sinal de igual guarda em `nota` o que ela devolve.',
      topic: 'Chamar uma função', study: 'Reveja "Criar não é executar" na Teoria.'
    },
    {
      question: 'Dentro da função, qual linha devolve o valor de `total` para quem chamou?',
      options: ['`return total`', '`print(total)`', '`total = return`', '`def total`'], answer: 0,
      explanation: 'O `return` devolve o valor e encerra a função. O `print` só mostra na tela.',
      topic: 'return', study: 'Reveja "return ou print?" na Teoria.'
    },
    {
      question: 'O que este programa mostra?\n`def dobro(n):\n    return n * 2\n\nprint(dobro(4) + 1)`',
      options: ['41', '8', '9', '10'], answer: 2,
      explanation: '`dobro(4)` devolve 8. O programa soma 1 a esse valor e mostra 9.',
      topic: 'Usar o valor devolvido', study: 'Execute a parte 1 da simulação e siga o valor que sai da máquina.'
    },
    {
      question: 'O que este programa mostra?\n`def total(preco, quantidade=2):\n    return preco * quantidade\n\nprint(total(5))\nprint(total(5, 3))`',
      options: ['5 e 15', '10 e 15', '10 e 10', 'Dá erro na primeira chamada'], answer: 1,
      explanation: 'Na primeira chamada, `quantidade` usa o padrão 2: 5 vezes 2 é 10. Na segunda, vale 3: 5 vezes 3 é 15.',
      topic: 'Valor padrão', study: 'Execute a parte 2 da simulação com e sem a nota mínima.'
    },
    {
      question: 'O que este programa mostra?\n`def soma(a, b):\n    print(a + b)\n\nvalor = soma(2, 3)\nprint(valor)`',
      options: ['Só 5', '5 e 5', 'Só None', '5 e None'], answer: 3,
      explanation: 'A função mostra 5, mas não tem `return`. Por isso `valor` recebe `None`, e é isso que o segundo `print` mostra.',
      topic: 'Função sem return', study: 'Execute o exemplo de erro "print no lugar de return".'
    }
  ],
  objects: [
    {
      question: 'Qual linha começa a classe `Robo`?',
      options: ['`def Robo:`', '`Robo = class`', '`class Robo:`', '`object Robo()`'], answer: 2,
      explanation: 'A palavra `class` cria a classe. Depois vêm o nome, com a primeira letra maiúscula, e os dois-pontos.',
      topic: 'Criar uma classe', study: 'Reveja "As partes de uma classe" na Teoria.'
    },
    {
      question: 'Dentro do `__init__`, qual linha guarda o atributo `bateria` no robô que está sendo criado?',
      options: ['`self.bateria = bateria`', '`bateria = self`', '`Robo.bateria()`', '`return bateria`'], answer: 0,
      explanation: '`self` é o próprio robô. Com `self.bateria = bateria`, ele passa a ter essa característica.',
      topic: 'Atributos', study: 'Reveja "Atributos: as características" na Teoria.'
    },
    {
      question: 'O objeto `lia` já existe. Qual linha pede para ela executar o método `trabalhar`?',
      options: ['`trabalhar(lia)`', '`lia.trabalhar()`', '`lia = trabalhar`', '`class lia.trabalhar`'], answer: 1,
      explanation: 'Escreva o objeto, um ponto e o método com parênteses. O ponto diz qual robô vai agir.',
      topic: 'Chamar um método', study: 'Execute a parte 1 da simulação e siga o Beto até o posto.'
    },
    {
      question: 'O que este programa mostra?\n`class Robo:\n    def __init__(self, bateria):\n        self.bateria = bateria\n\na = Robo(50)\nb = Robo(90)\na.bateria = 20\nprint(a.bateria, b.bateria)`',
      options: ['20 90', '20 20', '50 90', '90 20'], answer: 0,
      explanation: 'Cada objeto guarda os próprios atributos. Só a bateria de `a` mudou para 20; a de `b` continua 90.',
      topic: 'Atributos de cada objeto', study: 'Execute a parte 1 e compare as fichas do Beto e da Lia.'
    },
    {
      question: 'O que este programa mostra?\n`class Robo:\n    def __init__(self):\n        self.pecas = 0\n    def montar(self):\n        self.pecas = self.pecas + 2\n\nlia = Robo()\nlia.montar()\nlia.montar()\nprint(lia.pecas)`',
      options: ['0', '2', '4', 'Dá erro, porque falta um valor'], answer: 2,
      explanation: 'O atributo começa em 0, e cada chamada de `montar` soma 2. Depois de duas chamadas, vale 4.',
      topic: 'Método que muda um atributo', study: 'Reveja "Métodos: as ações" na Teoria.'
    },
    {
      question: 'O que este programa mostra?\n`class Robo:\n    def falar(self):\n        return "bip"\n\nclass Cantor(Robo):\n    def falar(self):\n        return "lá lá"\n\nfor robo in [Robo(), Cantor()]:\n    print(robo.falar())`',
      options: ['bip e bip', 'lá lá e lá lá', 'lá lá e bip', 'bip e lá lá'], answer: 3,
      explanation: 'A chamada é a mesma, mas cada objeto usa o método da sua classe. `Cantor` trocou o `falar` que herdou.',
      topic: 'Herança e polimorfismo', study: 'Execute a parte 2 da simulação com outra classe para o Max.'
    }
  ]
};
