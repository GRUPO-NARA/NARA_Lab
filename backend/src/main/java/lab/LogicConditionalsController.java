package lab;

import java.util.List;
import java.util.stream.Stream;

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
 * Aula 4 de Lógica: condicionais na catraca do campus.
 * O aluno informa os créditos do cartão; as etapas são calculadas aqui e nenhum código é executado.
 */
@RestController
@RequestMapping("/api/logic/conditionals")
@Tag(name = "Módulo — Lógica de Programação")
public class LogicConditionalsController {
    static final int MAX_CREDITS = 10;
    private static final String BLANK = "____";
    private static final String ASK = "Passe o cartão", ALLOW = "Pode entrar", DENY = "Recarregue o cartão";
    private static final List<Integer> IF_BODY = List.of(4, 5), ELSE_BODY = List.of(6, 7);

    record ConditionalsRequest(
        @Schema(description = "Número inteiro que completa a linha creditos = ____, de 0 a 10.",
            requiredMode = Schema.RequiredMode.REQUIRED) String credits) {}

    @Schema(description = "Situação ao fim da etapa. display traz as duas linhas do painel; skipped, as linhas do caminho não escolhido.")
    record ConditionalsState(List<Variable> variables, List<String> active, List<String> output, List<String> display,
                             List<Integer> skipped,
                             @Schema(allowableValues = {"closed", "checking", "open", "denied"}) String gate,
                             @Schema(description = "Onde a pessoa está ao fim da etapa.",
                                 allowableValues = {"door", "reader", "back", "recharge", "inside"}) String place,
                             boolean waiting, @Schema(types = {"string", "null"}) String error) {}

    record ConditionalsStep(String id, @Schema(description = "Linha em execução, a partir de 1.") int line,
                            String caption, List<String> code, ConditionalsState state) {}

    @Schema(description = "Abertura até a linha incompleta e exemplo de erro. Não contam como aula vista.")
    record ConditionalsPreview(int totalSteps, List<ConditionalsStep> opening, List<ConditionalsStep> mistake) {}

    record ConditionalsRun(List<ConditionalsStep> steps) {}

    /** Entrega as etapas até a linha incompleta: a página só continua depois que o aluno a completar. */
    @GetMapping("/state")
    @Operation(summary = "Abrir a aula de condicionais",
        description = "Retorna as etapas até a linha dos créditos e o exemplo de recuo esquecido.")
    public ConditionalsPreview opening() {
        var steps = steps(0, BLANK);
        return new ConditionalsPreview(steps.size(), steps.subList(0, 2), mistake());
    }

