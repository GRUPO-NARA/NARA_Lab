import LogicCode from './logic-code';
import ApiBrowser from './api-browser';
import { Run } from './git-theory-parts';
import { Activate, Step, Steps } from './setup-steps';

const reasons = { 200: 'OK', 201: 'Created', 405: 'Method Not Allowed', 422: 'Unprocessable Entity', 500: 'Internal Server Error' };
const page = (address, status, body) => ({ kind: 'JSON', address: `127.0.0.1:8000${address}`, status, reason: reasons[status], body });
const got = (path, body) => ({ browser: page(path, 200, body) });
const sent = (form, status, body, problem = null) => ({ request: { method: 'POST', path: '/livros', body: form, problem }, browser: page('/docs', status, body) });
const secas = '{"titulo": "Vidas Secas", "autor": "Graciliano", "ano": 1938}', star = '{"titulo": "A Hora da Estrela", "autor": "Clarice"}';
const saved = '{"id":4,"titulo":"Vidas Secas","autor":"Graciliano","ano":1938}';
const shelf = '{"id":1,"titulo":"Dom Casmurro","autor":"Machado","ano":1899},{"id":2,"titulo":"O Quinze","autor":"Rachel","ano":1930},{"id":3,"titulo":"Quincas Borba","autor":"Machado","ano":1891}';
const invalidYear = '{"detail":[{"type":"int_parsing","loc":["body","ano"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"mil"}]}';
const missingYear = '{"detail":[{"type":"missing","loc":["body","ano"],"msg":"Field required","input":{"titulo":"A Hora da Estrela","autor":"Clarice"}}]}';
const twoErrors = '{"detail":[{"type":"missing","loc":["body","titulo"],"msg":"Field required","input":{"autor":"Jorge","ano":"mil"}},{"type":"int_parsing","loc":["body","ano"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"mil"}]}';
const daily = [['Criar uma conta', 'Nome, e-mail e senha vão no corpo do pedido.'], ['Comentar em uma foto', 'O texto do comentário é o dado novo.'], ['Fazer uma compra', 'Os itens e o endereço de entrega seguem juntos.'], ['Mandar uma mensagem', 'O aplicativo envia o texto, e o servidor guarda.']];
const places = [
  ['Caminho', '/livros/2', 'Dizer qual item você quer', '"/livros/{livro_id}"'],
  ['Consulta', '/livros?autor=Rachel', 'Filtrar ou limitar uma lista', 'autor: str = ""'],
  ['Corpo', 'não aparece no endereço', 'Enviar dados novos, com vários campos', 'livro: Livro']
];
const model = ['from pydantic import BaseModel', '', 'class Livro(BaseModel):', '    titulo: str', '    autor: str', '    ano: int'];
const modelLines = [
  ['from pydantic import BaseModel', 'O Pydantic é uma ferramenta que confere dados. Ele já foi instalado junto com o FastAPI.'],
  ['class Livro(BaseModel):', 'Cria a classe Livro. Os parênteses são a herança da aula 8 de Lógica: Livro recebe tudo o que o BaseModel sabe fazer, inclusive conferir.'],
  ['titulo: str', 'Um campo obrigatório, do tipo texto. Não é preciso escrever o __init__: o BaseModel já faz isso.'],
  ['ano: int', 'Um campo obrigatório, que precisa ser um número inteiro.']
];
const route = ['@app.post("/livros", status_code=201)', 'def cadastrar_livro(livro: Livro):', '    novo = {"id": len(livros) + 1, "titulo": livro.titulo,', '            "autor": livro.autor, "ano": livro.ano}', '    livros.append(novo)', '    return novo'];
const routeLines = [
  ['@app.post("/livros"', 'Esta função atende aos pedidos POST em /livros. O endereço é o mesmo da lista; o que muda é o método.'],
  ['status_code=201', 'O código da resposta quando dá certo. Sem isso, seria 200.'],
  ['livro: Livro', 'livro, com minúscula, é o nome do parâmetro. Livro, com maiúscula, é o modelo. O FastAPI lê o corpo, confere e entrega um objeto pronto.'],
  ['len(livros) + 1', 'A quantidade de livros mais um. Com três livros, o próximo id é 4.'],
  ['livro.titulo', 'Um atributo do objeto, com ponto. É diferente do dicionário, que usa colchetes: novo["titulo"].'],
  ['livros.append(novo)', 'Guarda o livro no fim da lista. Sem esta linha, a API responde 201, mas nada fica guardado.'],
  ['return novo', 'Devolve o livro cadastrado. É assim que quem enviou descobre o id.']
];
const jsonRules = [['Aspas duplas', '{"titulo": "Iracema"}', "{'titulo': 'Iracema'}"], ['Sem vírgula no fim', '{"ano": 1865}', '{"ano": 1865,}'], ['Número sem aspas', '{"ano": 1865}', '{"ano": "mil"}'], ['Verdadeiro e falso', 'true e false', 'True e False'], ['Vazio', 'null', 'None']];
const fields = [['Obrigatório', 'ano: int', 'Sem ele, a resposta é 422, com Field required.'], ['Opcional, texto', 'editora: str = ""', 'Se não vier, vale o texto vazio.'], ['Opcional, número', 'ano: int = 0', 'Se não vier, vale 0. Se vier, precisa ser um inteiro.']];
const surprises = [
  ['Campo a mais', '"cor": "azul"', 'É ignorado, sem aviso. O livro entra sem a cor.'], ['Número entre aspas', '"ano": "1865"', 'É aceito: o texto é convertido para o número 1865.'], ['Número com casas', '"ano": 19.5', '422. Um inteiro não tem casas decimais.'],
  ['Número no lugar de texto', '"titulo": 123', '422. Número não vira texto sozinho.'], ['Texto vazio', '"titulo": ""', 'É aceito. O tipo está certo; o modelo não sabe que um título vazio não faz sentido.'], ['Nome com maiúscula', '"Titulo": "Iracema"', '422. Para a API, falta o campo titulo.']
];
const parts = [['loc', 'Onde está o problema. body é o corpo, e depois vem o campo. Na aula 2, aqui aparecia path ou query.'], ['msg', 'A explicação, em inglês. Field required: campo obrigatório.'], ['type', 'missing: faltou. int_parsing: não virou inteiro. json_invalid: o texto não é um JSON.'], ['input', 'O que chegou. Quando falta um campo, mostra a ficha inteira.']];
const verbs = [['Serve para', 'Buscar', 'Enviar algo novo'], ['Muda os dados?', 'Não', 'Sim'], ['Onde vão os dados', 'No endereço', 'No corpo do pedido'], ['Repetir o pedido', 'Traz a mesma resposta', 'Cadastra de novo: dois cliques, dois livros'], ['Pela barra do navegador', 'Sim', 'Não'], ['Sucesso mais comum', '200 OK', '201 Created'], ['No FastAPI', '@app.get', '@app.post']];
const codes = [['200 OK', 'Deu certo.', 'Buscar a lista'], ['201 Created', 'Deu certo, e algo novo foi criado.', 'Cadastrar um livro'], ['405 Method Not Allowed', 'O endereço existe, mas não aceita este método.', 'POST em uma rota que só tem GET'], ['422 Unprocessable Entity', 'O pedido chegou, mas os dados não servem.', 'Ficha sem o ano']];
const full = ['from fastapi import FastAPI', 'from pydantic import BaseModel', '', 'app = FastAPI()', '', 'livros = [', '    {"id": 1, "titulo": "Dom Casmurro", "autor": "Machado", "ano": 1899},', '    {"id": 2, "titulo": "O Quinze", "autor": "Rachel", "ano": 1930},', '    {"id": 3, "titulo": "Quincas Borba", "autor": "Machado", "ano": 1891},', ']', '', ...model.slice(2), '',
  '@app.get("/livros/{livro_id}")', 'def buscar_livro(livro_id: int):', '    for livro in livros:', '        if livro["id"] == livro_id:', '            return livro', '',
  '@app.get("/livros")', 'def listar_livros(autor: str = ""):', '    if autor == "":', '        return livros', '    achados = []', '    for livro in livros:', '        if livro["autor"] == autor:', '            achados.append(livro)', '    return achados', '', ...route];
