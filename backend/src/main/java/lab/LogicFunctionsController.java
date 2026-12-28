package lab;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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
 * Aula 7 de Lógica: funções na oficina, em duas partes. Na primeira o aluno chama media com duas notas;
 * na segunda, decide se informa a nota mínima ou usa o valor padrão. As etapas são calculadas aqui e nenhum código é executado.
 */
@RestController
@RequestMapping("/api/logic")
@Tag(name = "Módulo — Lógica de Programação")
public class LogicFunctionsController {
    private static final String BLANK = "____";
    private static final int STANDARD = 7;
    private static final Map<String, Integer> CLASS = new LinkedHashMap<>();
    static { CLASS.put("Ana", 8); CLASS.put("Carlos", 5); CLASS.put("Pedro", 6); }
    private static final Variable CLASS_VARIABLE = new Variable("turma", "{\"Ana\": 8, \"Carlos\": 5, \"Pedro\": 6}", "dict");

    record AverageRequest(
        @Schema(description = "Primeira nota, inteira, de 0 a 10.", requiredMode = Schema.RequiredMode.REQUIRED) String first,
        @Schema(description = "Segunda nota, inteira, de 0 a 10.", requiredMode = Schema.RequiredMode.REQUIRED) String second) {}

    record FunctionsRequest(
        @Schema(description = "A mesma primeira nota da parte 1.", requiredMode = Schema.RequiredMode.REQUIRED) String first,
        @Schema(description = "A mesma segunda nota da parte 1.", requiredMode = Schema.RequiredMode.REQUIRED) String second,
        @Schema(description = "Nota mínima da parte 2. Vazio usa o valor padrão, 7.", allowableValues = {"", "5", "6", "7"}, requiredMode = Schema.RequiredMode.REQUIRED) String minimum) {}

    @Schema(description = "Variáveis que só existem enquanto a função executa.")
    record Local(String name, List<Variable> variables) {}

    @Schema(description = "Entrada da máquina. standard indica que ninguém informou o valor e o padrão foi usado.")
    record Input(String name, @Schema(types = {"string", "null"}) String value, boolean standard) {}

    @Schema(description = "A função como máquina: entradas (parâmetros), saída (return) e se está trabalhando.")
    record Machine(String name, List<Input> inputs, @Schema(types = {"string", "null"}) String result, boolean running) {}

    @Schema(description = "in e out são os lados da máquina; q0 a q2, a fila; exit quer dizer que a pessoa sai nesta etapa.")
    record Person(@Schema(allowableValues = {"caller", "Ana", "Carlos", "Pedro"}) String person,
                  @Schema(allowableValues = {"home", "in", "out", "q0", "q1", "q2", "exit"}) String place,
                  @Schema(types = {"string", "null"}, description = "O que a pessoa leva nesta etapa.") String carry) {}

    @Schema(description = "Situação ao fim da etapa. variables são as do programa; local, as da função em execução.")
    record FunctionsState(int part, List<Variable> variables, @Schema(types = {"object", "null"}) Local local, List<String> active, List<String> output, List<String> display,
                          List<Integer> skipped, Machine machine, List<Person> people, boolean waiting, @Schema(types = {"string", "null"}) String error) {}

    record FunctionsStep(String id, @Schema(description = "Linha em execução, a partir de 1.") int line,
                         String caption, List<String> code, FunctionsState state) {}

    @Schema(description = "Abertura até a chamada e três exemplos: argumento que falta, print no lugar de return e variável da função usada fora. Não contam como aula vista.")
    record FunctionsPreview(List<FunctionsStep> opening, List<FunctionsStep> missing, List<FunctionsStep> printed, List<FunctionsStep> scope) {}

    record FunctionsRun(List<FunctionsStep> steps) {}

    @GetMapping("/functions/state")
    @Operation(summary = "Abrir a aula de funções", description = "Retorna as etapas até a chamada incompleta e os exemplos de erro.")
    public FunctionsPreview opening() {
        return new FunctionsPreview(before(), missing(), printed(), scope());
    }

