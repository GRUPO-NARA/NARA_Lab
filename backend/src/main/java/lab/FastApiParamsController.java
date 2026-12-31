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

import static lab.LibraryOutput.*;

/**
 * Aula 2 de FastAPI: parâmetros nas estantes da biblioteca, em três partes. O aluno pede um livro pelo número, filtra a lista
 * pelo autor e pede um número que não é número. Nenhum Python é executado: as respostas são montadas aqui, no formato do FastAPI 0.170.
 */
@RestController
@RequestMapping("/api/fastapi")
@Tag(name = "Módulo — FastAPI")
public class FastApiParamsController {
    record Book(int id, String title, String author) {
        String json() { return "{\"id\":" + id + ",\"titulo\":\"" + title + "\",\"autor\":\"" + author + "\"}"; }
        String python() { return "    {\"id\": " + id + ", \"titulo\": \"" + title + "\", \"autor\": \"" + author + "\"},"; }
    }
    private static final List<Book> BOOKS = List.of(new Book(1, "Dom Casmurro", "Machado"), new Book(2, "O Quinze", "Rachel"), new Book(3, "Quincas Borba", "Machado"));
    private static final List<String> AUTHORS = List.of("Machado", "Rachel", "Clarice"), TEXTS = List.of("dois", "2.5");
    private static final List<LibraryPerson> WAITING = List.of(visitor("home", null), clerk("desk", null));
    private static final String INVALID = "Unprocessable Entity";

    record BookRequest(@Schema(description = "Número do livro pedido.", allowableValues = {"1", "2", "3"}, requiredMode = Schema.RequiredMode.REQUIRED) Integer book) {}

    record FilterRequest(
        @Schema(description = "O mesmo número da parte 1.", allowableValues = {"1", "2", "3"}, requiredMode = Schema.RequiredMode.REQUIRED) Integer book,
        @Schema(description = "Autor do filtro da parte 2.", allowableValues = {"Machado", "Rachel", "Clarice"}, requiredMode = Schema.RequiredMode.REQUIRED) String author) {}

    record ParamsRequest(
        @Schema(description = "O mesmo número da parte 1.", allowableValues = {"1", "2", "3"}, requiredMode = Schema.RequiredMode.REQUIRED) Integer book,
        @Schema(description = "O mesmo autor da parte 2.", allowableValues = {"Machado", "Rachel", "Clarice"}, requiredMode = Schema.RequiredMode.REQUIRED) String author,
        @Schema(description = "O que vai no lugar do número na parte 3; não é um inteiro.", allowableValues = {"dois", "2.5"}, requiredMode = Schema.RequiredMode.REQUIRED) String number) {}

    @Schema(description = "Situação ao fim da etapa. looking é o livro conferido agora; found, os que a função já separou; result, o que o palpite compara.")
    record ShelfState(int part, boolean open, @Schema(description = "Rota em uso.") String route, @Schema(types = {"integer", "null"}) Integer looking, List<Integer> found, List<ServerCommand> console,
                      @Schema(types = {"object", "null"}) BrowserView browser, List<LibraryPerson> people, List<String> display, @Schema(types = {"string", "null"}) String result, boolean waiting) {}

    @Schema(description = "code mostra só a parte do main.py em uso. line é a linha em execução; 0 quando a etapa acontece fora do código.")
    record ShelfStep(String id, int line, String caption, List<String> code, ShelfState state) {}

    @Schema(description = "Abertura até a escolha do número e três exemplos: nomes diferentes, ordem das rotas e livro que não existe. Não contam como aula vista.")
    record ParamsPreview(List<ShelfStep> opening, List<ShelfStep> names, List<ShelfStep> order, List<ShelfStep> ghost) {}

    record ParamsRun(List<ShelfStep> steps) {}

    @GetMapping("/params/state")
    @Operation(summary = "Abrir a aula de parâmetros", description = "Retorna as etapas até a escolha do livro e os exemplos de erro.")
    public ParamsPreview opening() { return new ParamsPreview(before(), names(), order(), ghost()); }

