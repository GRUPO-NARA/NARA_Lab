import './backend-theory.css';
import TheoryOverview from './backend-theory-overview';

const example = `package exemplo;

import java.util.List;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.stereotype.Repository;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@SpringBootApplication
public class LabApplication {
    public static void main(String[] args) {
        SpringApplication.run(LabApplication.class, args);
    }
}

// Contrato: o Service conhece esta interface, não uma lista específica.
interface PedidoRepository {
    List<String> buscarTodos();
}

// Esta implementação é registrada como um bean.
@Repository
class PedidoRepositoryEmMemoria implements PedidoRepository {
    public List<String> buscarTodos() {
        return List.of("Hambúrguer ao ponto, batata e refrigerante");
    }
}

@Service
class PedidoService {
    private final PedidoRepository repository;

    // O Spring fornece uma referência ao Repository ao criar o Service.
    PedidoService(PedidoRepository repository) {
        this.repository = repository;
    }

    List<String> listar() {
        return repository.buscarTodos();
    }
}

@RestController
class PedidoController {
    private final PedidoService service;

    // O Controller também recebe seu colaborador pelo construtor.
    PedidoController(PedidoService service) {
        this.service = service;
    }

    @GetMapping("/api/pedidos")
    List<String> listar() {
        return service.listar();
    }
}`;

const stages = [
  ['Iniciar', 'O método main chama SpringApplication.run. A anotação @SpringBootApplication reúne configuração, busca de componentes e auto-configuração.'],
  ['Preparar o contexto', 'O Spring prepara seu contêiner, chamado ApplicationContext. Ele identifica definições de beans, inclusive componentes encontrados nos pacotes da aplicação.'],
  ['Criar e conectar', 'Ao criar o Service deste exemplo, o contêiner resolve o Repository exigido pelo construtor e fornece uma referência a ele. O Controller recebe o Service da mesma forma.'],
  ['Atender', 'Se a inicialização terminar com sucesso, a aplicação web fica pronta para receber requisições. Só então demonstramos o GET /api/pedidos.'],
];