    /** Parte 1 completa e a abertura da parte 2. Não é a rota avaliada: por isso, não cria execução nem libera o quiz. */
    @PostMapping("/functions-average/simulations")
    @Operation(summary = "Chamar a função com duas notas",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = AverageRequest.class), examples = @ExampleObject(name = "Notas 8 e 6", value = "{\"first\":\"8\",\"second\":\"6\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência da parte 1.", content = @Content(schema = @Schema(implementation = FunctionsRun.class)))
    @ApiResponse(responseCode = "400", description = "Nota fora do intervalo.", content = @Content)
    public FunctionsRun average(@RequestBody AverageRequest request) {
        return new FunctionsRun(firstPart(grade(request.first()), grade(request.second())));
    }

    /** Sequência inteira: começa pelas etapas da parte 1, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/functions/simulations")
    @Operation(summary = "Escolher a nota mínima e executar as duas partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = FunctionsRequest.class), examples = {
                @ExampleObject(name = "Valor padrão", value = "{\"first\":\"8\",\"second\":\"6\",\"minimum\":\"\"}"),
                @ExampleObject(name = "Nota mínima 6", value = "{\"first\":\"8\",\"second\":\"6\",\"minimum\":\"6\"}")})))
    @ApiResponse(responseCode = "200", description = "Sequência das duas partes.", content = @Content(schema = @Schema(implementation = FunctionsRun.class)))
    @ApiResponse(responseCode = "400", description = "Nota ou nota mínima fora das opções.", content = @Content)
    public FunctionsRun complete(@RequestBody FunctionsRequest request) {
        int first = grade(request.first()), second = grade(request.second());
        if (request.minimum() == null || !request.minimum().matches("[567]?"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha 5, 6 ou 7, ou não informe a nota mínima.");
        var steps = new ArrayList<>(firstPart(first, second));
        steps.addAll(secondPart(request.minimum()));
        return new FunctionsRun(steps);
    }

    private static int grade(String text) {
        String value = text == null ? "" : text.strip();
        if (!value.matches("[0-9]|10")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use notas inteiras de 0 a 10.");
        return Integer.parseInt(value);
    }

    // --- Parte 1: media

    private static List<FunctionsStep> before() {
        var code = averageCode(BLANK + ", " + BLANK);
        return List.of(
            step("average-def", 1, "O def cria a função media: uma máquina com duas entradas, a e b. Nada foi calculado: as linhas 2 e 3 só rodam quando alguém chamar a função.",
                code, first(List.of(), null, List.of("def media", "a, b"), List.of(2, 3), idle(), caller("home", null), List.of())),
            new FunctionsStep("average-blank", 4, "Agora o programa vai chamar a função. Escolha as duas notas e diga qual será a média.",
                code, waiting(first(List.of(), null, List.of("media(?, ?)", "?"), List.of(), idle(), caller("home", null), List.of()))));
    }

    private static List<FunctionsStep> firstPart(int a, int b) {
        var code = averageCode(a + ", " + b);
        String result = String.valueOf((a + b) / 2.0), call = "media(" + a + ", " + b + ")";
        var inputs = List.of(new Input("a", "" + a, false), new Input("b", "" + b, false));
        var received = List.of(integer("a", a), integer("b", b));
        var done = List.of(integer("a", a), integer("b", b), new Variable("resultado", result, "float"));
        var grade = List.of(new Variable("nota", result, "float"));
        var steps = new ArrayList<>(before());
        steps.add(step("average-call", 4, "Os parênteses chamam a função. André leva os valores " + a + " e " + b + " até a máquina.",
            code, first(List.of(), null, List.of(call, "chamando"), List.of(), idle(), caller("in", a + ", " + b), List.of())));
        steps.add(step("average-enter", 1, "O destaque pulou para dentro da função: a recebe " + a + " e b recebe " + b + ", na ordem. O resto do programa espera.",
            code, first(List.of(), new Local("media", received), List.of("a = " + a, "b = " + b), List.of(), new Machine("media", inputs, null, true), caller("in", null), List.of())));
        steps.add(step("average-compute", 2, "A função faz a conta e guarda em resultado, uma variável que só existe aqui dentro.",
            code, first(List.of(), new Local("media", done), List.of("(" + a + " + " + b + ") / 2", result), List.of(), new Machine("media", inputs, null, true), caller("in", null), List.of())));
        steps.add(step("average-return", 3, "O return devolve " + result + " para quem chamou e encerra a função.",
            code, first(List.of(), new Local("media", done), List.of("return", result), List.of(), new Machine("media", inputs, result, false), caller("out", null), List.of())));
        steps.add(step("average-store", 4, "O destaque volta para a linha da chamada, e nota guarda o " + result + ". Já a, b e resultado sumiram: eram só da função.",
            code, first(grade, null, List.of("nota", result), List.of(), idle(), caller("home", result), List.of())));
        steps.add(step("average-print", 5, "O programa segue e mostra o valor que a função devolveu.",
            code, first(grade, null, List.of("nota", result), List.of(), idle(), caller("home", null), List.of("Média: " + result))));
        var next = classCode(", " + BLANK);
        var empty = situation(null, null, false, null, false);
        steps.add(step("class-def", 1, "Parte 2, outra função. minimo já vem com um valor padrão: se ninguém informar, vale 7.",
            next, second(List.of(), null, List.of("def situacao", "minimo = 7"), List.of(2, 3, 4), empty, List.of(), List.of())));
        steps.add(step("class-create", 5, "O dicionário turma guarda a nota de cada pessoa. Uma função só vai servir para as três.",
            next, second(List.of(CLASS_VARIABLE), null, List.of("turma", "3 pessoas"), List.of(), empty, queue(0, null, null), List.of())));
        steps.add(new FunctionsStep("class-blank", 7, "Você quer informar a nota mínima ou deixar o valor padrão? Escolha e diga quantas pessoas serão aprovadas.",
            next, waiting(second(List.of(CLASS_VARIABLE), null, List.of("situacao", "?"), List.of(), empty, queue(0, null, null), List.of()))));
        return steps;
    }

    private static List<String> averageCode(String values) {
        return List.of("def media(a, b):", "    resultado = (a + b) / 2", "    return resultado", "nota = media(" + values + ")", "print(\"Média:\", nota)");
    }

    // --- Parte 2: situacao

    private static List<FunctionsStep> secondPart(String informed) {
        var code = classCode(informed.isEmpty() ? "" : ", " + informed);
        var steps = new ArrayList<FunctionsStep>();
        var output = new ArrayList<String>();
        var names = List.copyOf(CLASS.keySet());
        boolean standard = informed.isEmpty();
        int minimum = standard ? STANDARD : Integer.parseInt(informed);
        for (int i = 0; i < names.size(); i++) {
            String name = names.get(i);
            int grade = CLASS.get(name);
            boolean passed = grade >= minimum, first = i == 0, last = i == names.size() - 1;
            String result = passed ? "aprovado" : "recuperação", quoted = "\"" + result + "\"";
            var variables = List.of(CLASS_VARIABLE, new Variable("nome", "\"" + name + "\"", "str"));
            var local = new Local("situacao", List.of(integer("nota", grade), integer("minimo", minimum)));
            var empty = situation(null, null, false, null, false);
            steps.add(step(first ? "class-turn" : "class-turn-next", 6, first ? "O for começa por Ana, que leva a nota " + grade + " até a máquina." : "A vez agora é de " + name + ", com a nota " + grade + ". A função é a mesma.",
                code, second(variables, null, List.of("nome", name), List.of(), empty, queue(i, "in", "" + grade), output)));
            if (first) steps.add(step("class-call", 7, standard ? "O programa chama situacao só com a nota. Como minimo não foi informado, a função usa o padrão, 7."
                    : "O programa chama situacao com dois valores. Como você informou " + minimum + ", o padrão 7 não é usado.",
                code, second(variables, local, List.of("situacao(" + grade + (standard ? ")" : ", " + minimum + ")"), "minimo = " + minimum), List.of(), situation(grade, minimum, standard, null, true), queue(i, "in", null), output)));
            steps.add(step("class-check", 2, "Dentro da função: " + grade + " é maior ou igual a " + minimum + "? " + (passed ? "True." : "False."),
                code, second(variables, local, List.of(grade + " >= " + minimum, passed ? "True" : "False"), List.of(passed ? 4 : 3), situation(grade, minimum, standard, null, true), queue(i, "in", null), output)));
            steps.add(step("class-return", passed ? 3 : 4, passed ? "A função devolve " + quoted + " e termina aqui: a linha 4 nem é lida." : "O if não valeu, então a função segue e devolve " + quoted + ".",
                code, second(variables, local, List.of("return", result), List.of(passed ? 4 : 3), situation(grade, minimum, standard, result, false), queue(i, "out", null), output)));
            output.add(name + " " + result);
            steps.add(step(last ? "class-last" : "class-print", 7, last ? "O for terminou. Três chamadas, três respostas, e a função foi escrita uma vez só." : "O print mostra o nome e o que a função devolveu.",
                code, second(variables, null, List.of(name, result), List.of(), empty, queue(i, "exit", result), output)));
        }
        return steps;
    }

    private static List<String> classCode(String minimum) {
        return List.of("def situacao(nota, minimo=7):", "    if nota >= minimo:", "        return \"aprovado\"", "    return \"recuperação\"",
            "turma = " + CLASS_VARIABLE.value(), "for nome in turma:", "    print(nome, situacao(turma[nome]" + minimum + "))");
    }

    /** Quem ainda não saiu, na ordem do dicionário; a pessoa da vez vai para place, e as outras seguem na fila. */
    private static List<Person> queue(int turn, String place, String carry) {
        var names = List.copyOf(CLASS.keySet());
        return IntStream.range(turn, names.size()).mapToObj(n -> n == turn && place != null ? new Person(names.get(n), place, carry) : new Person(names.get(n), "q" + n, null)).toList();
    }