    /** Partes 1 e 2 não são a rota avaliada: por isso, não criam execução nem liberam o quiz. */
    @PostMapping("/params-path/simulations")
    @Operation(summary = "Pedir um livro pelo número",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = BookRequest.class), examples = @ExampleObject(name = "Livro 2", value = "{\"book\":2}"))))
    @ApiResponse(responseCode = "200", description = "Sequência da parte 1.", content = @Content(schema = @Schema(implementation = ParamsRun.class)))
    @ApiResponse(responseCode = "400", description = "Número fora da lista.", content = @Content)
    public ParamsRun path(@RequestBody BookRequest request) { return new ParamsRun(firstPart(book(request.book()))); }

    @PostMapping("/params-query/simulations")
    @Operation(summary = "Filtrar a lista pelo autor",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = FilterRequest.class), examples = @ExampleObject(name = "Livros de Machado", value = "{\"book\":2,\"author\":\"Machado\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das partes 1 e 2.", content = @Content(schema = @Schema(implementation = ParamsRun.class)))
    @ApiResponse(responseCode = "400", description = "Número ou autor fora da lista.", content = @Content)
    public ParamsRun query(@RequestBody FilterRequest request) { return new ParamsRun(twoParts(book(request.book()), author(request.author()))); }

    /** Sequência inteira: começa pelas etapas das partes anteriores, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/params/simulations")
    @Operation(summary = "Pedir um número que não é número e executar as três partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = ParamsRequest.class), examples = @ExampleObject(name = "Texto no lugar do número", value = "{\"book\":2,\"author\":\"Machado\",\"number\":\"dois\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das três partes.", content = @Content(schema = @Schema(implementation = ParamsRun.class)))
    @ApiResponse(responseCode = "400", description = "Número, autor ou texto fora da lista.", content = @Content)
    public ParamsRun complete(@RequestBody ParamsRequest request) {
        var book = book(request.book());
        var author = author(request.author());
        if (request.number() == null || !TEXTS.contains(request.number())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha um dos endereços da lista.");
        var steps = new ArrayList<>(twoParts(book, author));
        steps.addAll(thirdPart(book, author, request.number()));
        return new ParamsRun(steps);
    }

    private static Book book(Integer number) {
        if (number == null || number < 1 || number > BOOKS.size()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha um dos números da lista.");
        return BOOKS.get(number - 1);
    }
    private static String author(String name) {
        if (name == null || !AUTHORS.contains(name)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha um dos autores da lista.");
        return name;
    }

    // --- Parte 1: um livro pelo número

    private static List<ShelfStep> before() {
        var code = bookCode();
        return List.of(
            step("param-list", 1, "A API agora guarda uma lista de dicionários. Cada livro tem um número próprio, o id. O começo do main.py é o mesmo da aula 1.", listCode(),
                state(1, START, null, WAITING, "livros", "3 na estante")),
            step("param-path", 2, "As chaves marcam um espaço que muda. livro_id é um parâmetro de caminho: uma rota só atende /livros/1, /livros/2 e assim por diante.", code,
                state(1, START, null, WAITING, "/livros/{livro_id}", "uma rota só")),
            step("param-type", 3, "A função recebe o valor com o mesmo nome. O int avisa ao FastAPI: aqui só serve um número inteiro.", code,
                state(1, START, null, WAITING, "livro_id", "int")),
            step("param-book", 0, "O servidor está ligado. Olhe os números na estante e peça um livro pelo número.", code, ask(state(1, START, null, WAITING, "GET /livros/", "?"))));
    }

    private static List<ShelfStep> firstPart(Book book) {
        var code = bookCode();
        var path = "/livros/" + book.id();
        var steps = new ArrayList<>(before());
        steps.add(step("param-ask", 0, "O navegador pede " + path + ". O número vai dentro do próprio endereço.", code,
            state(1, START, loading(path), List.of(visitor("counter", "GET"), clerk("desk", null)), "GET " + path, "pedido feito")));
        steps.add(step("param-convert", 3, "No endereço, tudo é texto. O FastAPI vê o int, transforma \"" + book.id() + "\" no número " + book.id() + " e só então chama a função.", code,
            state(1, START, loading(path), List.of(clerk("desk", null), visitor("counter", null)), "livro_id", String.valueOf(book.id()))));
        for (var one : BOOKS.subList(0, book.id())) {
            boolean same = one.id() == book.id();
            steps.add(step(one.id() == 1 ? "param-check" : "param-check-next", 5, (one.id() == 1 ? "O for começa pelo primeiro livro. " : "Próximo livro. ") + "O id " + one.id() + " é igual a " + book.id() + "? " + (same ? "É: achou." : "Não. O for continua."), code,
                look(state(1, START, loading(path), List.of(clerk("b" + one.id(), null), visitor("counter", null)), one.id() + " == " + book.id(), same ? "True" : "False"), one.id(), same ? List.of(book.id()) : List.of())));
        }
        var log = with(START, access(46056, path, "200 OK"));
        steps.add(step("param-answer", 6, "O return devolve só esse livro. O dicionário vira JSON, e o código é 200.", code,
            result(look(state(1, log, json(path, 200, "OK", book.json()), List.of(clerk("desk", book.title()), visitor("counter", null)), "GET " + path, "200 OK"), null, List.of(book.id())), book.title())));
        var filter = filterCode();
        steps.add(step("filter-route", 3, "Parte 2. Esta rota não tem chaves. Como autor não está no caminho, ele vira um parâmetro de consulta: vem depois do ?. Sem ele, vale o padrão, o texto vazio.", filter,
            state(2, log, json(path, 200, "OK", book.json()), List.of(visitor("home", book.title()), clerk("desk", null)), "/livros?autor=", "opcional")));
        steps.add(step("filter-author", 0, "Agora filtre a lista pelo autor. Quantos livros vão voltar?", filter,
            ask(state(2, log, json(path, 200, "OK", book.json()), WAITING, "GET /livros?autor=", "?"))));
        return steps;
    }

    // --- Parte 2: a lista filtrada

    private static List<ShelfStep> twoParts(Book book, String author) {
        var code = filterCode();
        var path = "/livros?autor=" + author;
        var found = BOOKS.stream().filter(one -> one.author().equals(author)).toList();
        var kept = found.stream().map(Book::id).toList();
        var count = found.isEmpty() ? "nenhum livro" : found.size() == 1 ? "1 livro" : found.size() + " livros";
        var steps = new ArrayList<>(firstPart(book));
        var log = with(START, access(46056, "/livros/" + book.id(), "200 OK"));
        steps.add(step("filter-ask", 0, "O navegador pede " + path + ". Antes do ? está a rota. Depois dele, o nome do parâmetro e o valor.", code,
            state(2, log, loading(path), List.of(visitor("counter", "GET"), clerk("desk", null)), "GET /livros", "autor=" + author)));
        steps.add(step("filter-scan", 7, "Agora é preciso olhar a estante inteira, porque pode haver mais de um livro. O for começa pelo primeiro.", code,
            look(state(2, log, loading(path), List.of(clerk("b1", null), visitor("counter", null)), "autor", author), 1, List.of())));
        steps.add(step("filter-run", 8, "O for passou por todos os livros e guardou em achados " + (found.isEmpty() ? "os de " + author + ". Não há nenhum, então a lista fica vazia." : found.size() == 1 ? "o único de " + author + "." : "os dois de " + author + "."), code,
            look(state(2, log, loading(path), List.of(clerk("b3", null), visitor("counter", null)), "achados", count), null, kept)));
        log.add(access(46064, path, "200 OK"));
        steps.add(step("filter-answer", 10, found.isEmpty() ? "A resposta é [], uma lista vazia, com código 200. Não é erro: a API procurou e não havia livros." : "A resposta é uma lista, mesmo com um livro só. O código é 200.", code,
            result(look(state(2, log, json(path, 200, "OK", "[" + String.join(",", found.stream().map(Book::json).toList()) + "]"), List.of(clerk("desk", found.isEmpty() ? "[ ]" : count), visitor("counter", null)), "GET /livros", "200 OK"), null, kept), count)));
        var last = steps.get(steps.size() - 1).state().browser();
        var again = bookCode();
        steps.add(step("type-again", 3, "Parte 3. De volta à primeira rota: ela só aceita um número inteiro, por causa do int.", again, state(3, log, last, WAITING, "livro_id", "int")));
        steps.add(step("type-bad", 0, "Agora peça um livro com um número que não é inteiro. O que será que a API responde?", again, ask(state(3, log, last, WAITING, "GET /livros/", "?"))));
        return steps;
    }

    // --- Parte 3: o tipo errado

    private static List<ShelfStep> thirdPart(Book book, String author, String number) {
        var code = bookCode();
        var path = "/livros/" + number;
        var log = with(START, access(46056, "/livros/" + book.id(), "200 OK"), access(46064, "/livros?autor=" + author, "200 OK"));
        var steps = new ArrayList<ShelfStep>();
        steps.add(step("type-ask", 0, "O endereço combina com a rota: " + number + " entra no lugar de livro_id. Por isso, não será um 404.", code,
            state(3, log, loading(path), List.of(visitor("counter", "GET"), clerk("desk", null)), "GET " + path, "pedido feito")));
        steps.add(step("type-check", 3, "O FastAPI tenta transformar \"" + number + "\" em número inteiro e não consegue. A função nem é executada: a atendente não sai do balcão.", code,
            state(3, log, loading(path), List.of(clerk("desk", null), visitor("counter", null)), "int(\"" + number + "\")", "não serve")));
        log.add(access(46072, path, "422 " + INVALID));
        var answered = state(3, log, json(path, 422, INVALID, invalid("int_parsing", "path", "livro_id", "Input should be a valid integer, unable to parse string as an integer", "\"" + number + "\"")),
            List.of(clerk("desk", "422"), visitor("counter", null)), "GET " + path, "erro 422");
        steps.add(step("type-answer", 0, "A resposta é 422: a rota existe, mas o valor enviado não serve. Você não escreveu nenhum if para isso; bastou o int.", code, result(answered, "erro 422")));
        steps.add(step("type-read", 0, "Leia a resposta por partes: loc diz onde está o problema, em livro_id; msg diz o que era esperado; input mostra o que chegou.", code, answered));
        return steps;
    }

    // --- Exemplos de erro

    private static List<ShelfStep> names() {
        var code = new ArrayList<>(bookCode());
        code.set(2, "def buscar_livro(id: int):");
        code.set(4, "        if livro[\"id\"] == id:");
        var failed = with(START, access(46056, "/livros/2", "422 " + INVALID));
        return List.of(
            step("names-start", 3, "Na rota está {livro_id}. Na função, alguém escreveu só id. O servidor liga sem reclamar.", code, state(1, START, null, WAITING, "{livro_id}", "id")),
            step("names-error", 3, "Para o FastAPI, id é outro parâmetro. Como não está no caminho, ele o procura depois do ?, não acha e responde 422. Em loc, query quer dizer consulta.", code,
                state(1, failed, json("/livros/2", 422, INVALID, invalid("missing", "query", "id", "Field required", "null")), List.of(visitor("counter", "GET"), clerk("desk", "422")), "falta", "id")),
            step("names-fixed", 3, "Use o mesmo nome nas chaves da rota e na função. Ao salvar, o servidor recarrega, e o livro volta.", bookCode(),
                look(state(1, with(failed, RELOADING, READY, access(46064, "/livros/2", "200 OK")), json("/livros/2", 200, "OK", BOOKS.get(1).json()), List.of(visitor("counter", null), clerk("desk", "O Quinze")), "GET /livros/2", "200 OK"), null, List.of(2))));
    }

    private static List<ShelfStep> order() {
        var number = List.of("@app.get(\"/livros/{livro_id}\")", "def buscar_livro(livro_id: int):", "    ...");
        var fresh = List.of("@app.get(\"/livros/novos\")", "def livros_novos():", "    return [\"Quincas Borba\"]");
        var wrong = join(number, fresh);
        var failed = with(START, access(46056, "/livros/novos", "422 " + INVALID));
        return List.of(
            step("order-start", 5, "Há uma rota nova, /livros/novos, escrita depois de /livros/{livro_id}. As reticências estão no lugar do código que você já viu.", wrong, state(1, START, null, WAITING, "/livros/novos", "é a segunda")),
            step("order-error", 1, "O FastAPI confere as rotas de cima para baixo. A primeira já combina: ele entende novos como livro_id, não consegue fazer um número e responde 422.", wrong,
                state(1, failed, json("/livros/novos", 422, INVALID, invalid("int_parsing", "path", "livro_id", "Input should be a valid integer, unable to parse string as an integer", "\"novos\"")), List.of(visitor("counter", "GET"), clerk("desk", "422")), "livro_id", "novos?")),
            step("order-fixed", 1, "Coloque a rota de endereço fixo antes da que tem chaves. Assim, /livros/novos é encontrada primeiro.", join(fresh, number),
                look(state(1, with(failed, RELOADING, READY, access(46064, "/livros/novos", "200 OK")), json("/livros/novos", 200, "OK", "[\"Quincas Borba\"]"), List.of(visitor("counter", null), clerk("desk", "1 livro")), "GET /livros/novos", "200 OK"), null, List.of(3))));
    }

    private static List<ShelfStep> ghost() {
        var code = bookCode();
        var answered = state(1, with(START, access(46056, "/livros/99", "200 OK")), json("/livros/99", 200, "OK", "null"), List.of(clerk("desk", "null"), visitor("counter", null)), "GET /livros/99", "200 OK");
        return List.of(
            step("ghost-start", 4, "99 é um número inteiro, então o FastAPI aceita e chama a função. A atendente confere os três livros.", code,
                state(1, START, loading("/livros/99"), List.of(visitor("counter", "GET"), clerk("b3", null)), "livro_id", "99")),
            step("ghost-error", 6, "O for acabou sem achar, e o return nunca foi executado. Uma função sem return devolve None, que em JSON é null.", code, answered),
            step("ghost-later", 0, "O problema está no código 200: quem pediu acha que deu certo. O certo seria 404. Você vai aprender a responder assim na aula 4.", code, answered));
    }

    // --- Peças comuns

    private static List<String> listCode() {
        var code = new ArrayList<String>();
        code.add("livros = [");
        BOOKS.forEach(book -> code.add(book.python()));
        code.add("]");
        return code;
    }

    /** Depois da primeira etapa, a lista vira um comentário: assim, código e navegador cabem juntos na tela. */
    private static List<String> bookCode() {
        return List.of("# a lista livros continua aqui em cima", "@app.get(\"/livros/{livro_id}\")", "def buscar_livro(livro_id: int):", "    for livro in livros:", "        if livro[\"id\"] == livro_id:", "            return livro");
    }

    private static List<String> filterCode() {
        return List.of("# a lista e a rota da parte 1 ficam aqui em cima", "@app.get(\"/livros\")", "def listar_livros(autor: str = \"\"):", "    if autor == \"\":", "        return livros",
            "    achados = []", "    for livro in livros:", "        if livro[\"autor\"] == autor:", "            achados.append(livro)", "    return achados");
    }

    private static List<String> join(List<String> first, List<String> second) {
        var all = with(first, "");
        all.addAll(second);
        return all;
    }

    private static String invalid(String type, String where, String name, String message, String input) {
        return "{\"detail\":[{\"type\":\"" + type + "\",\"loc\":[\"" + where + "\",\"" + name + "\"],\"msg\":\"" + message + "\",\"input\":" + input + "}]}";
    }

    private static ShelfState state(int part, List<String> log, BrowserView browser, List<LibraryPerson> people, String request, String answer) {
        return new ShelfState(part, true, part == 2 ? "/livros" : "/livros/{livro_id}", null, List.of(), List.of(new ServerCommand("fastapi dev", List.copyOf(log), false)), browser, people, List.of(request, answer), null, false);
    }

    private static ShelfState look(ShelfState s, Integer looking, List<Integer> found) { return new ShelfState(s.part(), true, s.route(), looking, found, s.console(), s.browser(), s.people(), s.display(), s.result(), s.waiting()); }

    private static ShelfState result(ShelfState s, String result) { return new ShelfState(s.part(), true, s.route(), s.looking(), s.found(), s.console(), s.browser(), s.people(), s.display(), result, false); }

    private static ShelfState ask(ShelfState s) { return new ShelfState(s.part(), true, s.route(), s.looking(), s.found(), s.console(), s.browser(), s.people(), s.display(), null, true); }

    private static ShelfStep step(String id, int line, String caption, List<String> code, ShelfState state) { return new ShelfStep(id, line, caption, code, state); }
}
