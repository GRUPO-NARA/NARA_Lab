package lab;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import static lab.LibraryOutput.*;

/**
 * Aula 3 de FastAPI: receber dados no recebimento de livros, em três partes. O aluno envia uma ficha certa, uma ficha com
 * problema e depois confere a lista. Nenhum Python é executado: as respostas são montadas aqui, no formato do FastAPI 0.170.
 */
@RestController
@RequestMapping("/api/fastapi")
@Tag(name = "Módulo — FastAPI")
public class FastApiBodyController {
    record Donation(String title, String author, int year) {
        /** Ficha como o aluno a envia, com espaços; a resposta do FastAPI vem sem eles. */
        String form() { return "{\"titulo\": \"" + title + "\", \"autor\": \"" + author + "\", \"ano\": " + year + "}"; }
        String json(int id) { return "{\"id\":" + id + ",\"titulo\":\"" + title + "\",\"autor\":\"" + author + "\",\"ano\":" + year + "}"; }
    }
    private static final List<Donation> SHELF = List.of(new Donation("Dom Casmurro", "Machado", 1899), new Donation("O Quinze", "Rachel", 1930), new Donation("Quincas Borba", "Machado", 1891));
    private static final List<Donation> GIFTS = List.of(new Donation("Vidas Secas", "Graciliano", 1938), new Donation("Capitães da Areia", "Jorge", 1937), new Donation("Iracema", "José", 1865));
    private static final String MISSING = "sem o ano", TEXT = "ano mil", STAR = "{\"titulo\": \"A Hora da Estrela\", \"autor\": \"Clarice\"";
    private static final List<LibraryPerson> WAITING = List.of(visitor("home", null), clerk("desk", null));
    private static final String INVALID = "Unprocessable Entity", DOCS = "/docs", ROUTE = "POST /livros";

    record SendRequest(@Schema(description = "Livro doado na parte 1.", allowableValues = {"Vidas Secas", "Capitães da Areia", "Iracema"}, requiredMode = Schema.RequiredMode.REQUIRED) String title) {}

    record BodyRequest(
        @Schema(description = "O mesmo livro da parte 1.", allowableValues = {"Vidas Secas", "Capitães da Areia", "Iracema"}, requiredMode = Schema.RequiredMode.REQUIRED) String title,
        @Schema(description = "O problema da ficha da parte 2.", allowableValues = {"sem o ano", "ano mil"}, requiredMode = Schema.RequiredMode.REQUIRED) String problem) {}

    @Schema(description = "O pedido em andamento. problem é o trecho da ficha que está errado; null quando ela está certa.")
    record SentRequest(@Schema(allowableValues = {"GET", "POST"}) String method, String path, @Schema(types = {"string", "null"}) String body, @Schema(types = {"string", "null"}) String problem) {}

    record AddedBook(String title, String author) {}

    @Schema(description = "Situação ao fim da etapa. added é o quarto livro da estante; result, o que o palpite compara.")
    record DeskState(int part, boolean open, @Schema(description = "Método e rota em uso.") String route, @Schema(types = {"object", "null"}) AddedBook added, List<ServerCommand> console,
                     @Schema(types = {"object", "null"}) SentRequest request, @Schema(types = {"object", "null"}) BrowserView browser, List<LibraryPerson> people, List<String> display,
                     @Schema(types = {"string", "null"}) String result, boolean waiting) {}

    @Schema(description = "code mostra só a parte do main.py em uso. line é a linha em execução; 0 quando a etapa acontece fora do código.")
    record DeskStep(String id, int line, String caption, List<String> code, DeskState state) {}

    @Schema(description = "Abertura até a escolha da ficha e três exemplos: rota com GET, função sem o modelo e vírgula sobrando no JSON. Não contam como aula vista.")
    record BodyPreview(List<DeskStep> opening, List<DeskStep> verb, List<DeskStep> loose, List<DeskStep> comma) {}

    record BodyRun(List<DeskStep> steps) {}

    @GetMapping("/body/state")
    @Operation(summary = "Abrir a aula de receber dados", description = "Retorna as etapas até a escolha do livro doado e os exemplos de erro.")
    public BodyPreview opening() { return new BodyPreview(before(), verb(), loose(), comma()); }