    /** Recalcula a sequência inteira; os créditos decidem qual caminho do programa é executado. */
    @PostMapping("/simulations")
    @Operation(summary = "Informar os créditos e continuar o programa",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = ConditionalsRequest.class), examples = {
                @ExampleObject(name = "Com crédito: a catraca abre", value = "{\"credits\":\"3\"}"),
                @ExampleObject(name = "Sem crédito: vai para o else", value = "{\"credits\":\"0\"}")})))
    @ApiResponse(responseCode = "200", description = "Sequência calculada.",
        content = @Content(schema = @Schema(implementation = ConditionalsRun.class)))
    @ApiResponse(responseCode = "400", description = "Não é um número inteiro de 0 a 10.", content = @Content)
    public ConditionalsRun complete(@RequestBody ConditionalsRequest request) {
        String credits = request.credits() == null ? "" : request.credits().strip();
        if (!credits.matches("[0-9]|" + MAX_CREDITS))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Digite um número inteiro de 0 a " + MAX_CREDITS + ".");
        return new ConditionalsRun(steps(Integer.parseInt(credits), credits));
    }

    private static List<ConditionalsStep> steps(int credits, String typed) {
        var before = program(BLANK);
        var after = program(typed);
        var stored = List.of(whole(credits));
        String question = credits + " >= 1";
        boolean enters = credits >= 1;
        var start = List.of(
            step("card", 1, "A pessoa chegou à catraca, e o programa pediu o cartão.",
                before, state(List.of(), "closed", "reader", List.of("Passe", "o cartão"), List.of(), ASK)),
            new ConditionalsStep("blank", 2, "Quantos créditos há no cartão? Complete a linha com um número de 0 a 10. Você decide se a catraca vai abrir.",
                before, new ConditionalsState(List.of(), List.of(), List.of(ASK), List.of("créditos", "?"), List.of(), "closed", "reader", true, null)),
            step("store-credits", 2, "O programa guardou " + credits + " em creditos.",
                after, state(stored, "closed", "reader", List.of("créditos", "" + credits), List.of(), ASK)),
            step("question", 3, "O if faz uma pergunta: creditos é maior ou igual a 1? O sinal >= quer dizer maior ou igual.",
                after, state(stored, "checking", "reader", List.of(question, "conferindo"), List.of(), ASK)),
            step("answer", 3, enters ? "A resposta é True, ou seja, sim. O programa entra no caminho do if e pula o else."
                    : "A resposta é False, ou seja, não. O programa pula as linhas do if.",
                after, state(stored, "checking", "reader", List.of(question, enters ? "True" : "False"), enters ? ELSE_BODY : IF_BODY, ASK)));
        var path = enters ? entering(credits, after, stored) : refused(after, stored);
        return Stream.concat(start.stream(), path.stream()).toList();
    }

    private static List<ConditionalsStep> entering(int credits, List<String> code, List<Variable> stored) {
        int left = credits - 1;
        var spent = List.of(whole(left));
        return List.of(
            step("allow", 4, "A catraca abriu, e a pessoa atravessou.",
                code, state(stored, "open", "inside", List.of("Pode", "entrar"), ELSE_BODY, ASK, ALLOW)),
            step("spend", 5, "A entrada gastou um crédito: " + credits + " menos 1 dá " + left + ". O novo valor substituiu o antigo.",
                code, state(spent, "open", "inside", List.of(credits + " - 1", "" + left), ELSE_BODY, ASK, ALLOW)),
            step("total", 8, "Esta linha não tem recuo: ela está fora do if e do else. Por isso, roda sempre.",
                code, state(spent, "open", "inside", List.of("créditos", "" + left), ELSE_BODY, ASK, ALLOW, "Créditos: " + left)));
    }

    private static List<ConditionalsStep> refused(List<String> code, List<Variable> stored) {
        return List.of(
            step("else", 6, "O else quer dizer senão. A catraca continuou fechada, e a pessoa deu um passo para trás.",
                code, state(stored, "denied", "back", List.of("Entrada", "negada"), IF_BODY, ASK)),
            step("recharge", 7, "O programa avisou que faltam créditos, e a pessoa foi até a recarga.",
                code, state(stored, "denied", "recharge", List.of("Recarregue", "o cartão"), IF_BODY, ASK, DENY)),
            step("total", 8, "Esta linha não tem recuo: ela está fora do if e do else. Por isso, roda sempre.",
                code, state(stored, "denied", "recharge", List.of("créditos", "0"), IF_BODY, ASK, DENY, "Créditos: 0")));
    }

    private static List<String> program(String credits) {
        return List.of("print(\"" + ASK + "\")", "creditos = " + credits, "if creditos >= 1:", "    print(\"" + ALLOW + "\")",
            "    creditos = creditos - 1", "else:", "    print(\"" + DENY + "\")", "print(\"Créditos:\", creditos)");
    }

    /** O recuo é conferido antes da primeira linha: por isso, nada aparece na tela e ninguém se mexe. */
    private static List<ConditionalsStep> mistake() {
        var wrong = List.of("creditos = 3", "if creditos >= 1:", "print(\"" + ALLOW + "\")");
        var idle = List.of("Catraca", "parada");
        return List.of(
            step("no-indent", 3, "Falta o recuo, que são os espaços no começo da linha 3. Veja o que acontece ao executar.",
                wrong, state(List.of(), "closed", "door", idle, List.of())),
            new ConditionalsStep("indentation-error", 3, "O programa nem começou. O Python esperava uma linha com recuo depois do if, na linha 2.",
                wrong, new ConditionalsState(List.of(), List.of(), List.of(), idle, List.of(), "closed", "door", false,
                    "IndentationError: expected an indented block after 'if' statement on line 2")),
            step("fixed-indent", 3, "Com quatro espaços, o Python sabe que a linha 3 pertence ao if. Agora o programa roda, e a pessoa entra.",
                List.of("creditos = 3", "if creditos >= 1:", "    print(\"" + ALLOW + "\")"),
                state(List.of(whole(3)), "open", "inside", List.of("Pode", "entrar"), List.of(), ALLOW)));
    }

    private static Variable whole(int value) { return new Variable("creditos", String.valueOf(value), "int"); }

    private static ConditionalsState state(List<Variable> variables, String gate, String place, List<String> display,
                                           List<Integer> skipped, String... output) {
        return new ConditionalsState(variables, variables.stream().map(Variable::name).toList(), List.of(output), display, skipped, gate, place, false, null);
    }

    private static ConditionalsStep step(String id, int line, String caption, List<String> code, ConditionalsState state) {
        return new ConditionalsStep(id, line, caption, code, state);
    }
}