    // --- Exemplos de erro

    private static List<FunctionsStep> missing() {
        var wrong = averageCode("8");
        return List.of(
            step("missing-start", 1, "A função media pede dois valores: a e b. Vamos chamar com um só.",
                wrong, first(List.of(), null, List.of("def media", "a, b"), List.of(2, 3), idle(), caller("home", null), List.of())),
            new FunctionsStep("missing-error", 4, "O 8 foi para a, e nada chegou para b. A função nem começa, e a mensagem diz o que falta.",
                wrong, failed(first(List.of(), null, List.of("media(8)", "falta o b"), List.of(), new Machine("media", List.of(new Input("a", "8", false), new Input("b", null, false)), null, false), caller("in", "8"), List.of()),
                    "TypeError: media() missing 1 required positional argument: 'b'")),
            step("missing-fixed", 5, "Com os dois valores, a função calcula e devolve a média.",
                averageCode("8, 6"), first(List.of(new Variable("nota", "7.0", "float")), null, List.of("media(8, 6)", "7.0"), List.of(), idle(), caller("home", "7.0"), List.of("Média: 7.0"))));
    }

    /** Não é uma exceção: o programa termina, mas o valor não volta para quem chamou. */
    private static List<FunctionsStep> printed() {
        var wrong = List.of("def media(a, b):", "    resultado = (a + b) / 2", "    print(resultado)", "nota = media(8, 6)", "print(\"Média:\", nota)");
        var local = new Local("media", List.of(integer("a", 8), integer("b", 6), new Variable("resultado", "7.0", "float")));
        var inputs = List.of(new Input("a", "8", false), new Input("b", "6", false));
        return List.of(
            step("printed-start", 1, "Nesta versão, a linha 3 usa print no lugar de return.",
                wrong, first(List.of(), null, List.of("def media", "sem return"), List.of(2, 3), idle(), caller("home", null), List.of())),
            step("printed-show", 3, "O 7.0 apareceu na tela, mas não saiu da máquina: print mostra, não devolve.",
                wrong, first(List.of(), local, List.of("print", "7.0"), List.of(), new Machine("media", inputs, null, true), caller("in", null), List.of("7.0"))),
            step("printed-none", 5, "André volta de mãos vazias. Sem return, a função devolve None, que quer dizer “nenhum valor”.",
                wrong, first(List.of(new Variable("nota", "None", "NoneType")), null, List.of("nota", "None"), List.of(), idle(), caller("home", null), List.of("7.0", "Média: None"))),
            step("printed-fixed", 5, "Com return, o valor volta para o programa, e nota guarda 7.0.",
                averageCode("8, 6"), first(List.of(new Variable("nota", "7.0", "float")), null, List.of("return", "7.0"), List.of(), idle(), caller("home", "7.0"), List.of("Média: 7.0"))));
    }

