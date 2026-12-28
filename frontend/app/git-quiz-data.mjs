/** Perguntas das aulas de GitHub: três sobre comandos e três de leitura do terminal. */
export const gitQuizzes = {
  commit: [
    {
      question: 'Você criou uma pasta para um projeto novo. Qual comando faz o Git começar a cuidar dela?',
      options: ['`git start`', '`git init`', '`git commit`', '`git status`'], answer: 1,
      explanation: '`git init` transforma a pasta em um repositório. Ele é usado uma única vez em cada projeto.',
      topic: 'Criar um repositório', study: 'Reveja `git init` em "Cada comando desta aula", na Teoria.'
    },
    {
      question: 'Qual comando prepara só o arquivo `jogo.py` para o próximo commit?',
      options: ['`git add .`', '`git log jogo.py`', '`git commit jogo.py`', '`git add jogo.py`'], answer: 3,
      explanation: '`git add` com o nome do arquivo prepara só ele. Com o ponto, entraria tudo o que está na pasta.',
      topic: 'Preparar arquivos', study: 'Execute a parte 1 com `jogo.py` e depois com o ponto.'
    },
    {
      question: 'Qual linha faz um commit com a mensagem "Corrige a pontuação"?',
      options: ['`git commit -m "Corrige a pontuação"`', '`git add "Corrige a pontuação"`', '`git commit Corrige a pontuação`', '`git log -m "Corrige a pontuação"`'], answer: 0,
      explanation: 'O `-m` vem de "message", mensagem em inglês. O texto fica entre aspas logo depois dele.',
      topic: 'Fazer um commit', study: 'Reveja `git commit -m` em "Cada comando desta aula", na Teoria.'
    },
    {
      question: 'O `git status` mostrou isto. O que acontece se você fizer um commit agora?\n`Changes to be committed:\n        new file:   README.md\n\nUntracked files:\n        jogo.py`',
      options: ['Os dois arquivos entram', 'Só `jogo.py` entra', 'Só `README.md` entra', 'Nenhum arquivo entra'], answer: 2,
      explanation: '"Changes to be committed" lista o que está preparado. `jogo.py` está em "Untracked files": o Git ainda não o acompanha.',
      topic: 'Ler o git status', study: 'Reveja a etapa do segundo `git status`, na parte 1 da simulação.'
    },
    {
      question: 'Você fez um commit de `jogo.py`. Depois, mudou o arquivo e salvou, mas não digitou nenhum comando. O que está no histórico?',
      options: ['A versão antiga do arquivo', 'A versão nova do arquivo', 'As duas versões do arquivo', 'Nada, porque o arquivo mudou'], answer: 0,
      explanation: 'Salvar o arquivo não cria commit. A versão nova só entra no histórico depois de `git add` e `git commit`.',
      topic: 'Salvar não é fazer commit', study: 'Execute a parte 2 e veja o arquivo com o aviso "mudou".'
    },
    {
      question: 'Leia o histórico. Qual commit foi feito primeiro?\n`git log --oneline\nb4ce1d7 Limita os palpites\n7c1f0a2 Primeira versão do jogo`',
      options: ['`b4ce1d7`, porque está em cima', '`7c1f0a2`, porque está embaixo', 'Os dois foram feitos juntos', 'O histórico não mostra a ordem'], answer: 1,
      explanation: '`git log` começa pelo commit mais novo. Por isso, o primeiro de todos fica na última linha.',
      topic: 'Ler o histórico', study: 'Reveja a última etapa da parte 2 da simulação.'
    }
  ],
  history: [
    {
      question: 'Você mudou `jogo.py` e salvou, mas não lembra o que mudou. Qual comando mostra as linhas, antes do commit?',
      options: ['`git log`', '`git restore jogo.py`', '`git diff`', '`git init`'], answer: 2,
      explanation: '`git diff` compara a pasta com a última versão e mostra as linhas que mudaram. Ele só mostra: não altera nada.',
      topic: 'Comparar versões', study: 'Reveja a etapa do `git diff`, na parte 1 da simulação.'
    },
    {
      question: 'Você quer descartar a mudança de `jogo.py`, que ainda não foi preparada nem entrou em um commit. Qual comando usar?',
      options: ['`git restore jogo.py`', '`git revert jogo.py`', '`git add jogo.py`', '`git diff jogo.py`'], answer: 0,
      explanation: '`git restore` traz de volta a versão guardada. A mudança descartada não pode ser recuperada pelo Git.',
      topic: 'Descartar uma mudança', study: 'Reveja "Qual comando usar?", na Teoria.'
    },
    {
      question: 'Qual linha do `.gitignore` deixa de fora todos os arquivos novos que terminam em `.txt`?',
      options: ['`txt`', '`git ignore txt`', '`.txt`', '`*.txt`'], answer: 3,
      explanation: 'O `*` vale por qualquer nome. Assim, `*.txt` alcança `senhas.txt`, `notas.txt` e outros com o mesmo final.',
      topic: 'Escrever o .gitignore', study: 'Execute a parte 1 com `*.txt` e compare com `senhas.txt`.'
    },
    {
      question: 'Leia a resposta do `git diff`. O que aconteceu com o arquivo?\n`-limite = 10\n+limite = 5`',
      options: ['O limite passou de 5 para 10', 'O limite passou de 10 para 5', 'As duas linhas foram apagadas', 'O arquivo ganhou duas linhas'], answer: 1,
      explanation: 'A linha com `-` é a versão antiga, e a linha com `+` é a nova. Uma linha alterada aparece nas duas formas.',
      topic: 'Ler o git diff', study: 'Reveja "Como ler o git diff", na Teoria.'
    },
    {
      question: 'O histórico tem três commits. Quantos aparecem depois deste comando?\n`git revert --no-edit b4ce1d7`',
      options: ['Dois, porque um foi apagado', 'Três, porque nada muda', 'Quatro, porque entra um novo', 'Nenhum, porque o histórico recomeça'], answer: 2,
      explanation: '`git revert` cria um commit novo, que faz o contrário do escolhido. Os três anteriores continuam no histórico.',
      topic: 'Desfazer um commit', study: 'Reveja a parte 2 da simulação até a última etapa.'
    },
    {
      question: 'O arquivo `senhas.txt` está escrito no `.gitignore`, mas o `git status` mostra isto. Por quê?\n`Changes not staged for commit:\n        modified:   senhas.txt`',
      options: ['Ele já tinha entrado em um commit', 'O `.gitignore` só funciona no GitHub', 'Faltou usar `git init` de novo', 'O nome deveria estar entre aspas'], answer: 0,
      explanation: 'O `.gitignore` só vale para arquivos que o Git ainda não acompanha. Este já é acompanhado: é preciso usar `git rm --cached` e trocar a senha.',
      topic: 'Ignorar tarde demais', study: 'Abra o exemplo de erro do `.gitignore` tarde demais.'
    }
  ]
};