    /** Partes 1 e 2 não são a rota avaliada: por isso, não criam execução nem liberam o quiz. */
    @PostMapping("/body-send/simulations")
    @Operation(summary = "Enviar uma ficha certa",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = SendRequest.class), examples = @ExampleObject(name = "Vidas Secas", value = "{\"title\":\"Vidas Secas\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência da parte 1.", content = @Content(schema = @Schema(implementation = BodyRun.class)))
    @ApiResponse(responseCode = "400", description = "Livro fora da lista.", content = @Content)
    public BodyRun send(@RequestBody SendRequest request) { return new BodyRun(firstPart(gift(request.title()))); }

    @PostMapping("/body-check/simulations")
    @Operation(summary = "Enviar uma ficha com problema",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = BodyRequest.class), examples = @ExampleObject(name = "Ficha sem o ano", value = "{\"title\":\"Vidas Secas\",\"problem\":\"sem o ano\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das partes 1 e 2.", content = @Content(schema = @Schema(implementation = BodyRun.class)))
    @ApiResponse(responseCode = "400", description = "Livro ou problema fora da lista.", content = @Content)
    public BodyRun check(@RequestBody BodyRequest request) { return new BodyRun(twoParts(gift(request.title()), problem(request.problem()))); }

    /** Sequência inteira: começa pelas etapas das partes anteriores, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/body/simulations")
    @Operation(summary = "Conferir a lista e executar as três partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = BodyRequest.class), examples = @ExampleObject(name = "Ficha com ano mil", value = "{\"title\":\"Vidas Secas\",\"problem\":\"ano mil\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das três partes.", content = @Content(schema = @Schema(implementation = BodyRun.class)))
    @ApiResponse(responseCode = "400", description = "Livro ou problema fora da lista.", content = @Content)
    public BodyRun complete(@RequestBody BodyRequest request) {
        var gift = gift(request.title());
        var steps = new ArrayList<>(twoParts(gift, problem(request.problem())));
        steps.addAll(thirdPart(gift));
        return new BodyRun(steps);
    }

    private static Donation gift(String title) {
        return GIFTS.stream().filter(one -> one.title().equals(title)).findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha um dos livros da lista."));
    }
    private static String problem(String name) {
        if (!MISSING.equals(name) && !TEXT.equals(name)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha um dos problemas da lista.");
        return name;
    }

    // --- Parte 1: a ficha certa

    private static List<DeskStep> before() {
        var model = modelCode();
        var code = routeCode();
        return List.of(
            step("body-model", 3, "Livro é um modelo: a ficha em branco que todo livro novo precisa preencher. É uma classe, como na aula 8 de Lógica, e o BaseModel faz a conferência.", model,
                state(1, START, null, null, null, WAITING, "class Livro", "ficha em branco")),
            step("body-fields", 4, "Cada linha é um campo da ficha, com o nome e o tipo. Título e autor são textos; o ano é um número inteiro.", model,
                state(1, START, null, null, null, WAITING, "titulo · autor · ano", "3 campos")),
            step("body-post", 2, "Até aqui, as rotas usavam get, para buscar. Esta usa post, para enviar algo novo. O 201 quer dizer “criado”.", code,
                state(1, START, null, null, null, WAITING, ROUTE, "201 = criado")),
            step("body-param", 3, "livro: Livro avisa ao FastAPI: os dados não estão no endereço. Eles vêm no corpo do pedido, no formato da ficha.", code,
                state(1, START, null, null, null, WAITING, "livro: Livro", "vem no corpo")),
            step("body-form", 0, "Escolha o livro que você vai doar e envie a ficha pela página /docs.", code, ask(state(1, START, null, null, null, WAITING, ROUTE, "?"))));
    }

    private static List<DeskStep> firstPart(Donation gift) {
        var code = routeCode();
        var sent = new SentRequest("POST", "/livros", gift.form(), null);
        var steps = new ArrayList<>(before());
        steps.add(step("body-send", 0, "O pedido leva duas coisas: o endereço, /livros, e o corpo, com a ficha em JSON.", code,
            state(1, START, null, sent, loading(DOCS), List.of(visitor("counter", "POST"), clerk("desk", null)), ROUTE, "ficha enviada")));
        steps.add(step("body-check", 6, "Antes de chamar a função, o FastAPI confere a ficha com o modelo: os três campos vieram, e " + gift.year() + " é um número inteiro.", modelCode(),
            state(1, START, null, sent, loading(DOCS), List.of(clerk("desk", "ficha"), visitor("counter", null)), "3 campos", "tudo certo")));
        steps.add(step("body-id", 4, "A função monta o dicionário do livro. O id é a quantidade de livros mais um: 3 + 1. Quem envia a ficha não escolhe o número.", code,
            state(1, START, null, sent, loading(DOCS), List.of(clerk("desk", "ficha"), visitor("counter", null)), "len(livros) + 1", "id 4")));
        steps.add(step("body-append", 6, "O append guarda o livro no fim da lista. Agora ele está na estante.", code,
            state(1, START, gift, sent, loading(DOCS), List.of(clerk("b4", "livro"), visitor("counter", null)), "livros", "4 na estante")));
        var log = with(START, access(46056, "POST", "/livros", "201 Created"));
        var answered = json(DOCS, 201, "Created", gift.json(4));
        steps.add(step("body-answer", 7, "O return devolve o livro com o número que ele ganhou. O código é 201: deu certo, e algo novo foi criado.", code,
            result(state(1, log, gift, sent, answered, List.of(clerk("desk", "201"), visitor("counter", null)), ROUTE, "201 Created"), "201 Created")));
        steps.add(step("wrong-form", 0, "Parte 2. Chegou a ficha de A Hora da Estrela, de Clarice, mas ela tem um problema. Escolha qual.", code,
            ask(state(2, log, gift, null, null, WAITING, ROUTE, "?"))));
        return steps;
    }

    // --- Parte 2: a ficha com problema

    private static List<DeskStep> twoParts(Donation gift, String problem) {
        boolean missing = problem.equals(MISSING);
        var sent = new SentRequest("POST", "/livros", missing ? STAR + "}" : STAR + ", \"ano\": \"mil\"}", missing ? "falta \"ano\"" : "\"ano\": \"mil\"");
        var steps = new ArrayList<>(firstPart(gift));
        var log = with(START, access(46056, "POST", "/livros", "201 Created"));
        steps.add(step("wrong-send", 0, "A ficha vai no corpo do pedido, do mesmo jeito. O endereço está certo.", routeCode(),
            state(2, log, gift, sent, loading(DOCS), List.of(visitor("counter", "POST"), clerk("desk", null)), ROUTE, "ficha enviada")));
        steps.add(step("wrong-check", 6, (missing ? "O modelo pede o ano, e ele não veio." : "O modelo pede um número inteiro, e veio o texto \"mil\".") + " A função nem é executada: a atendente não sai do balcão.", modelCode(),
            state(2, log, gift, sent, loading(DOCS), List.of(clerk("desk", "ficha"), visitor("counter", null)), "ano: int", missing ? "falta o ano" : "mil não serve")));
        log.add(access(46064, "POST", "/livros", "422 " + INVALID));
        var body = missing ? "{\"detail\":[{\"type\":\"missing\",\"loc\":[\"body\",\"ano\"],\"msg\":\"Field required\",\"input\":{\"titulo\":\"A Hora da Estrela\",\"autor\":\"Clarice\"}}]}"
            : "{\"detail\":[{\"type\":\"int_parsing\",\"loc\":[\"body\",\"ano\"],\"msg\":\"Input should be a valid integer, unable to parse string as an integer\",\"input\":\"mil\"}]}";
        var answered = state(2, log, gift, sent, json(DOCS, 422, INVALID, body), List.of(clerk("desk", "422"), visitor("counter", null)), ROUTE, "erro 422");
        steps.add(step("wrong-answer", 0, "A resposta é 422, e a estante continua igual. Você não escreveu nenhum if: bastou o modelo.", routeCode(), result(answered, "não entra")));
        steps.add(step("wrong-read", 0, "Leia por partes: em loc, body quer dizer corpo, e ano é o campo. " + (missing ? "Field required quer dizer “campo obrigatório”." : "O input mostra o que chegou."), routeCode(), answered));
        steps.add(step("list-form", 0, "Parte 3. Foram dois envios: um certo e um com problema. Peça a lista e confira.", listCode(),
            ask(list(state(3, log, gift, null, null, WAITING, "GET /livros", "?")))));
        return steps;
    }

    // --- Parte 3: a lista

    private static List<DeskStep> thirdPart(Donation gift) {
        var code = listCode();
        var sent = new SentRequest("GET", "/livros", null, null);
        var log = with(START, access(46056, "POST", "/livros", "201 Created"), access(46064, "POST", "/livros", "422 " + INVALID));
        var body = "[" + String.join(",", Stream.concat(SHELF.stream(), Stream.of(gift)).map(one -> one.json(one == gift ? 4 : SHELF.indexOf(one) + 1)).toList()) + "]";
        var done = with(log, access(46072, "/livros", "200 OK"));
        var answered = list(state(3, done, gift, sent, json("/livros", 200, "OK", body), List.of(clerk("desk", "4 livros"), visitor("counter", null)), "GET /livros", "4 livros"));
        return List.of(
            step("list-send", 0, "Buscar a lista é um GET. Não há corpo: basta o endereço, na barra do navegador.", code,
                list(state(3, log, gift, sent, loading("/livros"), List.of(visitor("counter", "GET"), clerk("desk", null)), "GET /livros", "pedido feito"))),
            step("list-answer", 5, "São quatro livros. " + gift.title() + " entrou no fim da lista. A Hora da Estrela não entrou, porque a ficha foi recusada.", code, result(answered, "4 livros")),
            step("list-end", 0, "Um cuidado: a lista vive na memória do programa. Se você salvar o main.py ou religar o servidor, voltam os três livros. A aula 4 explica por quê.", code, answered));
    }

    // --- Exemplos de erro

    private static final Donation SAMPLE = GIFTS.get(0);
    private static final SentRequest SAMPLE_FORM = new SentRequest("POST", "/livros", SAMPLE.form(), null);

    /** Último passo dos exemplos: com o código ou a ficha certa, o livro entra. */
    private static DeskState fixed(List<String> log, String address) {
        return state(1, log, SAMPLE, SAMPLE_FORM, json(address, 201, "Created", SAMPLE.json(4)), List.of(visitor("counter", null), clerk("desk", "201")), ROUTE, "201 Created");
    }