    private static List<FunctionsStep> scope() {
        var wrong = List.of("def media(a, b):", "    resultado = (a + b) / 2", "    return resultado", "nota = media(8, 6)", "print(resultado)");
        var fixed = new ArrayList<>(wrong);
        fixed.set(4, "print(nota)");
        var grade = List.of(new Variable("nota", "7.0", "float"));
        var inputs = List.of(new Input("a", "8", false), new Input("b", "6", false));
        return List.of(
            step("scope-start", 2, "Dentro da função, a variável resultado existe e guarda 7.0.",
                wrong, first(List.of(), new Local("media", List.of(integer("a", 8), integer("b", 6), new Variable("resultado", "7.0", "float"))), List.of("resultado", "7.0"), List.of(),
                    new Machine("media", inputs, null, true), caller("in", null), List.of())),
            step("scope-back", 4, "A função terminou: o valor foi para nota, e resultado deixou de existir.",
                wrong, first(grade, null, List.of("nota", "7.0"), List.of(), idle(), caller("home", "7.0"), List.of())),
            new FunctionsStep("scope-error", 5, "Fora da função, o Python não conhece resultado.",
                wrong, failed(first(grade, null, List.of("resultado", "não existe"), List.of(), idle(), caller("home", null), List.of()), "NameError: name 'resultado' is not defined")),
            step("scope-fixed", 5, "Use nota, a variável que recebeu o valor devolvido.",
                List.copyOf(fixed), first(grade, null, List.of("nota", "7.0"), List.of(), idle(), caller("home", null), List.of("7.0"))));
    }

