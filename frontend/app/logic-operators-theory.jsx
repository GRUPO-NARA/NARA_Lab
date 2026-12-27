import LogicCode from './logic-code';

const operators = [['Somar', '+', '10 + 8', '18'], ['Subtrair', '-', '50 - 18', '32'], ['Multiplicar', '*', '2 * 5', '10'], ['Dividir', '/', '18 / 2', '9.0']];
const extras = [['//', 'Divisão inteira', '7 // 2', 'Dá 3. Mostra só a parte inteira.'], ['%', 'Resto da divisão', '7 % 2', 'Dá 1. É o que sobra quando 7 é dividido por 2.'], ['**', 'Potência', '5 ** 2', 'Dá 25. É 5 vezes 5.']];
const sources = [['Python: usar como calculadora', 'https://docs.python.org/3/tutorial/introduction.html'], ['Python: operações com números', 'https://docs.python.org/3/library/stdtypes.html'], ['Python: ordem das operações', 'https://docs.python.org/3/reference/expressions.html']];

/** Teoria da aula 3: operadores, ordem das contas e divisão. */
export default function LogicOperatorsTheory() {
  return <article className="logic-theory" aria-label="Teoria de operadores aritméticos">
    <section className="is-warm"><h2>O que é um operador?</h2><p>Um operador é um <strong>sinal que manda o programa fazer uma conta</strong>. É como a tecla de uma calculadora. Alguns sinais são diferentes dos que você usa no caderno.</p>
      <ul className="logic-users">{operators.map(([title, sign, line, result]) => <li key={sign}><strong>{title}</strong><p>Sinal: <code>{sign}</code></p><p><code>{line}</code></p><p>Resultado: <code>{result}</code></p></li>)}</ul></section>
    <section className="is-6"><h2>Qual conta vem primeiro?</h2><p>A mesma regra da escola: <strong>multiplicação e divisão antes de soma e subtração</strong>.</p><LogicCode lines={['total = 2 * 5 + 8']} label="Multiplicação antes da soma" /><p className="logic-link">Primeiro 2 vezes 5, que dá 10. Depois 10 mais 8. Total: 18.</p></section>
    <section className="is-6"><h2>Mudar a ordem com parênteses</h2><p>O que está entre parênteses é calculado antes. O resultado pode mudar bastante:</p><LogicCode lines={['total = 2 * (5 + 8)']} label="Parênteses mudam a ordem" /><p className="logic-link">Primeiro 5 mais 8, que dá 13. Depois 2 vezes 13. Total: 26.</p></section>
    <section><h2>Contas com variáveis</h2><p>Em vez de repetir números, use os nomes. Se o preço mudar, você altera <strong>uma linha</strong>, e todas as contas acompanham.</p><LogicCode lines={['suco = 5', 'total = 2 * suco', 'print("Total:", total)']} label="Conta com variável" /><p className="logic-link">Mostra Total: 10. O lado direito do sinal de igual é calculado primeiro, e só o resultado é guardado.</p></section>
    <section><h2>Detalhes que mudam tudo</h2><div className="logic-compare">
      <div><LogicCode lines={['parte = 18 / 2']} label="Divisão com resultado decimal" /><p>A barra sempre devolve um número decimal: guarda <strong>9.0</strong>, não 9.</p></div>
      <div><LogicCode lines={['total = 2 x 5']} label="Sinal de vezes errado" /><p>Dá erro. A letra x não é sinal de vezes; use <strong>*</strong>.</p></div>
      <div><LogicCode lines={['print("2 + 3")']} label="Conta entre aspas" /><p>Mostra 2 + 3. Entre aspas é texto, e texto não é calculado.</p></div>
      <div><LogicCode lines={['print(2 + 3)']} label="Conta sem aspas" /><p>Mostra 5. Sem aspas, o Python faz a conta.</p></div>
    </div></section>
    <section className="is-error"><h2>Erro comum: dividir por zero</h2><p>Não existe divisão por zero, nem na escola nem no computador. O Python para e avisa:</p><LogicCode lines={['total = 18', 'pessoas = 0', 'print(total / pessoas)']} label="Exemplo com erro" /><p className="logic-error-line">ZeroDivisionError: division by zero</p><p>Em português: “divisão por zero”. Para corrigir, confira o valor que está embaixo da divisão.</p></section>
    <section className="is-java"><p className="logic-eyebrow">Curiosidade</p><h2>Outros três operadores</h2><p>Você não precisa decorar agora, e eles não caem no quiz.</p>
      <ul className="logic-users is-three">{extras.map(([sign, title, line, text]) => <li key={sign}><strong>{title}</strong><p>Sinal: <code>{sign}</code></p><p><code>{line}</code></p><p>{text}</p></li>)}</ul></section>
    <footer><details><summary>De onde vieram estas informações</summary><ul>{sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{label} (em inglês)</a></li>)}</ul></details></footer>
  </article>;
}
