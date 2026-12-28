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
 * Aula 5 de Lógica: repetição na impressora de crachás, em duas partes. Na primeira o aluno monta o range do for;
 * na segunda, informa a fila do while. As etapas são calculadas aqui e nenhum código é executado.
 */
@RestController
@RequestMapping("/api/logic")
@Tag(name = "Módulo — Lógica de Programação")
public class LogicLoopsController {
    static final int PLACES = 4;
    private static final String BLANK = "____", ON = "Impressora ligada", OFF = "Fim da impressão", EMPTY = "Fila vazia";

    record RangeRequest(
        @Schema(description = "De um a três números, na ordem do Python: fim; começo e fim; ou começo, fim e pulo. Começo de 0 a 3, fim de 0 a 4 e pulo de 1 a 3.",
            requiredMode = Schema.RequiredMode.REQUIRED) List<String> range) {}

    record LoopsRequest(
        @Schema(description = "Os mesmos números enviados na parte 1.", requiredMode = Schema.RequiredMode.REQUIRED) List<String> range,
        @Schema(description = "Pessoas na fila da parte 2, de 0 a 4.", requiredMode = Schema.RequiredMode.REQUIRED) String queue) {}

    @Schema(description = "Uma pessoa da sala. p0 a p3 são os lugares do chão; exit quer dizer que ela sai nesta etapa.")
    record Person(@Schema(description = "De 0 a 3.") int person,
                  @Schema(allowableValues = {"p0", "p1", "p2", "p3", "printer", "exit"}) String place,
                  @Schema(types = {"integer", "null"}, description = "Número do crachá recebido.") Integer badge) {}

    @Schema(description = "Situação ao fim da etapa. display traz as duas linhas do painel; skipped, as linhas que a repetição deixou de executar.")
    record LoopsState(int part, List<Variable> variables, List<String> active, List<String> output, List<String> display,
                      List<Integer> skipped, List<Person> people, boolean waiting, @Schema(types = {"string", "null"}) String error) {}

    record LoopsStep(String id, @Schema(description = "Linha em execução, a partir de 1.") int line,
                     String caption, List<String> code, LoopsState state) {}

    @Schema(description = "Abertura até o range e os dois exemplos de erro. Não contam como aula vista.")
    record LoopsPreview(List<LoopsStep> opening, List<LoopsStep> mistake, List<LoopsStep> endless) {}

    record LoopsRun(List<LoopsStep> steps) {}

    @GetMapping("/loops/state")
    @Operation(summary = "Abrir a aula de repetição",
        description = "Retorna as etapas até o range incompleto, o exemplo de range com texto e o de while sem fim.")
    public LoopsPreview opening() {
        return new LoopsPreview(before(), mistake(), endless());
    }

