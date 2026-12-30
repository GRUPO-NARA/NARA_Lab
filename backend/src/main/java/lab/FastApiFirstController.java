package lab;

import java.util.ArrayList;
import java.util.List;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * Aula 1 de FastAPI: a primeira API no balcão da biblioteca, em duas partes. Na primeira o aluno escolhe a rota;
 * na segunda, pede um endereço que não existe. Nenhum Python é executado: as respostas são montadas aqui, no formato do FastAPI 0.170.
 */
@RestController
@RequestMapping("/api/fastapi")
@Tag(name = "Módulo — FastAPI")
public class FastApiFirstController {
    private static final String BLANK = "____", HOST = "127.0.0.1:8000", BOOKS = "[\"Dom Casmurro\",\"O Quinze\",\"Vidas Secas\"]", NOT_FOUND = "{\"detail\":\"Not Found\"}";
    private static final List<String> UNKNOWN = List.of("/autores", "/revistas", "/filmes");
    private static final List<String> START = List.of(" ⚡️ Starting FastAPI in development mode", " 🌐 Server started at http://" + HOST, "    Documentation at http://" + HOST + "/docs", "INFO:     Application startup complete.");

    record FirstRouteRequest(
        @Schema(description = "Rota que vai em @app.get: barra e de 3 a 20 letras minúsculas, números ou hifens.", example = "/livros", requiredMode = Schema.RequiredMode.REQUIRED) String route) {}

    record FirstApiRequest(
        @Schema(description = "A mesma rota da parte 1.", example = "/livros", requiredMode = Schema.RequiredMode.REQUIRED) String route,
        @Schema(description = "Endereço pedido na parte 2, que não existe na API.", allowableValues = {"/autores", "/revistas", "/filmes"}, requiredMode = Schema.RequiredMode.REQUIRED) String address) {}

    @Schema(description = "Um comando e as linhas que o servidor escreveu até esta etapa.")
    record ServerCommand(String command, List<String> output, boolean error) {}

    @Schema(description = "O que o navegador mostra. status nulo quer dizer que ainda não houve resposta; em OFFLINE, que não há servidor.")
    record BrowserView(@Schema(allowableValues = {"LOADING", "JSON", "DOCS", "OFFLINE"}) String kind, String address,
                       @Schema(types = {"integer", "null"}) Integer status, @Schema(types = {"string", "null"}) String reason, @Schema(types = {"string", "null"}) String body) {}

    @Schema(description = "visitor é quem pede; clerk é a API, e só existe com o servidor ligado.")
    record LibraryPerson(String person, String place, @Schema(types = {"string", "null"}) String carry) {}

    @Schema(description = "Situação ao fim da etapa. result é o que o palpite compara.")
    record LibraryState(int part, boolean open, @Schema(types = {"string", "null"}, description = "Rota registrada na API.") String route, List<ServerCommand> console,
                        @Schema(types = {"object", "null"}) BrowserView browser, List<LibraryPerson> people, List<String> display, @Schema(types = {"string", "null"}) String result, boolean waiting) {}

    @Schema(description = "line é a linha em execução; 0 quando a etapa acontece fora do código.")
    record LibraryStep(String id, int line, String caption, List<String> code, LibraryState state) {}

    @Schema(description = "Abertura até a rota e três exemplos: função sem @app.get, endereço digitado errado e servidor desligado. Não contam como aula vista.")
    record FirstApiPreview(List<LibraryStep> opening, List<LibraryStep> undecorated, List<LibraryStep> typo, List<LibraryStep> offline) {}

    record FirstApiRun(List<LibraryStep> steps) {}

    @GetMapping("/first/state")
    @Operation(summary = "Abrir a aula da primeira API", description = "Retorna as etapas até a escolha da rota e os exemplos de erro.")
    public FirstApiPreview opening() { return new FirstApiPreview(before(), undecorated(), typo(), offline()); }

    /** Parte 1 completa e a abertura da parte 2. Não é a rota avaliada: por isso, não cria execução nem libera o quiz. */
    @PostMapping("/first-route/simulations")
    @Operation(summary = "Escolher a rota e fazer o primeiro pedido",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = FirstRouteRequest.class), examples = @ExampleObject(name = "Lista de livros", value = "{\"route\":\"/livros\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência da parte 1.", content = @Content(schema = @Schema(implementation = FirstApiRun.class)))
    @ApiResponse(responseCode = "400", description = "Rota fora das regras.", content = @Content)
    public FirstApiRun first(@RequestBody FirstRouteRequest request) { return new FirstApiRun(firstPart(route(request.route()))); }

