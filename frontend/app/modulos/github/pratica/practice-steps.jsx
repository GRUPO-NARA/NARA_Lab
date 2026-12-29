import Link from 'next/link';
import GitTerminal from '../../../git-terminal';

const Run = ({ label, commands }) => <GitTerminal label={label} entries={commands.map(command => ({ command, output: [] }))} />;
const Sheet = ({ name, children }) => <figure className="practice-file"><figcaption>{name}</figcaption><pre>{children}</pre></figure>;
const game = `numero = 7
palpite = 0
while palpite != numero:
    palpite = int(input("De 1 a 10: "))
print("Acertou!")`;

/** Passo a passo da prática. Cada passo abre sozinho, para a tela não mostrar tudo de uma vez. */
export default function PracticeSteps({ code }) {
  const steps = [
    ['Prepare o projeto', <>
      <p>Crie a pasta e entre nela:</p>
      <Run label="Criar a pasta do projeto" commands={['git init jogo', 'cd jogo']} />
      <p>Dentro dela, crie três arquivos no seu editor. O programa pode ser o jogo das aulas ou outro que você fez.</p>
      <div className="practice-files"><Sheet name="README.md">{`# Jogo de adivinhar\n\nAdivinhe um número de 1 a 10.\n\nCódigo: ${code}`}</Sheet><Sheet name=".gitignore">{'__pycache__/\nsenhas.txt'}</Sheet><Sheet name="jogo.py">{game}</Sheet></div>
      <p>O repositório será público. Não coloque senhas nem dados pessoais.</p></>],
    ['Guarde e envie', <>
      <p>Faça dois commits:</p>
      <Run label="Dois primeiros commits" commands={['git add README.md .gitignore', 'git commit -m "Apresenta o projeto"', 'git add jogo.py', 'git commit -m "Cria o jogo"']} />
      <p>No GitHub, clique em <strong>+</strong> e em <strong>New repository</strong>. Escolha <strong>Public</strong> e não marque a opção de criar um README. Depois, envie, com o seu usuário no lugar de <code>seu-usuario</code>:</p>
      <Run label="Enviar para o GitHub" commands={['git remote add origin https://github.com/seu-usuario/jogo.git', 'git branch -M main', 'git push -u origin main']} />
      <p>O terminal pediu para entrar na conta? Veja como na Teoria da <Link href="/modulos/github/enviar-e-baixar">aula 3</Link>.</p></>],
    ['Crie uma issue', <>
      <p>No seu repositório, abra a aba <strong>Issues</strong> e clique em <strong>New issue</strong>. Registre uma melhoria, como “Mostrar quantas tentativas a pessoa fez”.</p>
      <p>Anote o número dela. A primeira costuma ser a <code>#1</code>.</p></>],
    ['Faça a mudança por pull request', <>
      <p>Crie uma branch para a tarefa:</p>
      <Run label="Criar a branch" commands={['git switch -c tentativas']} />
      <p>Agora mude o <code>jogo.py</code>. Para contar as tentativas, some 1 a cada palpite e mostre o total no fim. Teste, guarde e envie:</p>
      <Run label="Testar, guardar e enviar a mudança" commands={['python3 jogo.py', 'git commit -am "Conta as tentativas"', 'git push -u origin tentativas']} />
      <p>No GitHub, clique em <strong>Compare &amp; pull request</strong> e escreva <code>Closes #1</code> na descrição, com o número da sua issue. Leia o que mudou em <strong>Files changed</strong> e faça o merge. Dá para fazer sozinho.</p></>],
    ['Atualize e entregue', <>
      <p>Traga a <code>main</code> para o seu computador e apague a branch:</p>
      <Run label="Atualizar a main" commands={['git switch main', 'git pull', 'git branch -d tentativas']} />
      <p>Copie o endereço da página do repositório, cole em <strong>Sua entrega</strong> e clique em <strong>Conferir</strong>.</p></>]
  ];
  return <section className="practice-steps" aria-labelledby="practice-steps-title">
    <h2 id="practice-steps-title">Passo a passo</h2>
    <p>Você precisa do Git e do Python no computador e de uma conta no GitHub. Falta algo? Veja a Teoria da <Link href="/modulos/github/primeiro-commit">aula 1</Link>.</p>
    <ol>{steps.map(([title, content], index) => <li key={title}><details open={index === 0}><summary><b aria-hidden="true">{index + 1}</b>{title}</summary><div>{content}</div></details></li>)}</ol>
  </section>;
}