const words = [['Corpo do pedido', 'Os dados que vão junto com o pedido, fora do endereço. Em inglês, request body.'], ['Modelo', 'A classe que descreve os campos e os tipos esperados.'], ['Validação', 'A conferência dos dados antes de usá-los.'], ['Campo', 'Cada informação do modelo, como titulo ou ano.'], ['Método HTTP', 'O que você quer fazer: GET busca, POST envia algo novo.'], ['Pydantic', 'A ferramenta que o FastAPI usa para conferir os dados.']];
const next = [['Aula 4', 'Alterar com PUT, apagar com DELETE e responder 404. Também por que a lista some e quando usar PATCH.'], ['Aula 5', 'Usar APIs públicas, feitas por outras pessoas.']];
const sources = [['FastAPI: corpo do pedido, em português', 'https://fastapi.tiangolo.com/pt/tutorial/body/'], ['FastAPI: código de resposta, em português', 'https://fastapi.tiangolo.com/pt/tutorial/response-status-code/'], ['Pydantic: modelos (em inglês)', 'https://docs.pydantic.dev/latest/concepts/models/'], ['MDN: método POST, em português', 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Reference/Methods/POST'], ['MDN: código 405, em português', 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Reference/Status/405']];
const Cards = ({ items, three }) => <ul className={`logic-users ${three ? 'is-three' : ''}`}>{items.map(([title, text]) => <li key={title}><strong>{title}</strong><p>{text}</p></li>)}</ul>;
const Terms = ({ items }) => <dl className="git-terms">{items.map(([part, text]) => <div key={part}><dt><code>{part}</code></dt><dd>{text}</dd></div>)}</dl>;
/** A primeira coluna é o título da linha; as marcadas em mono são código. */
const Table = ({ head, rows, mono = [] }) => <table className="git-cases"><thead><tr>{head.map(text => <th key={text} scope="col">{text}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row[0]}>{row.map((text, i) => i ? <td key={i}>{mono.includes(i) ? <code>{text}</code> : text}</td> : <th key={i} scope="row">{text}</th>)}</tr>)}</tbody></table>;