    // --- Peças comuns

    private static Variable integer(String name, int value) { return new Variable(name, String.valueOf(value), "int"); }

    private static List<Person> caller(String place, String carry) { return List.of(new Person("caller", place, carry)); }

    private static Machine idle() { return new Machine("media", List.of(new Input("a", null, false), new Input("b", null, false)), null, false); }

    private static Machine situation(Integer grade, Integer minimum, boolean standard, String result, boolean running) {
        return new Machine("situacao", List.of(new Input("nota", grade == null ? null : "" + grade, false), new Input("minimo", minimum == null ? "" + STANDARD : "" + minimum, minimum == null || standard)), result, running);
    }

    private static FunctionsState first(List<Variable> variables, Local local, List<String> display, List<Integer> skipped, Machine machine, List<Person> people, List<String> output) {
        return state(1, variables, local, display, skipped, machine, people, output);
    }

    private static FunctionsState second(List<Variable> variables, Local local, List<String> display, List<Integer> skipped, Machine machine, List<Person> people, List<String> output) {
        return state(2, variables, local, display, skipped, machine, people, output);
    }

    private static FunctionsState state(int part, List<Variable> variables, Local local, List<String> display, List<Integer> skipped, Machine machine, List<Person> people, List<String> output) {
        var shown = local == null ? variables : local.variables();
        return new FunctionsState(part, variables, local, shown.isEmpty() ? List.of() : List.of(shown.getLast().name()), List.copyOf(output), display, skipped, machine, people, false, null);
    }

    private static FunctionsState waiting(FunctionsState s) {
        return new FunctionsState(s.part(), s.variables(), s.local(), List.of(), s.output(), s.display(), s.skipped(), s.machine(), s.people(), true, null);
    }

    private static FunctionsState failed(FunctionsState s, String error) {
        return new FunctionsState(s.part(), s.variables(), s.local(), s.active(), s.output(), s.display(), s.skipped(), s.machine(), s.people(), false, error);
    }

    private static FunctionsStep step(String id, int line, String caption, List<String> code, FunctionsState state) {
        return new FunctionsStep(id, line, caption, code, state);
    }
}