    /** Sequência inteira: começa pelas etapas da parte 1, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/first/simulations")
    @Operation(summary = "Pedir um endereço que não existe e executar as duas partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = FirstApiRequest.class), examples = @ExampleObject(name = "Endereço sem rota", value = "{\"route\":\"/livros\",\"address\":\"/autores\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das duas partes.", content = @Content(schema = @Schema(implementation = FirstApiRun.class)))
    @ApiResponse(responseCode = "400", description = "Rota ou endereço não aceitos.", content = @Content)
    public FirstApiRun complete(@RequestBody FirstApiRequest request) {
        String route = route(request.route());
        if (request.address() == null || !UNKNOWN.contains(request.address())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha um dos endereços da lista.");
        var steps = new ArrayList<>(firstPart(route));
        steps.addAll(secondPart(route, request.address()));
        return new FirstApiRun(steps);
    }

    /** /docs e /redoc já são do FastAPI; os endereços da parte 2 precisam continuar sem rota. */
    private static String route(String text) {
        if (text == null || !text.matches("/[a-z][a-z0-9-]{2,19}") || text.equals("/docs") || text.equals("/redoc") || UNKNOWN.contains(text))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Comece com a barra e use de 3 a 20 letras minúsculas, como /livros.");
        return text;
    }

    // --- Parte 1: a rota responde

    private static List<LibraryStep> before() {
        var code = code(BLANK);
        var closed = new LibraryState(1, false, null, List.of(), null, List.of(visitor("home", null)), List.of("biblioteca", "fechada"), null, false);
        return List.of(
            new LibraryStep("api-import", 1, "Este é o main.py, o arquivo da nossa API. A primeira linha traz o FastAPI para dentro do programa.", code, closed),
            new LibraryStep("api-app", 3, "FastAPI() cria a API, e nós a guardamos em app. É a biblioteca inteira: por enquanto, vazia e fechada.", code, show(closed, "app", "API criada")),
            new LibraryStep("api-function", 6, "Esta é uma função comum, como as da aula 7 de Lógica. Ela devolve uma lista com três livros.", code, show(closed, "listar_livros()", "3 livros")),
            new LibraryStep("api-blank", 5, "@app.get liga um endereço à função que vem logo abaixo. Qual endereço vai mostrar os livros?", code,
                new LibraryState(1, false, null, List.of(), null, closed.people(), List.of("@app.get", "?"), null, true)));
    }

    private static List<LibraryStep> firstPart(String route) {
        var code = code(route);
        var log = new ArrayList<>(START);
        var steps = new ArrayList<>(before());
        steps.add(step("api-server", 0, "fastapi dev liga o servidor. A biblioteca abriu: a atendente está no balcão, esperando pedidos no endereço " + HOST + ".", code,
            state(1, route, log, null, List.of(clerk("desk", null), visitor("home", null)), "fastapi dev", "aberta")));
        steps.add(step("api-ask", 0, "Você abre " + HOST + route + " no navegador. Ele faz um pedido GET, que quer dizer “me mostre”.", code,
            state(1, route, log, loading(route), List.of(visitor("counter", "GET"), clerk("desk", null)), "GET " + route, "pedido feito")));
        steps.add(step("api-find", 5, "A API procura uma rota com esse endereço. Encontrou: é a que você escreveu.", code,
            state(1, route, log, loading(route), List.of(clerk("desk", null), visitor("counter", null)), "GET " + route, "rota encontrada")));
        steps.add(step("api-run", 7, "Só agora a função é executada. Ela busca a lista e a devolve com return.", code,
            state(1, route, log, loading(route), List.of(clerk("shelf", null), visitor("counter", null)), "listar_livros()", "3 livros")));
        log.add(access(46056, route, "200 OK"));
        var answered = state(1, route, log, json(route, 200, "OK", BOOKS), List.of(clerk("desk", "3 livros"), visitor("counter", null)), "GET " + route, "200 OK");
        steps.add(step("api-answer", 0, "O FastAPI transforma a lista em JSON e responde com o código 200, que quer dizer “deu certo”.", code, result(answered, "a lista de livros")));
        steps.add(step("api-again", 0, "Parte 2. Você recebeu a resposta, e o servidor continua ligado, à espera do próximo pedido.", code,
            state(2, route, log, json(route, 200, "OK", BOOKS), List.of(visitor("home", "3 livros"), clerk("desk", null)), "biblioteca", "aberta")));
        var asking = state(2, route, log, json(route, 200, "OK", BOOKS), List.of(visitor("home", null), clerk("desk", null)), "GET", "?");
        steps.add(step("api-other", 0, "Agora peça um endereço que você não criou no main.py. O que será que a API responde?", code,
            new LibraryState(2, true, route, asking.console(), asking.browser(), asking.people(), asking.display(), null, true)));
        return steps;
    }

