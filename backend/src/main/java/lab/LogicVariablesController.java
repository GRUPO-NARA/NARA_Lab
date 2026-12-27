package lab;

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
 * Aula 2 de Lógica: variáveis e tipos nos armários do campus.
 * O aluno completa uma linha do programa; as etapas são calculadas aqui e nenhum código é executado.
 */
@RestController
@RequestMapping("/api/logic/variables")
@Tag(name = "Módulo — Lógica de Programação")
public class LogicVariablesController {
    static final int MAX_AGE = 120;
    private static final String FIRST_AGE = "18";
    private static final String BLANK = "____";
    private static final Variable NAME = new Variable("nome", "\"Ana\"", "str");
    private static final Variable HEIGHT = new Variable("altura", "1.65", "float");
    private static final Variable FRESHMAN = new Variable("caloura", "True", "bool");

    record VariablesRequest(
        @Schema(description = "Número inteiro que completa a linha idade = ____, de 1 a 120 e diferente de 18.",
            requiredMode = Schema.RequiredMode.REQUIRED) String age) {}

    @Schema(description = "Um armário: etiqueta, valor como aparece no código e tipo em Python.")
    record Variable(String name, String value, String type) {}

    @Schema(description = "Situação ao fim da etapa. active lista as variáveis lidas ou alteradas pela linha atual.")
    record VariablesState(List<Variable> variables, List<String> active, List<String> output, boolean waiting,
                          @Schema(types = {"string", "null"}) String error) {}

    record VariablesStep(String id, @Schema(description = "Linha em execução, a partir de 1.") int line,
                         String caption, List<String> code, VariablesState state) {}

    @Schema(description = "Abertura até a linha incompleta e exemplo de erro. Não contam como aula vista.")
    record VariablesPreview(int totalSteps, List<VariablesStep> opening, List<VariablesStep> mistake) {}

    record VariablesRun(List<VariablesStep> steps) {}

    /** Entrega as etapas até a linha incompleta: a página só continua depois que o aluno a completar. */
    @GetMapping("/state")
    @Operation(summary = "Abrir a aula de variáveis e tipos",
        description = "Retorna as etapas até a linha incompleta e o exemplo de juntar texto com número.")
    public VariablesPreview opening() {
        var steps = steps(BLANK);
        return new VariablesPreview(steps.size(), steps.subList(0, 6), mistake());
    }

    /** Recalcula a sequência inteira com a linha completada. */
    @PostMapping("/simulations")
    @Operation(summary = "Completar a linha e continuar o programa",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = VariablesRequest.class),
                examples = @ExampleObject(name = "Nova idade", value = "{\"age\":\"19\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência calculada.",
        content = @Content(schema = @Schema(implementation = VariablesRun.class)))
    @ApiResponse(responseCode = "400", description = "Não é outro número inteiro de 1 a 120.", content = @Content)
    public VariablesRun complete(@RequestBody VariablesRequest request) {
        String age = request.age() == null ? "" : request.age().strip();
        if (!age.matches("[1-9][0-9]{0,2}") || Integer.parseInt(age) > MAX_AGE || age.equals(FIRST_AGE))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Digite um número inteiro de 1 a " + MAX_AGE + ", diferente de " + FIRST_AGE + ".");
        return new VariablesRun(steps(age));
    }

    private static List<VariablesStep> steps(String age) {
        var before = program(BLANK);
        var after = program(age);
        var first = new Variable("idade", FIRST_AGE, "int");
        var full = List.of(NAME, first, HEIGHT, FRESHMAN);
        var changed = List.of(NAME, new Variable("idade", age, "int"), HEIGHT, FRESHMAN);
        String shown = "Ana " + FIRST_AGE;
        return List.of(
            step("store-name", 1, "O sinal de igual manda guardar. O texto \"Ana\" foi para o armário com a etiqueta nome.",
                before, full.subList(0, 1), List.of("nome")),
            step("store-age", 2, "Agora um número inteiro. Ele vai sem aspas, para o armário idade.",
                before, full.subList(0, 2), List.of("idade")),
            step("store-height", 3, "Um número decimal. Em Python, ele usa ponto, não vírgula.",
                before, full.subList(0, 3), List.of("altura")),
            step("store-freshman", 4, "True quer dizer sim, e False quer dizer não. Esse é o tipo sim ou não.",
                before, full, List.of("caloura")),
            step("show", 5, "O print olhou dois armários e mostrou os valores. Olhar não esvazia: eles continuam guardados.",
                before, full, List.of("nome", "idade"), shown),
            new VariablesStep("blank", 6, "Falta um pedaço desta linha. Complete com outro número inteiro para trocar a idade.",
                before, new VariablesState(full, List.of("idade"), List.of(shown), true, null)),
            step("replace", 6, "O " + FIRST_AGE + " saiu e o " + age + " entrou no mesmo armário. Uma variável guarda um valor por vez.",
                after, changed, List.of("idade"), shown),
            step("show-again", 7, "A linha é igual à linha 5, mas o resultado mudou, porque o valor guardado mudou.",
                after, changed, List.of("nome", "idade"), shown, "Ana " + age));
    }

    private static List<String> program(String age) {
        return List.of("nome = \"Ana\"", "idade = " + FIRST_AGE, "altura = 1.65", "caloura = True", "print(nome, idade)",
            "idade = " + age, "print(nome, idade)");
    }

    private static List<VariablesStep> mistake() {
        var wrong = List.of("idade = 18", "print(\"Idade: \" + idade)");
        var stored = List.of(new Variable("idade", FIRST_AGE, "int"));
        var active = List.of("idade");
        return List.of(
            step("store-age", 1, "O armário idade guarda o número 18. Agora o programa vai tentar juntar esse número a um texto.",
                wrong, stored, active),
            new VariablesStep("type-error", 2, "O sinal + não junta texto (str) com número inteiro (int). São tipos diferentes, e o programa parou.",
                wrong, new VariablesState(stored, active, List.of(), false, "TypeError: can only concatenate str (not \"int\") to str")),
            step("fixed", 2, "Com a vírgula, o print mostra um valor depois do outro, mesmo com tipos diferentes.",
                List.of("idade = 18", "print(\"Idade:\", idade)"), stored, active, "Idade: 18"));
    }

    private static VariablesStep step(String id, int line, String caption, List<String> code, List<Variable> variables,
                                      List<String> active, String... output) {
        return new VariablesStep(id, line, caption, code, new VariablesState(variables, active, List.of(output), false, null));
    }
}