/** Teoria da aula 3 de FastAPI: corpo do pedido, modelo, validação, GET e POST comparados e continuação do projeto. */
export default function ApiBodyTheory() {
  return <article className="logic-theory is-inline" aria-label="Teoria de receber dados">
    <section className="is-6 is-warm"><h2>O que é receber dados?</h2><p>É quando quem usa a API <strong>envia uma informação nova</strong>, e ela precisa conferir e guardar.</p><p>Na biblioteca, alguém chega para doar um livro e preenche uma ficha. A atendente confere a ficha. Se estiver completa, o livro ganha um número e vai para a estante. Se faltar algo, a ficha volta.</p></section>
    <section className="is-6 is-warm"><h2>Para que serve?</h2><p>Quase tudo o que muda na internet começa assim. Sem receber dados, um site só mostra o que alguém escreveu no código.</p><p>E a conferência é importante: um programa que aceita qualquer coisa guarda dados errados, e o problema só aparece depois.</p></section>
    <section><h2>Você já faz isso todo dia</h2><Cards items={daily} /></section>

    <section><h2>O corpo do pedido</h2><p>Um pedido pode levar dados em três lugares. O <strong>corpo</strong> é o novo: ele vai junto com o pedido, mas fora do endereço, como uma carta dentro do envelope.</p><Table head={['Lugar', 'Exemplo', 'Use para', 'No código']} rows={places} mono={[3]} />
      <p className="logic-link">O corpo não aparece no endereço nem no histórico do navegador. Por isso, senhas vão nele, e sempre em sites com <strong>https</strong>, que protege o caminho.</p></section>
    <section><h2>O modelo, linha por linha</h2><p>O modelo é a <strong>ficha em branco</strong>: diz quais campos existem e o tipo de cada um.</p><LogicCode lines={model} label="Modelo Livro" /><Terms items={modelLines} /></section>
    <section><h2>A rota, linha por linha</h2><LogicCode lines={route} label="Rota que cadastra um livro" /><Terms items={routeLines} /><ApiBrowser state={sent(secas, 201, saved)} /></section>
    <section><h2>O que acontece, em ordem</h2><ol><li>O pedido chega com o método, o endereço e o corpo.</li><li>O FastAPI procura uma rota com esse endereço <strong>e</strong> esse método.</li><li>Ele lê o corpo e confere cada campo com o modelo.</li><li>Tudo certo? A função é executada. Algo errado? Ele responde <code>422</code> sozinho, e <strong>a função nem começa</strong>.</li></ol></section>

    <section><h2>Como escrever o JSON</h2><p>O JSON parece um dicionário do Python, mas é um pouco mais rígido:</p><Table head={['Regra', 'Certo', 'Errado']} rows={jsonRules} mono={[1, 2]} /></section>
    <section><h2>Campos obrigatórios e opcionais</h2><p>É a mesma regra da aula 2: com um valor depois do <code>=</code>, o campo é opcional.</p><Table head={['Campo', 'No modelo', 'O que acontece']} rows={fields} mono={[1]} /><p className="logic-link">Coloque os obrigatórios primeiro. Fica mais fácil ver o que a ficha exige.</p></section>
    <section><h2>O que o modelo aceita e o que recusa</h2><p>Alguns resultados surpreendem. Todos foram testados com o modelo <code>Livro</code>:</p><Table head={['Situação', 'Você envia', 'O que acontece']} rows={surprises} mono={[1]} /></section>
    <section><h2>Como ler o 422 do corpo</h2><ApiBrowser state={sent(star, 422, missingYear, 'falta "ano"')} /><Terms items={parts} /><p>Com dois problemas, vêm dois itens na lista <code>detail</code>. Aqui, faltou o título e o ano veio como texto:</p><ApiBrowser state={sent('{"autor": "Jorge", "ano": "mil"}', 422, twoErrors)} /></section>

    <section><h2>GET e POST comparados</h2><p>O <strong>método</strong> diz o que você quer fazer. O mesmo endereço, <code>/livros</code>, faz coisas diferentes com cada um.</p><Table head={['', 'GET', 'POST']} rows={verbs} /><p className="logic-link">Há outros métodos, como <code>PUT</code>, <code>PATCH</code> e <code>DELETE</code>, para alterar e apagar. São o assunto da aula 4.</p></section>
    <section><h2>Por que o navegador só faz GET?</h2><p>Digitar um endereço significa “quero ver esta página”. Por isso, a barra de endereço sempre faz <code>GET</code>. É uma proteção: abrir um link não deveria cadastrar nem apagar nada.</p><p>Para fazer um <code>POST</code>, é preciso um formulário, um botão programado para isso, um aplicativo ou a página <code>/docs</code>, que usamos aqui.</p></section>
    <section><h2>Os códigos desta aula</h2><Table head={['Código', 'O que diz', 'Exemplo']} rows={codes} /><p className="logic-link"><strong>405 ou 404?</strong> No 404, o endereço não existe. No 405, ele existe, mas não para esse método. Confira se você escreveu <code>get</code> ou <code>post</code>.</p></section>
    <section><h2>Os livros somem?</h2><p>Sim, por enquanto. A lista vive na <strong>memória do programa</strong>. Quando você salva o arquivo, o servidor recarrega e a lista volta a ter só os três livros escritos no código. Não é um erro seu: a aula 4 explica o motivo e como isso se resolve.</p></section>

    <section><h2>Continue sua API no computador</h2><p>Use a mesma pasta <code>biblioteca</code>. Não há nada novo para instalar.</p>
      <Steps>
        <Step title="Abra o projeto e ative o ambiente"><p>Abra a pasta no VS Code e um terminal novo, em “Terminal” e “New Terminal”. Ative o ambiente e confira o <code>(.venv)</code> no começo da linha.</p><Activate /></Step>
        <Step title="Ligue o servidor"><p>Deste passo em diante, tudo é igual no Windows, no Linux e no macOS. Para desligar, use <strong>Ctrl+C</strong> (no macOS, também é Control).</p><Run command="fastapi dev" output={[' ⚡️ Starting FastAPI in development mode', ' 🌐 Server started at http://127.0.0.1:8000', '    Documentation at http://127.0.0.1:8000/docs', 'INFO:     Application startup complete.']} /></Step>
        <Step title="Troque o conteúdo do main.py"><p>Copie o código abaixo e salve com Ctrl+S (no macOS, Command+S). As novidades são a segunda linha, o <code>ano</code> dos livros, a classe <code>Livro</code> e a última função.</p><LogicCode lines={full} label="Conteúdo do arquivo main.py" /></Step>
        <Step title="Abra a rota na página /docs"><p>No navegador, abra <code>127.0.0.1:8000/docs</code>. Clique na linha verde, <strong>POST /livros</strong>, e depois em <strong>“Try it out”</strong>.</p><ApiBrowser state={{ browser: { kind: 'DOCS', address: '127.0.0.1:8000/docs', status: 200, reason: 'OK', body: 'GET /livros/{livro_id} Buscar Livro\nGET /livros Listar Livros\nPOST /livros Cadastrar Livro' } }} /></Step>
        <Step title="Envie a ficha"><p>Em “Request body” há um exemplo pronto. Apague, escreva o JSON abaixo e clique em <strong>“Execute”</strong>.</p><LogicCode lines={['{', '  "titulo": "Vidas Secas",', '  "autor": "Graciliano",', '  "ano": 1938', '}']} label="JSON do livro" /><p>Role até “Server response”: o código é <code>201</code>, e o livro voltou com o <code>id</code> 4.</p></Step>
        <Step title="Confira a lista"><p>Em outra aba, abra <code>127.0.0.1:8000/livros</code>. O quarto livro está no fim.</p><ApiBrowser state={got('/livros', `[${shelf},${saved}]`)} /></Step>
        <Step title="Provoque um erro"><p>Troque <code>1938</code> por <code>"mil"</code>, com aspas, e clique em “Execute”. Leia o <code>loc</code> e o <code>input</code>. No terminal, o pedido aparece com o código 422.</p><Run command="fastapi dev" output={['INFO:     127.0.0.1:46064 - "POST /livros HTTP/1.1" 422 Unprocessable Entity']} /></Step>
        <Step title="Agora é com você"><p>Acrescente ao modelo um campo opcional, <code>editora: str = ""</code>. Inclua também a editora no dicionário <code>novo</code>. Envie um livro com editora e outro sem.</p></Step>
      </Steps></section>

    <section className="is-error"><h2>Erros comuns</h2><div className="logic-compare">
      <div><p><strong>Usar colchetes no objeto</strong></p><LogicCode lines={['novo = {"titulo": livro["titulo"]}']} label="Colchetes no lugar do ponto" /><p>A resposta é <code>500 Internal Server Error</code>, e o terminal mostra <code>'Livro' object is not subscriptable</code>. Com o modelo, use ponto: <code>livro.titulo</code>.</p></div>
      <div><p><strong>get no lugar de post</strong></p><p>O envio recebe <code>405 Method Not Allowed</code>. Na página <code>/docs</code>, a rota nem aparece em verde.</p></div>
      <div><p><strong>Esquecer o (BaseModel)</strong></p><LogicCode lines={['class Livro:', '    titulo: str']} label="Classe sem o BaseModel" /><p>O servidor não liga: uma classe comum não sabe conferir dados, e o FastAPI avisa que o campo é inválido.</p></div>
      <div><p><strong>Esquecer o import</strong></p><p>O terminal mostra <code>NameError: name 'BaseModel' is not defined</code>. Falta a linha <code>from pydantic import BaseModel</code>.</p></div>
      <div><p><strong>Vírgula sobrando no JSON</strong></p><ApiBrowser state={sent(secas.replace('}', ',}'), 422, '{"detail":[{"type":"json_invalid","loc":["body",61],"msg":"JSON decode error","input":{},"ctx":{"error":"Expecting property name enclosed in double quotes"}}]}', ',}')} /><p>O último campo não leva vírgula. O 61 é a posição em que a leitura parou.</p></div>
      <div><p><strong>Esquecer o append</strong></p><p>A resposta é 201 e traz o livro, mas ele não aparece na lista. O código só mostra o que a função devolveu, não o que ela guardou.</p></div>
    </div></section>
    <section><h2>Salve no Git</h2><p>O cadastro funciona? Faça um commit:</p><Run command="git add main.py" more={[['git commit -m "Cadastra livro com validação"']]} /></section>
    <section><h2>Palavras que você vai ouvir</h2><Cards items={words} three /></section>
    <section className="is-java"><p className="logic-eyebrow">Um passo além</p><h2>O que você vai encontrar por aí</h2><p>Nada disso cai no quiz.</p><div className="logic-compare is-three">
      <div><p><strong>Field</strong></p><p>Cria regras além do tipo, como “o título precisa ter pelo menos uma letra”. Resolve o caso do texto vazio.</p></div>
      <div><p><strong>model_dump()</strong></p><p>Transforma o objeto em dicionário de uma vez, sem copiar campo por campo.</p></div>
      <div><p><strong>id com len()</strong></p><p>Serve enquanto ninguém apaga livros. Depois de apagar, um número pode se repetir. Bancos de dados criam o id sozinhos.</p></div>
    </div></section>
    <section><h2>O que vem depois</h2><Cards items={next} /></section>
    <footer><details><summary>De onde vieram estas informações</summary><ul>{sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{label}</a></li>)}</ul></details></footer>
  </article>;
}
