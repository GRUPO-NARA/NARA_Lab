package lab;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lab.LogicVariablesController.Variable;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * Aula 6 de Lógica: estruturas de dados no almoxarifado, em duas partes. Na primeira o aluno escolhe a posição de uma lista;
 * na segunda, faz um pedido a um dicionário. A tupla aparece em um dos exemplos de erro. As etapas são calculadas aqui e nenhum código é executado.
 */
@RestController
@RequestMapping("/api/logic")
@Tag(name = "Módulo — Lógica de Programação")
public class LogicStructuresController {
    private static final String BLANK = "____";
    private static final List<String> PIECES = List.of("cabo", "sensor", "placa", "motor");
    private static final List<Box> STOCK = List.of(new Box("cabo", 5), new Box("sensor", 2), new Box("placa", 0));

    record ListRequest(@Schema(description = "Posição da lista, de 0 a 3.", requiredMode = Schema.RequiredMode.REQUIRED) String position) {}

    record StructuresRequest(
        @Schema(description = "A mesma posição enviada na parte 1.", requiredMode = Schema.RequiredMode.REQUIRED) String position,
        @Schema(description = "Peça pedida na parte 2.", allowableValues = {"cabo", "sensor", "placa", "motor"}, requiredMode = Schema.RequiredMode.REQUIRED) String order,
        @Schema(description = "Quantidade pedida, de 1 a 9.", requiredMode = Schema.RequiredMode.REQUIRED) String quantity) {}

    @Schema(description = "Caixa da prateleira, na ordem da esquerda para a direita. count só existe no dicionário.")
    record Box(String name, @Schema(types = {"integer", "null"}) Integer count) {}

    @Schema(description = "helper é quem cuida da prateleira; client, quem faz o pedido. s0 a s3 são os lugares em frente às caixas; exit quer dizer que a pessoa sai nesta etapa.")
    record Person(@Schema(allowableValues = {"helper", "client"}) String person,
                  @Schema(allowableValues = {"home", "s0", "s1", "s2", "s3", "desk", "counter", "exit"}) String place,
                  @Schema(types = {"string", "null"}, description = "Caixa na mão ao fim da etapa.") String carry) {}

    @Schema(description = "Situação ao fim da etapa. slot é a posição da prateleira em destaque; locked indica uma tupla, que não pode mudar.")
    record StructuresState(int part, List<Variable> variables, List<String> active, List<String> output, List<String> display, List<Integer> skipped,
                           List<Box> shelf, @Schema(types = {"integer", "null"}) Integer slot, boolean locked, List<Person> people, boolean waiting,
                           @Schema(types = {"string", "null"}) String error) {}

    record StructuresStep(String id, @Schema(description = "Linha em execução, a partir de 1.") int line,
                          String caption, List<String> code, StructuresState state) {}

    @Schema(description = "Abertura até a posição e três exemplos de erro: posição, chave e tupla. Não contam como aula vista.")
    record StructuresPreview(List<StructuresStep> opening, List<StructuresStep> position, List<StructuresStep> key, List<StructuresStep> tuple) {}

    record StructuresRun(List<StructuresStep> steps) {}

    @GetMapping("/structures/state")
    @Operation(summary = "Abrir a aula de estruturas de dados",
        description = "Retorna as etapas até a posição incompleta e os exemplos de IndexError, KeyError e mudança em tupla.")
    public StructuresPreview opening() {
        return new StructuresPreview(before(), wrongPosition(), wrongKey(), tuple());
    }

    /** Parte 1 completa e a abertura da parte 2. Não é a rota avaliada: por isso, não cria execução nem libera o quiz. */
    @PostMapping("/structures-list/simulations")
    @Operation(summary = "Escolher a posição e executar a parte da lista",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = ListRequest.class), examples = @ExampleObject(name = "Terceira peça", value = "{\"position\":\"2\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência da parte 1.", content = @Content(schema = @Schema(implementation = StructuresRun.class)))
    @ApiResponse(responseCode = "400", description = "Posição fora da lista.", content = @Content)
    public StructuresRun list(@RequestBody ListRequest request) {
        return new StructuresRun(firstPart(number(request.position(), 0, 3, "A posição")));
    }