    private static List<DeskStep> verb() {
        var code = new ArrayList<>(routeCode());
        code.set(1, "@app.get(\"/livros\", status_code=201)");
        var failed = with(START, access(46056, "POST", "/livros", "405 Method Not Allowed"));
        return List.of(
            step("verb-start", 2, "A função está certa, mas alguém escreveu get no lugar de post. O servidor liga sem reclamar.", code, route("GET /livros", state(1, START, null, null, null, WAITING, "@app.get", "e o envio?"))),
            step("verb-error", 2, "Um aplicativo envia a ficha com POST. O endereço existe, mas só aceita GET. A resposta é 405: método não permitido.", code,
                route("GET /livros", state(1, failed, null, SAMPLE_FORM, json("/livros", 405, "Method Not Allowed", "{\"detail\":\"Method Not Allowed\"}"), List.of(visitor("counter", "POST"), clerk("desk", "405")), ROUTE, "erro 405"))),
            step("verb-fixed", 2, "Troque get por post e salve. O servidor recarrega, e a mesma ficha é aceita.", routeCode(), fixed(with(failed, RELOADING, READY, access(46064, "POST", "/livros", "201 Created")), "/livros")));
    }

    private static List<DeskStep> loose() {
        var code = List.of("@app.post(\"/livros\", status_code=201)", "def cadastrar_livro(titulo: str, autor: str, ano: int):", "    ...");
        var failed = with(START, access(46056, "POST", "/livros", "422 " + INVALID));
        var body = "{\"detail\":[" + String.join(",", Stream.of("titulo", "autor", "ano").map(name -> "{\"type\":\"missing\",\"loc\":[\"query\",\"" + name + "\"],\"msg\":\"Field required\",\"input\":null}").toList()) + "]}";
        return List.of(
            step("loose-start", 2, "Aqui não há modelo: os três campos estão soltos na função, como na aula 2. As reticências estão no lugar do código que você já viu.", code, state(1, START, null, null, null, WAITING, "sem modelo", "campos soltos")),
            step("loose-error", 2, "Um aplicativo envia a ficha no corpo. Sem o modelo, o FastAPI procura os campos depois do ?, no endereço, e não acha nenhum. Veja o query em cada loc.", code,
                state(1, failed, null, SAMPLE_FORM, json("/livros", 422, INVALID, body), List.of(visitor("counter", "POST"), clerk("desk", "422")), "no endereço", "faltam 3 campos")),
            step("loose-fixed", 3, "Com livro: Livro, os dados são lidos do corpo, e a ficha é aceita.", routeCode(), fixed(with(failed, RELOADING, READY, access(46064, "POST", "/livros", "201 Created")), "/livros")));
    }

