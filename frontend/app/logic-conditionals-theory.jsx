import LogicCode from './logic-code';

const signs = [['Maior que', '>', '5 > 3', 'True'], ['Menor que', '<', '5 < 3', 'False'], ['Maior ou igual', '>=', '3 >= 3', 'True'], ['Menor ou igual', '<=', '4 <= 3', 'False'], ['Igual', '==', '3 == 3', 'True'], ['Diferente', '!=', '3 != 3', 'False']];
const sources = [['Python: comandos if', 'https://docs.python.org/3/tutorial/controlflow.html'], ['Python: comparações', 'https://docs.python.org/3/library/stdtypes.html'], ['Python: recuo', 'https://docs.python.org/3/reference/lexical_analysis.html']];

/** Teoria da aula 4: condição, comparações, recuo e elif. */
export default function LogicConditionalsTheory() {
  return <article className="logic-theory" aria-label="Teoria de condicionais">
    <section className="is-6 is-warm"><h2>O que é uma condição?</h2><p>É uma <strong>pergunta que só aceita sim ou não</strong>. Você usa condições todo dia: <strong>se</strong> chover, levo guarda-chuva; <strong>senão</strong>, deixo em casa.</p><p>Em Python, se é <strong>if</strong> e senão é <strong>else</strong>. A resposta sim é True, e a resposta não é False.</p></section>
    <section className="is-6"><h2>Só um caminho roda</h2><LogicCode lines={['if creditos >= 1:', '    print("Pode entrar")', 'else:', '    print("Recarregue o cartão")']} label="Exemplo de if e else" /><p className="logic-link">Se a resposta for True, roda a linha do if. Se for False, roda a do else. Nunca as duas. O else é opcional: sem ele, quando a resposta é False, o programa só segue em frente.</p></section>
    <section><h2>Os sinais de comparação</h2><ul className="logic-users is-three">{signs.map(([title, sign, line, result]) => <li key={sign}><strong>{title}</strong><p>Sinal: <code>{sign}</code></p><p><code>{line}</code></p><p>Resposta: <code>{result}</code></p></li>)}</ul></section>
    <section><h2>Um igual ou dois?</h2><div className="logic-compare">
      <div><LogicCode lines={['creditos = 3']} label="Guardar um valor" /><p>Um igual <strong>guarda</strong>: coloque 3 em creditos.</p></div>
      <div><LogicCode lines={['if creditos == 3:', '    print("São três")']} label="Perguntar se é igual" /><p>Dois iguais <strong>perguntam</strong>: creditos é igual a 3?</p></div>
    </div></section>
    <section><h2>Dois pontos e recuo</h2><div className="logic-compare">
      <div><LogicCode lines={['if creditos >= 1:', '    print("Pode entrar")', 'print("Fim")']} label="Linhas dentro e fora do if" /><p>O <strong>recuo</strong> são os espaços no começo da linha. A linha 2 pertence ao if. A linha 3 não tem recuo, então roda sempre. Use quatro espaços.</p></div>
      <div><LogicCode lines={['if creditos >= 1', '    print("Pode entrar")']} label="Faltam os dois pontos" /><p>Dá erro: faltam os <strong>dois pontos</strong> no fim da linha 1.</p><p className="logic-error-line">SyntaxError: expected &apos;:&apos;</p></div>
    </div></section>
    <section className="is-error"><h2>Erro comum: esquecer o recuo</h2><LogicCode lines={['creditos = 3', 'if creditos >= 1:', 'print("Pode entrar")']} label="Exemplo com erro" /><p className="logic-error-line">IndentationError: expected an indented block after &apos;if&apos; statement on line 2</p><p>Em português: “esperava um bloco com recuo depois do if da linha 2”. O Python confere isso antes de começar, então nenhuma linha roda. Para corrigir, coloque quatro espaços antes do print.</p></section>
    <section className="is-java"><p className="logic-eyebrow">Um passo além</p><h2>Três caminhos ou mais, com elif</h2><p>O <strong>elif</strong> quer dizer “senão, se”. O programa testa de cima para baixo e fica com o <strong>primeiro</strong> que der True.</p><LogicCode lines={['if creditos >= 5:', '    print("Cartão cheio")', 'elif creditos >= 1:', '    print("Resta pouco crédito")', 'else:', '    print("Sem crédito")']} label="Exemplo com elif" /><p className="logic-link">Com 3 créditos, a primeira resposta é False e a segunda é True. Mostra: Resta pouco crédito. O elif não cai no quiz.</p></section>
    <footer><details><summary>De onde vieram estas informações</summary><ul>{sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{label} (em inglês)</a></li>)}</ul></details></footer>
  </article>;
}