    /** Sequência inteira: começa pelas etapas da parte 1, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/structures/simulations")
    @Operation(summary = "Fazer o pedido e executar as duas partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = StructuresRequest.class), examples = {
                @ExampleObject(name = "Entrega", value = "{\"position\":\"2\",\"order\":\"cabo\",\"quantity\":\"2\"}"),
                @ExampleObject(name = "Estoque insuficiente", value = "{\"position\":\"2\",\"order\":\"sensor\",\"quantity\":\"4\"}"),
                @ExampleObject(name = "Peça não cadastrada", value = "{\"position\":\"2\",\"order\":\"motor\",\"quantity\":\"1\"}")})))
    @ApiResponse(responseCode = "200", description = "Sequência das duas partes.", content = @Content(schema = @Schema(implementation = StructuresRun.class)))
    @ApiResponse(responseCode = "400", description = "Posição, peça ou quantidade fora das opções.", content = @Content)
    public StructuresRun complete(@RequestBody StructuresRequest request) {
        int position = number(request.position(), 0, 3, "A posição");
        if (request.order() == null || !PIECES.contains(request.order()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha cabo, sensor, placa ou motor.");
        int quantity = number(request.quantity(), 1, 9, "A quantidade");
        var steps = new ArrayList<>(firstPart(position));
        steps.addAll(secondPart(request.order(), quantity));
        return new StructuresRun(steps);
    }

    private static int number(String text, int min, int max, String name) {
        String value = text == null ? "" : text.strip();
        if (!value.matches("[0-9]") || Integer.parseInt(value) < min || Integer.parseInt(value) > max)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, name + " vai de " + min + " a " + max + ".");
        return Integer.parseInt(value);
    }

    // --- Parte 1: lista

    private static List<StructuresStep> before() {
        var code = listing(BLANK);
        return List.of(
            step("list-create", 1, "A lista guarda três peças em uma variável só, na ordem. A contagem das posições começa no 0.",
                code, first(3, List.of("pecas", "3 peças"), null, helper("home", "motor"), null, List.of())),
            step("list-append", 2, "O append coloca mais um item, sempre no fim da lista. O motor ficou na posição 3.",
                code, first(4, List.of("append", "motor"), 3, helper("s3", null), null, List.of())),
            new StructuresStep("position-blank", 3, "Escolha uma posição e diga o que você acha que vai aparecer.",
                code, waiting(first(4, List.of("pecas[?]", "?"), null, helper("s3", null), null, List.of()))));
    }

    private static List<StructuresStep> firstPart(int position) {
        var code = listing(String.valueOf(position));
        var steps = new ArrayList<>(before());
        String piece = PIECES.get(position);
        var output = new ArrayList<>(List.of(piece));
        steps.add(step("list-read", 3, "Na posição " + position + " está: " + piece + ". Ler não tira a peça da lista.",
            code, first(4, List.of("pecas[" + position + "]", piece), position, helper("s" + position, null), null, output)));
        output.add("Total: 4");
        steps.add(step("list-count", 4, "O len conta os itens: são 4, nas posições 0, 1, 2 e 3.",
            code, first(4, List.of("len(pecas)", "4"), null, helper("s" + position, null), null, output)));
        steps.add(step("list-for", 5, "O for também percorre uma lista. A cada volta, peca guarda o próximo item, sem precisar de posição.",
            code, first(4, List.of("for peca", "in pecas"), 0, helper("s0", null), "cabo", output)));
        for (int i = 0; i < PIECES.size(); i++) {
            output.add("- " + PIECES.get(i));
            steps.add(step("list-item", 6, i == 0 ? "Primeira volta: peca vale \"cabo\"." : i == 3 ? "Última volta: peca vale \"motor\". A lista acabou, e o for também."
                    : "O programa voltou ao for e pegou o próximo: peca vale \"" + PIECES.get(i) + "\".",
                code, first(4, List.of("peca", PIECES.get(i)), i, helper("s" + i, null), PIECES.get(i), output)));
        }
        var next = ordering(BLANK, BLANK);
        steps.add(step("stock-create", 1, "Parte 2, outro programa. O dicionário liga cada peça à sua quantidade: em vez de posição, você usa o nome.",
            next, second(List.of("estoque", "3 peças"), STOCK, null, null, null, List.of(), List.of(), helper("s3", null))));
        steps.add(new StructuresStep("order-blank", 2, "Bruno Raphael vai fazer um pedido. Escolha a peça e a quantidade, e diga o que vai acontecer.",
            next, waiting(second(List.of("pedido", "?"), STOCK, null, null, null, List.of(), List.of(), helper("s3", null)))));
        return steps;
    }

    private static List<String> listing(String position) {
        return List.of("pecas = [\"cabo\", \"sensor\", \"placa\"]", "pecas.append(\"motor\")", "print(pecas[" + position + "])",
            "print(\"Total:\", len(pecas))", "for peca in pecas:", "    print(\"-\", peca)");
    }

    // --- Parte 2: dicionário

    private static List<StructuresStep> secondPart(String order, int quantity) {
        var code = ordering(order, String.valueOf(quantity));
        var steps = new ArrayList<StructuresStep>();
        Integer stock = STOCK.stream().filter(box -> box.name().equals(order)).map(Box::count).findFirst().orElse(null);
        int slot = PIECES.indexOf(order);
        var client = new Person("client", "counter", null);
        steps.add(step("order-set", 2, "Bruno Raphael chegou ao balcão. O pedido ficou guardado: \"" + order + "\".",
            code, second(List.of("pedido", order), STOCK, null, order, null, List.of(), List.of(), helper("s3", null), client)));
        steps.add(step("amount-set", 3, "A quantidade pedida é " + quantity + ".",
            code, second(List.of("quantidade", "" + quantity), STOCK, null, order, quantity, List.of(), List.of(), helper("s3", null), client)));
        boolean missing = stock == null;
        steps.add(step("check-key", 4, missing ? "“not in” pergunta se o nome não está no dicionário. O motor não está: True."
                : "“not in” pergunta se o nome não está no dicionário. Mas " + order + " está, então a resposta é False.",
            code, second(List.of(order + " not in?", missing ? "True" : "False"), STOCK, slot, order, quantity, List.of(), missing ? List.of(6, 7, 8, 9, 10) : List.of(5), helper("s" + slot, null), client)));
        var leaving = new Person("client", "exit", null);
        if (missing) {
            steps.add(step("order-missing", 5, "O programa avisa e pula o resto. Sem essa pergunta, procurar o motor daria erro.",
                code, second(List.of("motor", "não cadastrada"), STOCK, slot, order, quantity, List.of("Peça não cadastrada"), List.of(6, 7, 8, 9, 10), helper("s" + slot, null), leaving)));
            return steps;
        }
        boolean enough = stock >= quantity;
        steps.add(step("check-amount", 6, "estoque[pedido] busca pelo nome e encontra " + stock + ". " + stock + " é maior ou igual a " + quantity + "? " + (enough ? "True." : "False."),
            code, second(List.of(stock + " >= " + quantity, enough ? "True" : "False"), STOCK, slot, order, quantity, List.of(), enough ? List.of(5, 9, 10) : List.of(5, 7, 8), helper("s" + slot, null), client)));
        if (!enough) {
            steps.add(step("order-short", 10, "Não há o suficiente. O programa mostra quanto tem, e o estoque não muda.",
                code, second(List.of("só temos", "" + stock), STOCK, slot, order, quantity, List.of("Só temos: " + stock), List.of(5, 7, 8), helper("s" + slot, null), leaving)));
            return steps;
        }
        int left = stock - quantity;
        var changed = STOCK.stream().map(box -> box.name().equals(order) ? new Box(order, left) : box).toList();
        steps.add(step("order-take", 7, "O valor guardado em \"" + order + "\" é trocado: de " + stock + " para " + left + ". As outras peças não mudam.",
            code, second(List.of(stock + " - " + quantity, "" + left), changed, slot, order, quantity, List.of(), List.of(5, 9, 10), helper("s" + slot, order), client)));
        steps.add(step("order-deliver", 8, "Pedido entregue. O programa mostra o que restou no dicionário.",
            code, second(List.of("restam", "" + left), changed, null, order, quantity, List.of("Entregue. Restam: " + left), List.of(5, 9, 10), helper("desk", null), new Person("client", "exit", order))));
        return steps;
    }

    private static List<String> ordering(String order, String quantity) {
        return List.of("estoque = " + dict(STOCK), "pedido = \"" + order + "\"", "quantidade = " + quantity,
            "if pedido not in estoque:", "    print(\"Peça não cadastrada\")",
            "elif estoque[pedido] >= quantidade:", "    estoque[pedido] = estoque[pedido] - quantidade", "    print(\"Entregue. Restam:\", estoque[pedido])",
            "else:", "    print(\"Só temos:\", estoque[pedido])");
    }

    // --- Exemplos de erro

    private static List<StructuresStep> wrongPosition() {
        var wrong = List.of("pecas = " + list(4), "print(pecas[4])");
        return List.of(
            step("position-start", 1, "A lista tem 4 peças. Parece natural pedir a posição 4, mas olhe os números da prateleira.",
                wrong, first(4, List.of("pecas", "4 peças"), null, helper("s0", null), null, List.of())),
            new StructuresStep("position-error", 2, "A contagem começa no 0, então a última posição é 3. A posição 4 não existe.",
                wrong, failed(first(4, List.of("pecas[4]", "erro"), null, helper("s3", null), null, List.of()), "IndexError: list index out of range")),
            step("position-fixed", 2, "Com 3, o programa encontra a última peça. pecas[-1] também serve: -1 é sempre a última.",
                List.of("pecas = " + list(4), "print(pecas[3])"), first(4, List.of("pecas[3]", "motor"), 3, helper("s3", null), null, List.of("motor"))));
    }

    private static List<StructuresStep> wrongKey() {
        var wrong = List.of("estoque = " + dict(STOCK), "print(estoque[\"motor\"])");
        return List.of(
            step("key-start", 1, "O dicionário tem cabo, sensor e placa. Vamos procurar uma peça que não está nele.",
                wrong, second(List.of("estoque", "3 peças"), STOCK, null, null, null, List.of(), List.of(), helper("s0", null))),
            new StructuresStep("key-error", 2, "Cada nome do dicionário se chama chave. A chave \"motor\" não existe, então o Python para.",
                wrong, failed(second(List.of("motor", "erro"), STOCK, 3, null, null, List.of(), List.of(), helper("s3", null)), "KeyError: 'motor'")),
            step("key-fixed", 5, "Pergunte antes com in. Como a chave não existe, o programa segue pelo else.",
                List.of("estoque = " + dict(STOCK), "if \"motor\" in estoque:", "    print(estoque[\"motor\"])", "else:", "    print(\"Não temos motor\")"),
                second(List.of("motor in?", "False"), STOCK, 3, null, null, List.of("Não temos motor"), List.of(3), helper("s3", null))));
    }

    /** A tupla é lida como a lista; só a tentativa de mudar um item dá erro. */
    private static List<StructuresStep> tuple() {
        var wrong = List.of("medidas = (30, 20)", "print(\"Largura:\", medidas[0])", "medidas[0] = 40", "print(\"Nova largura:\", medidas[0])");
        var fixed = List.of("medidas = [30, 20]", wrong.get(1), wrong.get(2), wrong.get(3));
        var shelf = List.of(new Box("30", null), new Box("20", null));
        return List.of(
            step("tuple-create", 1, "Com parênteses, você cria uma tupla: uma lista trancada. Aqui, a largura e a altura de uma caixa.",
                wrong, measures("tuple", "(30, 20)", List.of("tupla", "(30, 20)"), shelf, null, true, "home", List.of())),
            step("tuple-read", 2, "Ler funciona igual à lista: a posição 0 guarda 30.",
                wrong, measures("tuple", "(30, 20)", List.of("medidas[0]", "30"), shelf, 0, true, "s0", List.of("Largura: 30"))),
            new StructuresStep("tuple-error", 3, "Mudar não funciona. A tupla não aceita trocar, colocar nem tirar itens, e isso protege valores que não devem mudar.",
                wrong, failed(measures("tuple", "(30, 20)", List.of("medidas[0]", "trancada"), shelf, 0, true, "s0", List.of("Largura: 30")), "TypeError: 'tuple' object does not support item assignment")),
            step("tuple-fixed", 4, "Se o valor precisa mudar, use uma lista, com colchetes. Agora a troca funciona.",
                fixed, measures("list", "[40, 20]", List.of("lista", "[40, 20]"), List.of(new Box("40", null), shelf.get(1)), 0, false, "s0", List.of("Largura: 30", "Nova largura: 40"))));
    }