    // --- Parte 2: o endereço que não existe

    private static List<LibraryStep> secondPart(String route, String address) {
        var code = code(route);
        var log = new ArrayList<>(START);
        log.add(access(46056, route, "200 OK"));
        var steps = new ArrayList<LibraryStep>();
        steps.add(step("missing-ask", 0, "O navegador faz o pedido normalmente. Ele não sabe quais rotas a API tem.", code,
            state(2, route, log, loading(address), List.of(visitor("counter", "GET"), clerk("desk", null)), "GET " + address, "pedido feito")));
        steps.add(step("missing-search", 5, "A API compara " + address + " com as rotas que conhece. Só existe " + route + ", então nenhuma função é executada.", code,
            state(2, route, log, loading(address), List.of(clerk("desk", null), visitor("counter", null)), "GET " + address, "sem rota")));
        log.add(access(46064, address, "404 Not Found"));
        steps.add(step("missing-answer", 0, "A resposta vem com o código 404, “não encontrado”. O servidor não quebrou: ele respondeu e continua ligado.", code,
            result(state(2, route, log, json(address, 404, "Not Found", NOT_FOUND), List.of(clerk("desk", "404"), visitor("counter", null)), "GET " + address, "404 Not Found"), "erro 404")));
        log.add(access(46100, "/docs", "200 OK"));
        steps.add(step("missing-docs", 0, "Para saber quais endereços existem, abra /docs. O FastAPI cria essa página sozinho, a partir do seu código.", code,
            state(2, route, log, new BrowserView("DOCS", HOST + "/docs", 200, "OK", "GET " + route + " Listar Livros"), List.of(clerk("desk", null), visitor("counter", null)), "GET /docs", "200 OK")));
        return steps;
    }

    // --- Exemplos de erro

    private static List<LibraryStep> undecorated() {
        var code = new ArrayList<>(code("/livros"));
        code.remove(4);
        var log = new ArrayList<>(START);
        var start = step("undecorated-start", 5, "A função está pronta, mas falta o @app.get em cima dela. O servidor liga assim mesmo, sem reclamar.", code,
            state(1, null, log, null, List.of(visitor("home", null), clerk("desk", null)), "listar_livros()", "sem endereço"));
        log.add(access(46056, "/livros", "404 Not Found"));
        return List.of(start,
            step("undecorated-error", 5, "Sem @app.get, a função não tem endereço. A API não conhece /livros e responde 404.", code,
                state(1, null, log, json("/livros", 404, "Not Found", NOT_FOUND), List.of(visitor("counter", "GET"), clerk("desk", null)), "GET /livros", "404 Not Found")),
            step("undecorated-fixed", 5, "Escreva @app.get(\"/livros\") na linha logo acima da função. Ao salvar, o servidor recarrega, e a rota passa a existir.", code("/livros"),
                state(1, "/livros", with(START, access(46056, "/livros", "404 Not Found"), "WARNING:  WatchFiles detected changes in 'main.py'. Reloading...", "INFO:     Application startup complete.", access(46064, "/livros", "200 OK")),
                    json("/livros", 200, "OK", BOOKS), List.of(visitor("counter", null), clerk("desk", "3 livros")), "GET /livros", "200 OK")));
    }