export default function BootTheory() {
  return <article className="backend-theory" aria-labelledby="backend-theory-title">
    <header>
      <span>TEORIA · INICIALIZAÇÃO E INJEÇÃO DE DEPENDÊNCIA</span>
      <h3 id="backend-theory-title">Como o Spring conecta as peças da aplicação?</h3>
      <p>Uma aplicação é feita de objetos que colaboram. Aqui você vai entender como esses objetos recebem seus colaboradores e o que acontece antes do primeiro atendimento HTTP.</p>
    </header>

    <section aria-labelledby="backend-theory-problem">
      <h4 id="backend-theory-problem">1. O problema: uma parte precisa de outra</h4>
      <TheoryOverview scenario="boot" />
      <p>O <code>PedidoService</code> organiza as operações com pedidos. Para consultar o armazenamento, ele precisa de um <code>PedidoRepository</code>. Esse colaborador é uma <strong>dependência</strong> do Service.</p>
      <p>Se o Service criasse seu próprio armazenamento, ficaria mais preso a essa escolha. Receber um colaborador por uma interface facilita trocar a implementação e testar a lógica com um substituto controlado.</p>
    </section>

    <section aria-labelledby="backend-theory-injection">
      <h4 id="backend-theory-injection">2. Injetar é fornecer o colaborador</h4>
      <p>Na <strong>injeção pelo construtor</strong>, a classe declara o que precisa nos parâmetros do construtor. Quem cria o objeto fornece esses colaboradores. Essa ideia existe em Java mesmo sem Spring; o contêiner automatiza a montagem dos objetos que gerencia.</p>
      <dl className="backend-theory-terms">
        <div><dt>Classe</dt><dd>A descrição de como construir um objeto, como <code>PedidoService</code>.</dd></div>
        <div><dt>Objeto</dt><dd>Uma instância dessa classe, criada na memória.</dd></div>
        <div><dt>Bean</dt><dd>Um objeto gerenciado pelo Spring. Nem todo objeto Java é um bean.</dd></div>
        <div><dt>Contêiner</dt><dd>O organizador que gerencia os beans e resolve suas dependências. O <code>ApplicationContext</code> é o contêiner usado nesta explicação.</dd></div>
      </dl>
      <aside className="backend-theory-note"><strong>Dois sentidos de “dependência”</strong><p>Uma biblioteca no Maven oferece código ao projeto. Uma dependência no construtor é um objeto de que outro precisa. Adicionar um starter não escreve suas classes de negócio nem injeta automaticamente qualquer classe Java.</p></aside>
    </section>

    <section aria-labelledby="backend-theory-startup">
      <h4 id="backend-theory-startup">3. O que acontece ao iniciar?</h4>
      <figure className="backend-theory-diagram">
        <ol className="backend-theory-startup">{stages.map(([title, text], index) => <li key={title}><span aria-hidden="true">{index + 1}</span><div><strong>{title}</strong><p>{text}</p></div></li>)}</ol>
        <figcaption>Fluxo simplificado desta aplicação web. O Spring realiza outras etapas internas; este desenho não define a ordem de criação de todos os beans.</figcaption>
      </figure>
      <p>Na organização padrão do exemplo, a classe principal fica no pacote <code>exemplo</code>, junto dos componentes ou acima deles na hierarquia de pacotes. Classes fora da busca precisam de configuração explícita para serem descobertas.</p>
    </section>

    <section aria-labelledby="backend-theory-dependencies">
      <h4 id="backend-theory-dependencies">4. Quem precisa de quem?</h4>
      <figure className="backend-theory-diagram">
        <ol className="backend-theory-chain">
          <li><strong>Controller</strong><span>Recebe o Service</span></li>
          <li><strong>Service · Luca</strong><span>Recebe o Repository</span></li>
          <li><strong>Repository · Maria</strong><span>Oferece acesso aos dados</span></li>
        </ol>
        <figcaption>Leia as setas como “precisa de”. Elas mostram dependências, não a ordem de criação. André representa o contêiner que conecta esses objetos.</figcaption>
      </figure>
      <p>Na mesa simples, o Repository usa memória. Na completa, há um adaptador que utiliza Spring Data JPA. O Service pode depender do mesmo contrato nos dois projetos; são aplicações independentes.</p>
    </section>

    <section aria-labelledby="backend-theory-code">
      <h4 id="backend-theory-code">5. Da lanchonete para o Java</h4>
      <p><code>@Repository</code>, <code>@Service</code> e <code>@RestController</code> permitem identificar os componentes deste exemplo na busca. O construtor de <code>PedidoService</code> declara o Repository exigido; o campo <code>final</code> guarda a referência recebida.</p>
      <p>Com um único construtor, não é necessário escrever <code>@Autowired</code>. Injetar não copia o Repository: o Service recebe uma referência ao bean escolhido pelo contêiner.</p>
      <details className="backend-theory-example">
        <summary>Ver exemplo Java comentado · API em memória</summary>
        <p>Arquivo <code>src/main/java/exemplo/LabApplication.java</code>, em um projeto com o starter Web do Spring Boot 3.5 e Java 21. Para manter o exemplo em um arquivo, apenas a classe principal é pública. Ele ilustra consulta com dados fixos; não implementa cadastro ou persistência em banco.</p>
        <pre tabIndex={0} aria-label="Exemplo Java de injeção de dependência pelo construtor"><code>{example}</code></pre>
        <p>Depois de iniciar esse projeto em seu ambiente, <code>GET /api/pedidos</code> retorna uma lista JSON com um pedido. A plataforma apresenta o exemplo para estudo; não executa esse código.</p>
      </details>
    </section>

    <section aria-labelledby="backend-theory-errors">
      <h4 id="backend-theory-errors">6. Por que a aplicação pode não iniciar?</h4>
      <p>Se nenhum bean atender ao <code>PedidoRepository</code> obrigatório, o Spring não consegue montar o Service. Se houver vários candidatos sem uma escolha definida, a injeção também pode ficar ambígua; recursos como <code>@Primary</code> e <code>@Qualifier</code> ajudam a indicar a escolha.</p>
      <p>Na mesa completa, uma configuração de banco inválida também pode impedir a montagem da infraestrutura. Nesses casos da simulação, a aplicação representada não fica pronta para atender HTTP.</p>
      <aside className="backend-theory-note"><strong>Experimente na simulação</strong><p>Execute uma comanda sem falhas e observe Componentes. Depois escolha “Repository não registrado como bean” em Falhas. Compare em qual etapa a montagem para e por que não ocorre a entrega.</p></aside>
    </section>

    <footer className="backend-theory-sources"><h4>Para aprofundar</h4><ul>
      <li><a href="https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html" target="_blank" rel="noreferrer">Spring Framework · Injeção de dependência (em inglês)</a></li>
      <li><a href="https://docs.spring.io/spring-boot/3.5/reference/using/using-the-springbootapplication-annotation.html" target="_blank" rel="noreferrer">Spring Boot 3.5 · @SpringBootApplication (em inglês)</a></li>
    </ul></footer>
  </article>;
}
