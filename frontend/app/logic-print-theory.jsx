import LogicCode from './logic-code';
import PythonSetup from './setup-steps';

const history = [['1989', 'Guido começa a linguagem nas férias de Natal, na Holanda.'], ['1991', 'Ele publica o Python na internet para outras pessoas usarem.'], ['2000', 'Chega o Python 2, com uma comunidade ajudando a construir.'], ['2008', 'Chega o Python 3, a versão que usamos aqui.']];
const users = [['Instagram', 'O servidor que atende o aplicativo usa Django, uma ferramenta feita em Python.'], ['Netflix', 'Ajuda a treinar as recomendações de filmes e séries.'], ['Nubank', 'Apoia modelos que ajudam a decidir aumentos de limite de crédito.'], ['Telescópio James Webb', 'Prepara as observações do espaço para os cientistas.']];
const sources = [['Python: perguntas gerais', 'https://docs.python.org/3/faq/general.html'], ['Python: histórico', 'https://docs.python.org/3/license.html'], ['Python: downloads', 'https://www.python.org/downloads/'], ['Python no Windows', 'https://docs.python.org/3/using/windows.html'], ['Python no macOS', 'https://docs.python.org/3/using/mac.html'], ['VS Code: Python', 'https://code.visualstudio.com/docs/python/python-tutorial'], ['VS Code no Linux', 'https://code.visualstudio.com/docs/setup/linux'], ['Python 3.0', 'https://www.python.org/download/releases/3.0/'], ['Instagram', 'https://instagram-engineering.com/web-service-efficiency-at-instagram-with-python-4976d078e366'], ['Netflix', 'https://netflixtechblog.com/python-at-netflix-bba45dae649e'], ['Nubank', 'https://building.nubank.com/how-nubank-uses-causality-machine-learning-and-python-to-support-credit-limit-increase-decisions/'], ['James Webb', 'https://jwst-docs.stsci.edu/jwst-science-calibration-pipeline']];

/** Primeira teoria do módulo: apresenta a linguagem antes dos dois comandos da aula e termina com a instalação das ferramentas. */
export default function LogicPrintTheory() {
  return <article className="logic-theory is-inline" aria-label="Teoria de print e input">
    <section className="is-7 is-warm"><h2>O que é Python?</h2><p>Python é uma <strong>linguagem de programação</strong>: um jeito de escrever instruções que o computador consegue seguir.</p><p>Pense em uma receita. Você escreve os passos, em ordem, e alguém executa. Em Python, o computador é quem executa, uma linha por vez, de cima para baixo.</p></section>
    <section className="is-5"><h2>Por que começar por ela?</h2><ul><li>O código é curto e lembra frases simples.</li><li>É gratuita e funciona em Windows, Linux e macOS.</li><li>Serve para sites, dados, robótica e inteligência artificial.</li></ul></section>
    <section><h2>Uma história curta</h2><p>O nome não vem da cobra. O criador, o holandês <strong>Guido van Rossum</strong>, lia roteiros do grupo de humor britânico <strong>Monty Python</strong> e queria um nome curto e misterioso.</p>
      <ol className="logic-history">{history.map(([year, text]) => <li key={year}><strong>{year}</strong><p>{text}</p></li>)}</ol></section>
    <section><h2>Quem usa Python?</h2><ul className="logic-users">{users.map(([name, text]) => <li key={name}><strong>{name}</strong><p>{text}</p></li>)}</ul></section>
    <section className="is-6"><h2>print: o programa fala</h2><p><strong>print</strong> mostra uma mensagem na tela. O texto vai <strong>entre aspas</strong>, dentro dos parênteses.</p><LogicCode lines={['print("Bem-vindo ao NARA!")']} label="Exemplo de print" /><p className="logic-link">Na recepção, é o painel da parede.</p></section>
    <section className="is-6"><h2>input: o programa escuta</h2><p><strong>input</strong> faz uma pergunta e <strong>espera</strong> você responder. A resposta fica guardada em <strong>nome</strong>.</p><LogicCode lines={['nome = input("Qual é o seu nome? ")']} label="Exemplo de input" /><p className="logic-link">Na recepção, é o momento em que tudo para até você responder.</p></section>
    <section><h2>Detalhes que mudam tudo</h2><div className="logic-compare">
      <div><LogicCode lines={['print("nome")']} label="Exemplo com aspas" /><p>Com aspas, é um texto. Mostra <strong>nome</strong>.</p></div>
      <div><LogicCode lines={['print(nome)']} label="Exemplo sem aspas" /><p>Sem aspas, mostra o que foi guardado. Se for Ana, mostra <strong>Ana</strong>.</p></div>
      <div><LogicCode lines={['print("Olá, " + nome + "!")']} label="Exemplo com o sinal de mais" /><p>O sinal <strong>+</strong> junta os textos. Mostra <strong>Olá, Ana!</strong></p></div>
      <div><LogicCode lines={['Print("Oi")']} label="Exemplo com letra maiúscula" /><p>Dá erro. O comando é <strong>print</strong>, com letra minúscula.</p></div>
    </div></section>
    <section className="is-error"><h2>Erro comum: esquecer as aspas</h2><p>Sem aspas, o Python acha que <strong>Olá</strong> é algo que você guardou antes. Como não encontra, ele avisa:</p><LogicCode lines={['print(Olá)']} label="Exemplo com erro" /><p className="logic-error-line">NameError: name &apos;Olá&apos; is not defined</p><p className="logic-link">Em português: “o nome Olá não foi definido”. A mensagem diz o que procurar.</p></section>
    <PythonSetup />
    <footer><details><summary>De onde vieram estas informações</summary><ul>{sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{label} (em inglês)</a></li>)}</ul></details></footer>
  </article>;
}