    private static StructuresState measures(String type, String value, List<String> display, List<Box> shelf, Integer slot, boolean locked, String place, List<String> output) {
        return new StructuresState(3, List.of(new Variable("medidas", value, type)), List.of("medidas"), output, display, List.of(), shelf, slot, locked, List.of(helper(place, null)), false, null);
    }

    // --- Peças comuns

    private static Person helper(String place, String carry) { return new Person("helper", place, carry); }

    private static String list(int size) {
        return PIECES.stream().limit(size).map(p -> "\"" + p + "\"").collect(Collectors.joining(", ", "[", "]"));
    }

    private static String dict(List<Box> stock) {
        return stock.stream().map(box -> "\"" + box.name() + "\": " + box.count()).collect(Collectors.joining(", ", "{", "}"));
    }

    private static StructuresState first(int size, List<String> display, Integer slot, Person helper, String piece, List<String> output) {
        var variables = new ArrayList<>(List.of(new Variable("pecas", list(size), "list")));
        if (piece != null) variables.add(new Variable("peca", "\"" + piece + "\"", "str"));
        return new StructuresState(1, variables, List.of(piece == null ? "pecas" : "peca"), List.copyOf(output), display, List.of(),
            IntStream.range(0, size).mapToObj(n -> new Box(PIECES.get(n), null)).toList(), slot, false, List.of(helper), false, null);
    }