    /** Parte 1 completa e a abertura da parte 2. Não é a rota avaliada: por isso, não cria execução nem libera o quiz. */
    @PostMapping("/loops-range/simulations")
    @Operation(summary = "Montar o range e executar a parte 1",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = RangeRequest.class), examples = {
                @ExampleObject(name = "Só o fim", value = "{\"range\":[\"3\"]}"),
                @ExampleObject(name = "Começo e fim", value = "{\"range\":[\"0\",\"2\"]}"),
                @ExampleObject(name = "Começo, fim e pulo", value = "{\"range\":[\"0\",\"4\",\"2\"]}")})))
    @ApiResponse(responseCode = "200", description = "Sequência da parte 1.",
        content = @Content(schema = @Schema(implementation = LoopsRun.class)))
    @ApiResponse(responseCode = "400", description = "Números fora dos limites da sala.", content = @Content)
    public LoopsRun range(@RequestBody RangeRequest request) {
        return new LoopsRun(firstPart(numbers(request.range())));
    }

    /** Sequência inteira: começa pelas etapas da parte 1, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/loops/simulations")
    @Operation(summary = "Informar a fila e executar as duas partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = LoopsRequest.class),
                examples = @ExampleObject(name = "Pulo de 2 e três pessoas", value = "{\"range\":[\"0\",\"4\",\"2\"],\"queue\":\"3\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das duas partes.",
        content = @Content(schema = @Schema(implementation = LoopsRun.class)))
    @ApiResponse(responseCode = "400", description = "Números fora dos limites da sala.", content = @Content)
    public LoopsRun complete(@RequestBody LoopsRequest request) {
        var steps = new ArrayList<>(firstPart(numbers(request.range())));
        steps.addAll(secondPart(number(request.queue(), 0, PLACES, "A fila")));
        return new LoopsRun(steps);
    }

    private static List<Integer> numbers(List<String> range) {
        if (range == null || range.isEmpty() || range.size() > 3)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O range recebe de um a três números.");
        if (range.size() == 1) return List.of(number(range.getFirst(), 0, PLACES, "O fim"));
        var values = new ArrayList<>(List.of(number(range.get(0), 0, PLACES - 1, "O começo"), number(range.get(1), 0, PLACES, "O fim")));
        if (range.size() == 3) values.add(number(range.get(2), 1, PLACES - 1, "O pulo"));
        return values;
    }

    private static int number(String text, int min, int max, String name) {
        String value = text == null ? "" : text.strip();
        if (!value.matches("[0-9]") || Integer.parseInt(value) < min || Integer.parseInt(value) > max)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, name + " vai de " + min + " a " + max + ".");
        return Integer.parseInt(value);
    }

    // --- Parte 1: for e range

    private static List<LoopsStep> before() {
        var code = printing(BLANK);
        return List.of(
            step("printer-on", 1, "A impressora ligou. Quatro pessoas esperam, nos lugares 0, 1, 2 e 3.",
                code, first(List.of(), List.of("Impressora", "ligada"), standing(), ON)),
            new LoopsStep("range-blank", 2, "Quem vai receber crachá? Monte o range: ele diz quais números o for vai percorrer.",
                code, new LoopsState(1, List.of(), List.of(), List.of(ON), List.of("range", "?"), List.of(), standing(), true, null)));
    }

    private static List<LoopsStep> firstPart(List<Integer> range) {
        int start = range.size() == 1 ? 0 : range.get(0), stop = range.get(range.size() == 1 ? 0 : 1), jump = range.size() == 3 ? range.get(2) : 1;
        var called = IntStream.range(0, PLACES).filter(n -> n >= start && n < stop && (n - start) % jump == 0).boxed().toList();
        String written = range.stream().map(String::valueOf).collect(Collectors.joining(", "));
        var code = printing(written);
        var steps = new ArrayList<>(before());
        var people = standing();
        var output = new ArrayList<>(List.of(ON));
        steps.add(step("range-values", 2, explain(range.size(), start, stop, jump, called),
            code, first(List.of(), List.of("range(" + written + ")", list(called)), people, ON)));
        Integer last = null;
        for (int i = 0; i < called.size(); i++) {
            int n = called.get(i);
            people = leave(people);
            var numero = List.of(whole("numero", n));
            steps.add(step(i == 0 ? "turn" : "turn-next", 2, i == 0 ? "Primeira volta: numero vale " + n + "."
                    : "O programa voltou ao for. " + (jump > 1 ? "Com o pulo de " + jump + ", foi do " + last + " direto para o " + n + "." : "Agora numero vale " + n + "."),
                code, first(numero, List.of("volta " + (i + 1) + " de " + called.size(), "numero = " + n), people, output.toArray(String[]::new))));
            people = present(people).stream().map(p -> p.person() == n ? new Person(n, "printer", n) : p).toList();
            output.add("Crachá " + n);
            steps.add(step(i == 0 ? "badge" : "badge-next", 3, i == 0 ? "A linha com recuo faz parte da repetição. A pessoa do lugar " + n + " buscou o crachá " + n + "."
                    : "A mesma linha rodou de novo, e saiu o crachá " + n + ".",
                code, first(numero, List.of("imprimindo", "crachá " + n), people, output.toArray(String[]::new))));
            last = n;
        }
        output.add(OFF);
        steps.add(step("range-end", 4, called.isEmpty() ? "Nenhuma volta. O programa pulou a linha com recuo e seguiu em frente."
                : "Os números acabaram. Esta linha não tem recuo, então roda uma vez só, no fim.",
            code, new LoopsState(1, last == null ? List.of() : List.of(whole("numero", last)), List.of(), List.copyOf(output),
                List.of("fim", called.size() == 1 ? "1 crachá" : called.size() + " crachás"), called.isEmpty() ? List.of(3) : List.of(), leave(people), false, null)));
        steps.add(new LoopsStep("queue-blank", 1, "Parte 2: agora com while, que repete enquanto a resposta for True. Quantas pessoas vão entrar na fila?",
            serving(BLANK), new LoopsState(2, List.of(), List.of(), List.of(), List.of("fila", "?"), List.of(), List.of(), true, null)));
        return steps;
    }

    private static String explain(int size, int start, int stop, int jump, List<Integer> called) {
        if (called.isEmpty()) return "Este range não gera nenhum número: o começo, " + start + ", já chegou ao fim, " + stop + ". O fim nunca entra.";
        String numbers = "Números: " + list(called) + ". ";
        return numbers + switch (size) {
            case 1 -> "Com um parâmetro, você diz só o fim. A contagem começa no 0, e o fim, " + stop + ", não entra.";
            case 2 -> "Com dois parâmetros, você diz o começo e o fim. O fim, " + stop + ", não entra.";
            default -> "Com três, você diz começo, fim e pulo. O pulo é a distância entre um número e outro: aqui, de " + jump + " em " + jump + ".";
        };
    }

    private static List<String> printing(String range) {
        return List.of("print(\"" + ON + "\")", "for numero in range(" + range + "):", "    print(\"Crachá\", numero)", "print(\"" + OFF + "\")");
    }

    // --- Parte 2: while

    private static List<LoopsStep> secondPart(int queue) {
        var code = serving(String.valueOf(queue));
        var steps = new ArrayList<LoopsStep>();
        var output = new ArrayList<String>();
        List<Person> people = IntStream.range(0, queue).mapToObj(n -> new Person(n, "p" + n, null)).toList();
        steps.add(step("queue-in", 1, queue == 0 ? "Ninguém entrou: fila vale 0." : queue == 1 ? "Uma pessoa entrou: fila vale 1." : queue + " pessoas entraram: fila vale " + queue + ".",
            code, second(queue, List.of("fila", "" + queue), List.of(), people, output)));
        for (int left = queue; left > 0; left--) {
            boolean begin = left == queue;
            people = leave(people);
            steps.add(step(begin ? "while-true" : "while-again", 2, begin ? "Antes de cada volta, o while pergunta: a fila é maior que 0? A resposta é True, então ele entra."
                    : "O programa voltou ao while e perguntou de novo: " + left + " é maior que 0? True.",
                code, second(left, List.of(left + " > 0", "True"), List.of(), people, output)));
            output.add("Na fila: " + left);
            people = present(people);
            steps.add(step(begin ? "queue-show" : "queue-show-next", 3, "O programa mostrou quantas pessoas ainda esperam: " + left + ".",
                code, second(left, List.of("na fila", "" + left), List.of(), people, output)));
            int badge = queue - left;
            people = people.stream()
                .map(p -> p.place().equals("p0") ? new Person(p.person(), "printer", badge) : new Person(p.person(), "p" + (Integer.parseInt(p.place().substring(1)) - 1), null)).toList();
            steps.add(step(begin ? "queue-serve" : "queue-serve-next", 4, begin ? "Uma pessoa foi atendida e a fila andou. Diminuir a fila é o que faz a repetição acabar."
                    : "Mais uma pessoa atendida: fila vale " + (left - 1) + ".",
                code, second(left - 1, List.of(left + " - 1", "" + (left - 1)), List.of(), people, output)));
        }
        people = leave(people);
        steps.add(step("while-false", 2, "0 é maior que 0? False. O while termina, e o programa pula as linhas com recuo.",
            code, second(0, List.of("0 > 0", "False"), List.of(3, 4), people, output)));
        output.add(EMPTY);
        steps.add(step("queue-end", 5, "Esta linha está fora da repetição e roda uma vez só, no fim.",
            code, second(0, List.of("Fila", "vazia"), List.of(3, 4), List.of(), output)));
        return steps;
    }

    private static List<String> serving(String queue) {
        return List.of("fila = " + queue, "while fila > 0:", "    print(\"Na fila:\", fila)", "    fila = fila - 1", "print(\"" + EMPTY + "\")");
    }

    // --- Exemplos de erro

    private static List<LoopsStep> mistake() {
        var wrong = printing("\"3\"");
        return List.of(
            step("text-range", 1, "O programa começou bem. Mas repare nas aspas em volta do 3, na linha 2.",
                wrong, first(List.of(), List.of("Impressora", "ligada"), standing(), ON)),
            new LoopsStep("range-error", 2, "O range só aceita número inteiro. Com aspas, \"3\" é um texto, e ninguém recebeu crachá.",
                wrong, new LoopsState(1, List.of(), List.of(), List.of(ON), List.of("range(\"3\")", "erro"), List.of(), standing(), false,
                    "TypeError: 'str' object cannot be interpreted as an integer")),
            step("fixed-range", 4, "Sem as aspas, são três voltas, com 0, 1 e 2. O lugar 3 fica esperando, porque o fim não entra.",
                printing("3"), first(List.of(whole("numero", 2)), List.of("range(3)", "0, 1, 2"),
                    standing().stream().map(p -> p.person() < 3 ? new Person(p.person(), "exit", p.person()) : p).toList(),
                    ON, "Crachá 0", "Crachá 1", "Crachá 2", OFF)));
    }

    private static List<LoopsStep> endless() {
        var wrong = List.of("fila = 3", "while fila > 0:", "    print(\"Na fila:\", fila)", "print(\"" + EMPTY + "\")");
        var people = standing().subList(0, 3);
        String shown = "Na fila: 3";
        var ask = List.of("3 > 0", "True");
        var show = List.of("na fila", "3");
        return List.of(
            step("endless-start", 1, "Três pessoas na fila. Repare: falta a linha que diminui a fila.", wrong, second(3, List.of("fila", "3"), List.of(), people, List.of())),
            step("endless-ask", 2, "3 é maior que 0? True. O programa entra na repetição.", wrong, second(3, ask, List.of(), people, List.of())),
            step("endless-show", 3, "Mostrou a fila, mas ninguém foi atendido.", wrong, second(3, show, List.of(), people, List.of(shown))),
            step("endless-ask", 2, "De novo: 3 é maior que 0? Continua True.", wrong, second(3, ask, List.of(), people, List.of(shown))),
            step("endless-show", 3, "A mesma linha outra vez. A fila não muda.", wrong, second(3, show, List.of(), people, List.of(shown, shown))),
            step("endless-ask", 2, "Ainda True. Assim, a resposta nunca será False.", wrong, second(3, ask, List.of(), people, List.of(shown, shown))),
            new LoopsStep("endless-stop", 3, "O programa não para sozinho. No computador, use Ctrl + C para interromper: aparece KeyboardInterrupt.",
                wrong, new LoopsState(2, List.of(whole("fila", 3)), List.of("fila"), List.of(shown, shown, shown), List.of("sem", "fim"), List.of(), people, false, "KeyboardInterrupt")),
            step("endless-fixed", 4, "Com fila = fila - 1, a fila diminui a cada volta até chegar a 0. Aí a repetição acaba.",
                serving("3"), second(0, List.of("Fila", "vazia"), List.of(), people.stream().map(p -> new Person(p.person(), "exit", p.person())).toList(),
                    List.of(shown, "Na fila: 2", "Na fila: 1", EMPTY))));
    }

    // --- Peças comuns

    private static List<Person> standing() {
        return IntStream.range(0, PLACES).mapToObj(n -> new Person(n, "p" + n, null)).toList();
    }

    /** Sem quem já saiu na etapa anterior. */
    private static List<Person> present(List<Person> people) {
        return people.stream().filter(p -> !p.place().equals("exit")).toList();
    }

    /** Quem está na impressora sai nesta etapa; quem já saiu deixa de aparecer. */
    private static List<Person> leave(List<Person> people) {
        return present(people).stream().map(p -> p.place().equals("printer") ? new Person(p.person(), "exit", p.badge()) : p).toList();
    }

    private static String list(List<Integer> numbers) {
        return numbers.isEmpty() ? "nenhum" : numbers.stream().map(String::valueOf).collect(Collectors.joining(", "));
    }

    private static Variable whole(String name, int value) { return new Variable(name, String.valueOf(value), "int"); }

    private static LoopsState first(List<Variable> variables, List<String> display, List<Person> people, String... output) {
        return new LoopsState(1, variables, variables.stream().map(Variable::name).toList(), List.of(output), display, List.of(), people, false, null);
    }

    private static LoopsState second(int queue, List<String> display, List<Integer> skipped, List<Person> people, List<String> output) {
        return new LoopsState(2, List.of(whole("fila", queue)), List.of("fila"), List.copyOf(output), display, skipped, people, false, null);
    }

    private static LoopsStep step(String id, int line, String caption, List<String> code, LoopsState state) {
        return new LoopsStep(id, line, caption, code, state);
    }
}
