import LogicCode from './logic-code';

const types = [['Texto', 'str', '"Ana"', 'Palavras e frases. Sempre entre aspas.'], ['Número inteiro', 'int', '18', 'Números sem casas decimais. Sem aspas.'], ['Número decimal', 'float', '1.65', 'Números com casas decimais. Usa ponto, não vírgula.'], ['Sim ou não', 'bool', 'True', 'Só tem dois valores: True (sim) e False (não).']];
const names = [['idade_atual = 18', 'Certo. O sinal _ separa as palavras.'], ['minha idade = 18', 'Dá erro. O nome não pode ter espaço.'], ['2nome = "Ana"', 'Dá erro. O nome não pode começar com número.'], ['Idade = 18', 'Funciona, mas Idade e idade são duas variáveis diferentes.']];
const java = [['Números inteiros', 'byte, short, int e long', 'Mudam no tamanho: o byte vai de -128 a 127, e o long guarda números enormes.'], ['Números decimais', 'float e double', 'O double guarda mais casas decimais.'], ['Uma letra só', 'char', 'Um único caractere, como \'A\'.'], ['Sim ou não', 'boolean', 'Os valores são true e false, com letra minúscula.']];
const sources = [['Python: números e textos', 'https://docs.python.org/3/tutorial/introduction.html'], ['Python: tipos', 'https://docs.python.org/3/library/stdtypes.html'], ['Python: input', 'https://docs.python.org/3/library/functions.html#input'], ['Java: tipos primitivos', 'https://docs.oracle.com/javase/tutorial/java/nutsandbolts/datatypes.html']];

/** Teoria da aula 2: variável, tipos, nomes e a comparação com Java. */
export default function LogicVariablesTheory() {
  return <article className="logic-theory" aria-label="Teoria de variáveis e tipos">
    <section className="is-7 is-warm"><h2>O que é uma variável?</h2><p>Uma variável é um <strong>nome que guarda um valor</strong>. Pense em um armário: a etiqueta é o nome, e o que está dentro é o valor.</p><LogicCode lines={['idade = 18']} label="Exemplo de variável" /><p>O sinal <strong>=</strong> aqui não quer dizer “é igual”. Ele quer dizer <strong>guarde</strong>: guarde 18 em idade.</p></section>
    <section className="is-5"><h2>Usar e trocar</h2><ul><li>Para usar o valor, escreva o nome da variável, sem aspas.</li><li>Usar não apaga: o valor continua guardado.</li><li>Guardar de novo troca o valor antigo pelo novo.</li></ul><LogicCode lines={['idade = 18', 'idade = 19', 'print(idade)']} label="Exemplo de troca de valor" /><p className="logic-link">Mostra 19.</p></section>
    <section><h2>Os quatro tipos desta aula</h2><p>O <strong>tipo</strong> diz que espécie de valor está guardada. Em Python, você não escreve o tipo: ele descobre pelo valor.</p>
      <ul className="logic-users">{types.map(([title, type, value, text]) => <li key={type}><strong>{title}</strong><p><code>{value}</code></p><p>{text}</p><p>Em Python: <code>{type}</code></p></li>)}</ul></section>
    <section><h2>Como dar nome a uma variável</h2><div className="logic-compare">{names.map(([line, text]) => <div key={line}><LogicCode lines={[line]} label="Exemplo de nome" /><p>{text}</p></div>)}</div></section>
    <section><h2>Detalhes que mudam tudo</h2><div className="logic-compare">
      <div><LogicCode lines={['idade = 18']} label="Número" /><p>Sem aspas, é um número inteiro.</p></div>
      <div><LogicCode lines={['idade = "18"']} label="Texto com números" /><p>Com aspas, é um texto, mesmo só com números.</p></div>
      <div><LogicCode lines={['caloura = True']} label="Verdadeiro" /><p><strong>True</strong> e <strong>False</strong> começam com letra maiúscula e vão sem aspas.</p></div>
      <div><LogicCode lines={['idade = input("Sua idade? ")']} label="Resposta do input" /><p>O <strong>input</strong> da aula 1 sempre devolve texto. Se a pessoa digitar 18, idade guarda <strong>&quot;18&quot;</strong>.</p></div>
    </div></section>
    <section className="is-error"><h2>Erro comum: juntar texto com número</h2><p>O sinal <strong>+</strong> junta dois textos. Com um texto e um número, o Python para e avisa:</p><LogicCode lines={['idade = 18', 'print("Idade: " + idade)']} label="Exemplo com erro" /><p className="logic-error-line">TypeError: can only concatenate str (not &quot;int&quot;) to str</p><p>Em português: “só posso juntar texto com texto, não com número inteiro”. Use a vírgula, que aceita tipos diferentes:</p><LogicCode lines={['print("Idade:", idade)']} label="Exemplo corrigido" /></section>
    <section className="is-java"><p className="logic-eyebrow">Curiosidade</p><h2>Em Java, existem mais tipos</h2><p>Java é outra linguagem, a mesma do módulo de Backend. Ela tem <strong>oito tipos básicos</strong>. Onde o Python usa só <strong>int</strong> para números inteiros, o Java oferece quatro opções:</p>
      <ul className="logic-users">{java.map(([title, type, text]) => <li key={type}><strong>{title}</strong><p><code>{type}</code></p><p>{text}</p></li>)}</ul>
      <div className="logic-compare"><div><h3>Em Python</h3><LogicCode lines={['nome = "Ana"', 'idade = 18', 'altura = 1.65', 'caloura = True']} label="Variáveis em Python" /><p>O Python descobre o tipo pelo valor.</p></div>
        <div><h3>Em Java</h3><LogicCode lines={['String nome = "Ana";', 'int idade = 18;', 'double altura = 1.65;', 'boolean caloura = true;']} label="As mesmas variáveis em Java" /><p>Normalmente, você escreve o tipo antes do nome.</p></div></div>
      <p className="logic-link">O texto em Java é String. Ele não entra na conta dos oito, porque é um tipo mais completo, chamado classe. Você não precisa decorar nada disso agora, e não cai no quiz.</p></section>
    <footer><details><summary>De onde vieram estas informações</summary><ul>{sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{label} (em inglês)</a></li>)}</ul></details></footer>
  </article>;
}