    private static List<DeskStep> comma() {
        var code = routeCode();
        var wrong = new SentRequest("POST", "/livros", SAMPLE.form().replace("}", ",}"), ",}");
        var failed = with(START, access(46056, "POST", "/livros", "422 " + INVALID));
        return List.of(
            step("comma-start", 0, "O código está certo. O problema está na ficha: sobrou uma vírgula depois do último campo.", code, state(1, START, null, wrong, loading(DOCS), List.of(visitor("counter", "POST"), clerk("desk", null)), ROUTE, "ficha enviada")),
            step("comma-error", 0, "JSON decode error quer dizer que o texto não é um JSON válido. O número em loc é a posição em que a leitura parou.", code,
                state(1, failed, null, wrong, json(DOCS, 422, INVALID, "{\"detail\":[{\"type\":\"json_invalid\",\"loc\":[\"body\",61],\"msg\":\"JSON decode error\",\"input\":{},\"ctx\":{\"error\":\"Expecting property name enclosed in double quotes\"}}]}"), List.of(clerk("desk", "422"), visitor("counter", null)), "JSON", "erro 422")),
            step("comma-fixed", 0, "Tire a vírgula e envie de novo. O código não mudou, então o servidor nem precisa recarregar.", code, fixed(with(failed, access(46064, "POST", "/livros", "201 Created")), DOCS)));
    }

