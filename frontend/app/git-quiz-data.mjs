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
  ],
  remote: [
    {
      question: 'Você fez dois commits e quer que apareçam no GitHub. O endereço já está cadastrado, e o primeiro envio já foi feito. Qual comando usar?',
      options: ['`git push`', '`git commit`', '`git fetch`', '`git clone`'], answer: 0,
      explanation: 'O commit guarda no seu computador, e o `git push` envia. Ele leva de uma vez todos os commits que faltam.',
      topic: 'Enviar commits', study: 'Reveja a parte 1 da simulação com 2 commits.'
    },
    {
      question: 'Você entrou na equipe hoje e não tem o projeto no computador. Qual comando traz tudo, com o histórico?',
      options: ['`git pull`', '`git remote -v`', '`git init`', '`git clone` e o endereço'], answer: 3,
      explanation: '`git clone` cria a pasta com os arquivos, todos os commits e o endereço `origin` já cadastrado. O `git pull` só funciona dentro de um projeto que você já tem.',
      topic: 'Receber um projeto', study: 'Reveja a etapa do `git clone`, na parte 1.'
    },
    {
      question: 'Seu colega enviou uma novidade. Qual comando baixa e já atualiza os arquivos da sua pasta?',
      options: ['`git fetch`', '`git pull`', '`git push`', '`git status`'], answer: 1,
      explanation: '`git pull` faz as duas coisas. O `git fetch` só baixa: a sua pasta continua igual até você usar o `git pull`.',
      topic: 'Diferença entre fetch e pull', study: 'Reveja a parte 2 com `git fetch` e depois com `git pull`.'
    },
    {
      question: 'O que esta resposta do `git status` quer dizer?\n`Your branch is ahead of \'origin/main\' by 2 commits.`',
      options: ['Faltam 2 commits do colega na sua pasta', 'O GitHub recusou 2 commits', 'Você tem 2 commits que ainda não enviou', 'Dois arquivos ainda não têm commit'], answer: 2,
      explanation: '`ahead` quer dizer à frente: você tem 2 commits que o GitHub ainda não recebeu. Use `git push`. Se fosse `behind`, você estaria atrás.',
      topic: 'Ler ahead e behind', study: 'Reveja "O que o git status diz sobre o GitHub", na Teoria.'
    },
    {
      question: 'O `git push` respondeu isto. O que fazer primeiro?\n`! [rejected]        main -> main (fetch first)`',
      options: ['Baixar a novidade com `git pull`', 'Apagar a pasta e começar de novo', 'Usar `git remote add` outra vez', 'Trocar a senha do GitHub'], answer: 0,
      explanation: 'O GitHub tem um commit que você ainda não tem. Baixe com `git pull` e depois repita o `git push`.',
      topic: 'Envio recusado', study: 'Reveja a parte 2 escolhendo `git push`.'
    },
    {
      question: 'Você mudou `jogo.py`, salvou e usou `git push`. A mudança não apareceu no GitHub. Por quê?\n`Everything up-to-date`',
      options: ['O GitHub demora um dia para mostrar', 'Faltou usar `git clone` antes', 'O arquivo é grande demais', 'Faltou fazer o commit da mudança'], answer: 3,
      explanation: 'O `git push` só leva commits. Sem commit novo, não há nada para enviar. Use `git add`, `git commit` e então `git push`.',
      topic: 'Diferença entre commit e push', study: 'Execute a parte 1 com 0 commits e leia a resposta.'
    }
  ],
  branches: [
    {
      question: 'Você quer testar uma ideia sem mexer na `main`. Qual comando cria a branch `placar` e já leva você para ela?',
      options: ['`git branch placar`', '`git switch placar`', '`git switch -c placar`', '`git merge placar`'], answer: 2,
      explanation: 'O `-c` vem de “create”: cria e já entra. `git branch placar` cria, mas você continua onde estava.',
      topic: 'Criar uma branch', study: 'Reveja a etapa do `git switch -c`, na parte 1.'
    },
    {
      question: 'O trabalho da branch `placar` ficou pronto. Quais comandos levam esse trabalho para a `main`?',
      options: ['`git switch main` e `git merge placar`', '`git switch placar` e `git merge main`', '`git branch -d placar`', '`git switch main` e `git add placar`'], answer: 0,
      explanation: 'Vá primeiro para quem recebe, a `main`. O nome depois de `git merge` diz de onde vem o trabalho.',
      topic: 'Juntar branches', study: 'Leia `git merge`, em Cada comando desta aula.'
    },
    {
      question: 'Você arrumou o arquivo do conflito, apagou as marcas e salvou. O que falta?',
      options: ['Nada: o Git percebe sozinho', '`git add` no arquivo e `git commit`', '`git merge --abort`', '`git switch` para a outra branch'], answer: 1,
      explanation: 'O `git add` avisa que o arquivo está resolvido, e o `git commit` conclui a união. `git merge --abort` desistiria de tudo.',
      topic: 'Concluir um conflito', study: 'Reveja o fim da parte 2 da simulação.'
    },
    {
      question: 'O que esta resposta do `git merge` quer dizer? `CONFLICT (content): Merge conflict in jogo.py`',
      options: ['O jogo.py foi apagado', 'O Git escolheu a versão mais nova', 'O repositório estragou', 'As duas branches mudaram o mesmo trecho, e você precisa decidir'], answer: 3,
      explanation: 'O Git não escolhe por você. Ele escreve as duas versões no arquivo e espera a sua decisão. Nada foi perdido.',
      topic: 'Reconhecer um conflito', study: 'Leia “O que é um conflito?” na Teoria.'
    },
    {
      question: 'Você está na `main`, e o arquivo tem um conflito. O que fica entre `<<<<<<< HEAD` e `=======`?',
      options: ['A versão que está chegando da outra branch', 'A versão da `main`, onde você está', 'O texto que vai ser apagado', 'A mensagem de erro do Python'], answer: 1,
      explanation: '`HEAD` é onde você está. A versão que chega fica embaixo, entre `=======` e `>>>>>>>`.',
      topic: 'Ler as marcas', study: 'Leia “Como ler as marcas” na Teoria.'
    },
    {
      question: 'O `git merge dicas` respondeu isto. O que aconteceu? `Fast-forward`',
      options: ['Nasceu um commit de união', 'O merge foi recusado', 'A `main` estava parada e só avançou até o commit de `dicas`', 'A branch `dicas` foi apagada'], answer: 2,
      explanation: 'Sem commits novos na `main`, não há o que combinar: ela só avança. O commit de união nasce quando os dois lados andaram.',
      topic: 'Ler o git merge', study: 'Refaça a parte 1 escolhendo “nada mudou”.'
    }
  ],
  pull: [
    {
      question: 'Você quer que a issue 7 feche sozinha quando o pull request for unido à `main`. O que escreve na descrição?',
      options: ['`Issue 7`', '`Ajuda na tarefa #7`', '`Closes #7`', '`Fecha #7`'], answer: 2,
      explanation: 'O GitHub reconhece palavras em inglês, como `Closes`, `Fixes` e `Resolves`. Só `#7` cria um link, mas não fecha.',
      topic: 'Ligar issue e pull request', study: 'Leia “Como ligar a issue ao pull request” na Teoria.'
    },
    {
      question: 'O colega marcou Request changes no seu pull request. Qual é o melhor caminho?',
      options: ['Corrigir na mesma branch, com `git commit` e `git push`', 'Abrir outro pull request com a correção', 'Apagar a branch e começar de novo', 'Fazer a correção direto na `main`'], answer: 0,
      explanation: 'O pull request acompanha a branch: a correção aparece nele, junto da conversa. Em outro, a revisão ficaria para trás.',
      topic: 'Responder à revisão', study: 'Reveja a parte 2 da simulação.'
    },
    {
      question: 'O pull request foi unido no GitHub. Como a mudança chega à `main` do seu computador?',
      options: ['Ela chega sozinha', '`git push`', '`git branch -d` na branch unida', '`git switch main` e `git pull`'], answer: 3,
      explanation: 'O merge aconteceu no GitHub. O seu computador só recebe a novidade com o `git pull`.',
      topic: 'Atualizar a main', study: 'Leia `git pull`, em Cada comando desta aula.'
    },
    {
      question: 'Qual destes títulos de issue ajuda mais quem vai resolver?',
      options: ['`Não funciona`', '`Jogo aceita números maiores que 10`', '`URGENTE!!!`', '`Erro no código`'], answer: 1,
      explanation: 'O título diz o problema sozinho. Na descrição, conte o que aconteceu, o que você esperava e como repetir.',
      topic: 'Escrever uma issue', study: 'Leia “A mesma issue, escrita de dois jeitos” na Teoria.'
    },
    {
      question: 'O terminal respondeu isto ao `git push -u origin placar`. O que aconteceu? `error: src refspec placar does not match any`',
      options: ['A internet caiu', 'O colega recusou o envio', 'A branch `placar` não existe no seu computador', 'O pull request tem um conflito'], answer: 2,
      explanation: 'O Git não achou uma branch com esse nome. Talvez falte criar, com `git switch -c placar`, ou o nome esteja errado.',
      topic: 'Ler o git push', study: 'Veja o exemplo de erro “commit direto na main”.'
    },
    {
      question: 'Na lista de linhas mudadas, em Files changed, o que quer dizer esta linha? `+ tentativas = 0`',
      options: ['Ela entra na `main` se o pull request for unido', 'Ela já está na `main`', 'Ela será apagada', 'Ela tem um erro'], answer: 0,
      explanation: 'O sinal de mais marca as linhas que o pull request acrescenta. O de menos marca as que saem.',
      topic: 'Ler as linhas mudadas', study: 'Reveja a página do pull request na simulação.'
    }
  ]
};
