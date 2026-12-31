import LogicCode from './logic-code';
import { Run } from './git-theory-parts';

/** Passo a passo de instalação das Teorias: cada Step é um cartão numerado, na ordem em que deve ser feito. */
export const Steps = ({ children }) => <ol className="setup-steps">{children}</ol>;
export const Step = ({ title, children }) => <li><h3>{title}</h3>{children}</li>;
/** O mesmo passo em cada sistema: nome, comando opcional e o que fazer. */
export const Systems = ({ items }) => <ul className="logic-users is-three">{items.map(([name, text, command]) => <li key={name}><strong>{name}</strong><p>{text}</p>{command && <p className="setup-command"><code>{command}</code></p>}</li>)}</ul>;

/** Ativação do ambiente virtual em cada sistema. No Windows, o VS Code abre em PowerShell, que costuma bloquear o script; por isso, o Prompt de Comando. */
const activate = [
  ['Windows (Prompt de Comando)', <>O VS Code abre o <strong>PowerShell</strong>, que costuma bloquear este comando. No painel do terminal, clique na <strong>setinha ao lado do +</strong> e escolha <strong>Command Prompt</strong>. Nele, digite:</>, '.venv\\Scripts\\activate'],
  ['Linux', 'Digite no terminal do VS Code. O source executa o arquivo no terminal que está aberto.', 'source .venv/bin/activate'],
  ['macOS', 'Igual ao Linux.', 'source .venv/bin/activate']
];
export const Activate = () => <><Systems items={activate} /><p>No Windows, se você prefere o <strong>Git Bash</strong> das aulas de GitHub, o comando é <code>source .venv/Scripts/activate</code>.</p></>;

const python = [
  ['Windows', <>Abra <strong>python.org/downloads</strong> e clique no botão amarelo de download. Abra o arquivo baixado e escolha instalar. Depois, abra o terminal e digite <code>python</code>: na primeira vez, ele baixa a versão mais nova.</>],
  ['Linux (Ubuntu, Debian)', 'O Python 3 quase sempre já vem instalado. Este comando garante o que falta. A senha pedida é a do seu computador e não aparece enquanto você digita.', 'sudo apt install python3 python3-venv'],
  ['macOS', <>Abra <strong>python.org/downloads</strong>, baixe o instalador, dê dois cliques nele e siga até o fim. Não apague o Python que já vem no sistema.</>]
];
const terminal = [['Windows', 'Aperte a tecla Windows, digite “terminal” e aperte Enter.'], ['Linux', 'Aperte Ctrl+Alt+T ou procure “terminal” nos aplicativos.'], ['macOS', 'Aperte Command+Espaço, digite “terminal” e aperte Enter.']];
const editor = [['Windows', <>Abra <strong>code.visualstudio.com</strong>, baixe, abra o arquivo e aceite as opções sugeridas.</>], ['Linux (Ubuntu, Debian)', <>No mesmo site, baixe o arquivo <code>.deb</code> e dê dois cliques nele. Se preferir o terminal:</>, 'sudo snap install --classic code'], ['macOS', 'No mesmo site, baixe, abra o arquivo e arraste o Visual Studio Code para a pasta Aplicativos.']];

export const TerminalStep = () => <Step title="Abra o terminal"><p>O terminal é uma janela em que você digita comandos. Vamos usá-lo para conferir se tudo foi instalado.</p><Systems items={terminal} /></Step>;
export const EditorStep = ({ children }) => <Step title="Instale o VS Code, o editor de código"><p>É onde você escreve os programas. É gratuito, colore o código e tem um terminal dentro dele.</p><Systems items={editor} />{children}</Step>;

/** Python e editor, do download ao primeiro programa. Fica na Teoria da primeira aula de Lógica. */
export default function PythonSetup() {
  return <section><h2>Programe no seu computador</h2><p>As simulações rodam aqui no site, sem instalar nada. Para criar seus próprios programas, você precisa de duas ferramentas gratuitas: o <strong>Python</strong>, que executa o código, e um <strong>editor</strong>, onde você escreve. Siga na ordem.</p>
    <Steps>
      <Step title="Baixe e instale o Python"><Systems items={python} /></Step>
      <TerminalStep />
      <Step title="Confira se o Python está instalado"><p>Digite o comando e aperte Enter. O <code>$</code> dos exemplos só marca o começo da linha: não digite. No Windows, use <code>python</code>. No Linux e no macOS, use <code>python3</code>.</p>
        <div className="logic-compare"><div><p><strong>Windows</strong></p><Run command="python --version" output={['Python 3.15.3']} /></div><div><p><strong>Linux e macOS</strong></p><Run command="python3 --version" output={['Python 3.12.3']} /></div></div>
        <p>Apareceu um número que começa com 3? Deu certo. O seu pode ser diferente do nosso.</p></Step>
      <EditorStep />
      <Step title="Instale a extensão Python no editor"><p>No VS Code, clique no ícone de quadradinhos, na barra da esquerda (“Extensions”). Procure por <strong>Python</strong>, escolha a da <strong>Microsoft</strong> e clique em “Install”. Ela mostra os erros enquanto você escreve e acrescenta o botão de executar.</p><p>Quer o editor em português? Instale também a extensão <strong>Portuguese (Brazil) Language Pack</strong>.</p></Step>
      <Step title="Escreva seu primeiro programa"><ol><li>Crie uma pasta, por exemplo <code>meus-programas</code>.</li><li>No VS Code, vá em “File” e “Open Folder” e escolha essa pasta.</li><li>Vá em “File” e “New File” e dê o nome <code>ola.py</code>. O final <code>.py</code> diz que é um programa em Python.</li><li>Escreva a linha abaixo e salve com Ctrl+S (no macOS, Command+S).</li></ol><LogicCode lines={['print("Olá, mundo!")']} label="Conteúdo do arquivo ola.py" /></Step>
      <Step title="Execute"><p>Clique no botão ▷, no canto superior direito do VS Code. Ou abra o terminal do editor, no menu “Terminal” e “New Terminal”, e digite:</p>
        <div className="logic-compare"><div><p><strong>Windows</strong></p><Run command="python ola.py" output={['Olá, mundo!']} /></div><div><p><strong>Linux e macOS</strong></p><Run command="python3 ola.py" output={['Olá, mundo!']} /></div></div>
        <p>Pronto: você já programa no seu computador. Experimente copiar o programa da simulação.</p></Step>
    </Steps>
    <h3>Se algo não funcionar</h3><ul className="logic-users is-three">
      <li><strong>O terminal não encontra o Python</strong><p>Feche e abra o terminal. No Windows, tente <code>py --version</code>. No Linux e no macOS, use <code>python3</code>, com o 3.</p></li>
      <li><strong>“No such file or directory”</strong><p>O terminal está em outra pasta. Entre na certa com <code>cd meus-programas</code> ou use o terminal do VS Code, que já abre nela.</p></li>
      <li><strong>O programa não mudou</strong><p>Você salvou? Um ponto ao lado do nome do arquivo quer dizer que falta salvar.</p></li>
    </ul></section>;
}