    private static List<LibraryStep> typo() {
        var code = code("/livros");
        return List.of(
            step("typo-start", 5, "No código, a rota é /livros, no plural. No navegador, alguém digitou /livro.", code,
                state(1, "/livros", START, null, List.of(visitor("home", null), clerk("desk", null)), "GET /livro", "falta o s")),
            step("typo-error", 5, "Uma letra já faz outro endereço. /livro e /Livros também não são /livros: a resposta é 404.", code,
                state(1, "/livros", with(START, access(46056, "/livro", "404 Not Found")), json("/livro", 404, "Not Found", NOT_FOUND), List.of(visitor("counter", "GET"), clerk("desk", null)), "GET /livro", "404 Not Found")),
            step("typo-fixed", 5, "Copie o endereço como está no @app.get. Na dúvida, confira a lista em /docs.", code,
                state(1, "/livros", with(START, access(46056, "/livro", "404 Not Found"), access(46064, "/livros", "200 OK")), json("/livros", 200, "OK", BOOKS), List.of(visitor("counter", null), clerk("desk", "3 livros")), "GET /livros", "200 OK")));
    }

    private static List<LibraryStep> offline() {
        var code = code("/livros");
        var stopped = new ServerCommand("fastapi dev", with(START, "^C", "INFO:     Shutting down", "INFO:     Application shutdown complete."), false);
        var closed = new LibraryState(1, false, "/livros", List.of(stopped), null, List.of(visitor("home", null)), List.of("biblioteca", "fechada"), null, false);
        return List.of(
            new LibraryStep("offline-start", 0, "Alguém apertou Ctrl+C no terminal, e o servidor desligou. O código continua certo, mas não há ninguém no balcão.", code, closed),
            new LibraryStep("offline-error", 0, "O navegador nem consegue fazer o pedido. Repare: não é 404. Para existir um código de resposta, alguém precisa responder.", code,
                new LibraryState(1, false, "/livros", List.of(stopped), new BrowserView("OFFLINE", HOST + "/livros", null, null, "ERR_CONNECTION_REFUSED"), List.of(visitor("counter", "GET")), List.of("GET /livros", "sem servidor"), null, false)),
            new LibraryStep("offline-fixed", 0, "Ligue de novo com fastapi dev e deixe esse terminal aberto enquanto usa a API.", code,
                new LibraryState(1, true, "/livros", List.of(stopped, new ServerCommand("fastapi dev", with(START, access(46056, "/livros", "200 OK")), false)), json("/livros", 200, "OK", BOOKS),
                    List.of(visitor("counter", null), clerk("desk", "3 livros")), List.of("GET /livros", "200 OK"), null, false)));
    }

    // --- Peças comuns

    private static List<String> code(String route) {
        return List.of("from fastapi import FastAPI", "", "app = FastAPI()", "", "@app.get(\"" + route + "\")", "def listar_livros():", "    return [\"Dom Casmurro\", \"O Quinze\", \"Vidas Secas\"]");
    }

    /** Linha que o servidor escreve a cada pedido; o número depois do endereço muda a cada conexão. */
    private static String access(int port, String path, String status) { return "INFO:     127.0.0.1:" + port + " - \"GET " + path + " HTTP/1.1\" " + status; }

    private static List<String> with(List<String> lines, String... more) {
        var all = new ArrayList<>(lines);
        all.addAll(List.of(more));
        return all;
    }

    private static BrowserView loading(String path) { return new BrowserView("LOADING", HOST + path, null, null, null); }

    private static BrowserView json(String path, int status, String reason, String body) { return new BrowserView("JSON", HOST + path, status, reason, body); }

    private static LibraryPerson visitor(String place, String carry) { return new LibraryPerson("visitor", place, carry); }

    private static LibraryPerson clerk(String place, String carry) { return new LibraryPerson("clerk", place, carry); }

    private static LibraryState state(int part, String route, List<String> log, BrowserView browser, List<LibraryPerson> people, String request, String answer) {
        return new LibraryState(part, true, route, List.of(new ServerCommand("fastapi dev", List.copyOf(log), false)), browser, people, List.of(request, answer), null, false);
    }

    private static LibraryState show(LibraryState s, String first, String second) { return new LibraryState(s.part(), s.open(), s.route(), s.console(), s.browser(), s.people(), List.of(first, second), null, false); }

    private static LibraryState result(LibraryState s, String result) { return new LibraryState(s.part(), s.open(), s.route(), s.console(), s.browser(), s.people(), s.display(), result, false); }

    private static LibraryStep step(String id, int line, String caption, List<String> code, LibraryState state) { return new LibraryStep(id, line, caption, code, state); }
}
