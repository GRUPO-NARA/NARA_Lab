import LogicCode from './logic-code';

const forms = [['Um número', 'range(3)', 'só o fim', '0, 1, 2'], ['Dois números', 'range(1, 4)', 'começo e fim', '1, 2, 3'], ['Três números', 'range(0, 10, 3)', 'começo, fim e pulo', '0, 3, 6, 9']];
const sources = [['Python: comando for e range', 'https://docs.python.org/3/tutorial/controlflow.html'], ['Python: como o range conta', 'https://docs.python.org/3/library/stdtypes.html#ranges'], ['Python: comando while', 'https://docs.python.org/3/reference/compound_stmts.html#the-while-statement']];

/** Teoria da aula 5: for, as três formas do range, while e quando usar cada um. */
export default function LogicLoopsTheory() {
  return <article className="logic-theory is-inline" aria-label="Teoria de repetição">
    <section className="is-6 is-warm"><h2>O que é repetição?</h2><p>Para lavar a louça, você não decora um passo para cada prato. Você repete: <strong>para cada prato da pia</strong>, lave e guarde.</p><p>No programa é igual: você escreve as linhas uma vez, e o computador repete. Cada repetição se chama <strong>volta</strong>.</p></section>
    <section className="is-6"><h2>for: para cada número</h2><LogicCode lines={['for numero in range(3):', '    print("Crachá", numero)']} label="Exemplo de for" /><p className="logic-link">Leia assim: “para cada numero neste intervalo, mostre o crachá”. A cada volta, <code>numero</code> guarda o próximo valor: 0, depois 1, depois 2.</p></section>
    <section><h2>range com 1, 2 ou 3 números</h2><p>O range gera uma sequência de números. Ele aceita <strong>no máximo três</strong>, chamados de parâmetros, sempre nesta ordem: começo, fim e pulo.</p><ul className="logic-users is-three">{forms.map(([title, line, meaning, result]) => <li key={line}><strong>{title}</strong><p><code>{line}</code></p><p>Você diz: {meaning}</p><p>Gera: <code>{result}</code></p></li>)}</ul><p className="logic-link">Sem dizer o começo, ele é 0. Sem dizer o pulo, ele é 1. E <strong>o fim nunca entra</strong>: a contagem para antes dele.</p></section>
    <section><h2>O pulo não é a quantidade de voltas</h2><div className="logic-compare">
      <div><LogicCode lines={['for numero in range(0, 10, 3):', '    print(numero)']} label="Pulo de três em três" /><p>O 3 é a distância entre um número e outro. Mostra 0, 3, 6 e 9: são <strong>quatro</strong> voltas.</p></div>
      <div><LogicCode lines={['for numero in range(3):', '    print(numero)']} label="Repetir três vezes" /><p>Quer repetir três vezes? Use só o fim. Mostra 0, 1 e 2: são <strong>três</strong> voltas.</p></div>
    </div></section>
    <section><h2>while: repetir enquanto for verdade</h2><div className="logic-compare">
      <div><LogicCode lines={['fila = 3', 'while fila > 0:', '    print("Na fila:", fila)', '    fila = fila - 1']} label="Exemplo de while" /><p>Mostra 3, 2 e 1. Quando a fila chega a 0, a resposta é False e a repetição acaba.</p></div>
      <div><p><strong>While</strong> quer dizer “enquanto”. Antes de <strong>cada volta</strong>, ele faz uma pergunta, como o if da aula passada.</p><p>Se a resposta for True, roda as linhas com recuo e volta a perguntar. Se for False, segue em frente. Se já começar em False, não repete nenhuma vez.</p></div>
    </div></section>
    <section className="is-6"><h2>Quando usar cada um?</h2><p><strong>for</strong>: quando você já sabe o que vai percorrer. “Imprima os crachás de 0 a 3.”</p><p><strong>while</strong>: quando depende de uma condição. “Atenda enquanto houver fila.”</p></section>
    <section className="is-6"><h2>Dentro ou fora da repetição</h2><LogicCode lines={['for numero in range(3):', '    print("Crachá", numero)', 'print("Fim")']} label="Linhas dentro e fora do for" /><p className="logic-link">A linha 2 tem recuo e roda três vezes. A linha 3 não tem, então roda uma vez, no fim. Não esqueça os dois pontos na linha 1.</p></section>
    <section className="is-error"><h2>Erro comum: o while que nunca acaba</h2><LogicCode lines={['fila = 3', 'while fila > 0:', '    print("Na fila:", fila)']} label="Exemplo com erro" /><p>Falta diminuir a fila. Ela vale 3 para sempre, a resposta é sempre True, e o programa não para. Para interromper no computador, aperte <strong>Ctrl + C</strong>. Para corrigir, escreva <code>fila = fila - 1</code> dentro do while.</p></section>
    <section className="is-java"><p className="logic-eyebrow">Um passo além</p><h2>Contar para trás</h2><p>O pulo pode ser negativo. Aí a contagem diminui, e o fim continua de fora.</p><LogicCode lines={['for numero in range(3, 0, -1):', '    print(numero)', 'print("Já!")']} label="Contagem regressiva" /><p className="logic-link">Mostra 3, 2, 1 e Já! Não cai no quiz. Já o pulo 0 dá erro: <code>ValueError: range() arg 3 must not be zero</code>.</p></section>
    <footer><details><summary>De onde vieram estas informações</summary><ul>{sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{label} (em inglês)</a></li>)}</ul></details></footer>
  </article>;
}