    // --- Peças comuns

    private static List<String> modelCode() { return List.of("from pydantic import BaseModel", "", "class Livro(BaseModel):", "    titulo: str", "    autor: str", "    ano: int"); }

    /** A lista e o modelo viram um comentário: assim, código, ficha e resposta cabem juntos na tela. */
    private static List<String> routeCode() {
        return List.of("# a lista e a classe Livro ficam aqui em cima", "@app.post(\"/livros\", status_code=201)", "def cadastrar_livro(livro: Livro):", "    novo = {\"id\": len(livros) + 1, \"titulo\": livro.titulo,",
            "            \"autor\": livro.autor, \"ano\": livro.ano}", "    livros.append(novo)", "    return novo");
    }

    private static List<String> listCode() { return List.of("# a rota da aula 2 continua igual", "@app.get(\"/livros\")", "def listar_livros(autor: str = \"\"):", "    if autor == \"\":", "        return livros"); }

    private static DeskState state(int part, List<String> log, Donation added, SentRequest request, BrowserView browser, List<LibraryPerson> people, String first, String second) {
        return new DeskState(part, true, ROUTE, added == null ? null : new AddedBook(added.title(), added.author()), List.of(new ServerCommand("fastapi dev", List.copyOf(log), false)), request, browser, people, List.of(first, second), null, false);
    }

    private static DeskState route(String route, DeskState s) { return new DeskState(s.part(), true, route, s.added(), s.console(), s.request(), s.browser(), s.people(), s.display(), s.result(), s.waiting()); }

    private static DeskState list(DeskState s) { return route("GET /livros", s); }

    private static DeskState result(DeskState s, String result) { return new DeskState(s.part(), true, s.route(), s.added(), s.console(), s.request(), s.browser(), s.people(), s.display(), result, false); }

    private static DeskState ask(DeskState s) { return new DeskState(s.part(), true, s.route(), s.added(), s.console(), s.request(), s.browser(), s.people(), s.display(), null, true); }

    private static DeskStep step(String id, int line, String caption, List<String> code, DeskState state) { return new DeskStep(id, line, caption, code, state); }
}