    private static StructuresState second(List<String> display, List<Box> stock, Integer slot, String order, Integer quantity, List<String> output, List<Integer> skipped, Person... people) {
        var variables = new ArrayList<>(List.of(new Variable("estoque", dict(stock), "dict")));
        if (order != null) variables.add(new Variable("pedido", "\"" + order + "\"", "str"));
        if (quantity != null) variables.add(new Variable("quantidade", String.valueOf(quantity), "int"));
        String active = order != null && quantity == null ? "pedido" : quantity != null && display.getFirst().equals("quantidade") ? "quantidade" : "estoque";
        return new StructuresState(2, variables, List.of(active), output, display, skipped, stock, slot, false, List.of(people), false, null);
    }

    private static StructuresState waiting(StructuresState s) {
        return new StructuresState(s.part(), s.variables(), List.of(), s.output(), s.display(), s.skipped(), s.shelf(), s.slot(), s.locked(), s.people(), true, null);
    }

    private static StructuresState failed(StructuresState s, String error) {
        return new StructuresState(s.part(), s.variables(), s.active(), s.output(), s.display(), s.skipped(), s.shelf(), s.slot(), s.locked(), s.people(), false, error);
    }

    private static StructuresStep step(String id, int line, String caption, List<String> code, StructuresState state) {
        return new StructuresStep(id, line, caption, code, state);
    }
}
