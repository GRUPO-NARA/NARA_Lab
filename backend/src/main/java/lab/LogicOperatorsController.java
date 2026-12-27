package lab;

import java.util.List;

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
 * Aula 3 de Lógica: operadores aritméticos no caixa da cantina.
 * O aluno informa quanto foi pago; as etapas são calculadas aqui e nenhum código é executado.
 */
@RestController
@RequestMapping("/api/logic/operators")
@Tag(name = "Módulo — Lógica de Programação")
public class LogicOperatorsController {
    static final int JUICE = 5, PASTRY = 8, TOTAL = 2 * JUICE + PASTRY, MAX_PAID = 100;
    private static final String BLANK = "____";
    private static final String SHARE = String.valueOf(TOTAL / 2.0);

    record OperatorsRequest(
        @Schema(description = "Número inteiro que completa a linha pago = ____, de 18 (o total) a 100.",
            requiredMode = Schema.RequiredMode.REQUIRED) String paid) {}

    @Schema(description = "Situação ao fim da etapa. display traz as duas linhas do painel do caixa: a conta e o resultado.")
    record OperatorsState(List<Variable> variables, List<String> active, List<String> output, List<String> display,
                          boolean waiting, @Schema(types = {"string", "null"}) String error) {}

    record OperatorsStep(String id, @Schema(description = "Linha em execução, a partir de 1.") int line,
                         String caption, List<String> code, OperatorsState state) {}

    @Schema(description = "Abertura até a linha incompleta e exemplo de erro. Não contam como aula vista.")
    record OperatorsPreview(int totalSteps, List<OperatorsStep> opening, List<OperatorsStep> mistake) {}

    record OperatorsRun(List<OperatorsStep> steps) {}

    /** Entrega as etapas até a linha incompleta: a página só continua depois que o aluno a completar. */
    @GetMapping("/state")
    @Operation(summary = "Abrir a aula de operadores aritméticos",
        description = "Retorna as etapas até a linha do pagamento e o exemplo de divisão por zero.")
    public OperatorsPreview opening() {
        var steps = steps(TOTAL, BLANK);
        return new OperatorsPreview(steps.size(), steps.subList(0, 6), mistake());
    }

    /** Recalcula a sequência inteira com o valor pago. */
    @PostMapping("/simulations")
    @Operation(summary = "Informar o pagamento e continuar o programa",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = OperatorsRequest.class),
                examples = @ExampleObject(name = "Nota de 50", value = "{\"paid\":\"50\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência calculada.",
        content = @Content(schema = @Schema(implementation = OperatorsRun.class)))
    @ApiResponse(responseCode = "400", description = "Não é um número inteiro de 18 a 100.", content = @Content)
    public OperatorsRun complete(@RequestBody OperatorsRequest request) {
        String paid = request.paid() == null ? "" : request.paid().strip();
        if (!paid.matches("[1-9][0-9]{1,2}") || Integer.parseInt(paid) < TOTAL || Integer.parseInt(paid) > MAX_PAID)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Digite um número inteiro de " + TOTAL + " a " + MAX_PAID + ".");
        return new OperatorsRun(steps(Integer.parseInt(paid), paid));
    }

    private static List<OperatorsStep> steps(int paid, String typed) {
        var before = program(BLANK);
        var after = program(typed);
        int change = paid - TOTAL;
        var all = List.of(whole("suco", JUICE), whole("pastel", PASTRY), whole("total", TOTAL), whole("pago", paid),
            whole("troco", change), new Variable("parte", SHARE, "float"));
        String total = "Total: " + TOTAL, rest = "Troco: " + change, share = "Cada um: " + SHARE;
        return List.of(
            step("price-juice", 1, "O preço do suco foi guardado. Até aqui, nenhuma conta.",
                before, all.subList(0, 1), List.of("suco"), List.of("suco", "R$ " + JUICE)),
            step("price-pastry", 2, "Agora o preço do pastel. O pedido é: dois sucos e um pastel.",
                before, all.subList(0, 2), List.of("pastel"), List.of("pastel", "R$ " + PASTRY)),
            step("multiply", 3, "O asterisco * é o sinal de vezes. O Python faz a multiplicação primeiro: 2 vezes 5 dá 10.",
                before, all.subList(0, 2), List.of("suco"), List.of("2 × 5 + 8", "10 + 8")),
            step("add", 3, "Depois vem a soma: 10 mais 8 dá 18. O resultado foi guardado em total.",
                before, all.subList(0, 3), List.of("pastel", "total"), List.of("10 + 8", "" + TOTAL)),
            step("show-total", 4, "O print mostrou um texto e o valor de total, um depois do outro.",
                before, all.subList(0, 3), List.of("total"), List.of("total", "R$ " + TOTAL), total),
            new OperatorsStep("blank", 5, "Com quanto a pessoa vai pagar? Complete a linha com um valor que cubra os 18 reais.",
                before, new OperatorsState(all.subList(0, 3), List.of("total"), List.of(total), List.of("pago", "?"), true, null)),
            step("pay", 5, "O caixa recebeu " + paid + " reais. O valor foi guardado em pago.",
                after, all.subList(0, 4), List.of("pago"), List.of("pago", "R$ " + paid), total),
            step("change", 6, "O sinal - tira: " + paid + " menos 18 dá " + change + ". O resultado foi guardado em troco.",
                after, all.subList(0, 5), List.of("total", "pago", "troco"), List.of(paid + " - " + TOTAL, "" + change), total),
            step("show-change", 7, change == 0 ? "Pagamento exato: o troco é 0." : "O programa mostrou o troco. Se o pagamento mudar, a conta muda sozinha.",
                after, all.subList(0, 5), List.of("troco"), List.of("troco", "R$ " + change), total, rest),
            step("split", 8, "Dois amigos vão dividir a conta. A barra / divide, e o resultado sempre vem com casa decimal: " + SHARE + ".",
                after, all, List.of("total", "parte"), List.of(TOTAL + " ÷ 2", SHARE), total, rest),
            step("show-split", 9, "Cada um paga 9 reais. O Python mostra 9.0 porque a divisão devolve um número decimal.",
                after, all, List.of("parte"), List.of("cada um", "R$ " + SHARE), total, rest, share));
    }

    private static List<String> program(String paid) {
        return List.of("suco = " + JUICE, "pastel = " + PASTRY, "total = 2 * suco + pastel", "print(\"Total:\", total)",
            "pago = " + paid, "troco = pago - total", "print(\"Troco:\", troco)", "parte = total / 2", "print(\"Cada um:\", parte)");
    }

    private static List<OperatorsStep> mistake() {
        var wrong = List.of("total = 18", "pessoas = 0", "print(total / pessoas)");
        var stored = List.of(whole("total", TOTAL), whole("pessoas", 0));
        var both = List.of("total", "pessoas");
        return List.of(
            step("store-total", 1, "A conta deu 18 reais.", wrong, stored.subList(0, 1), List.of("total"), List.of("total", "R$ 18")),
            step("store-people", 2, "Alguém escreveu 0 no número de pessoas. Até aqui, o Python aceita.",
                wrong, stored, List.of("pessoas"), List.of("pessoas", "0")),
            new OperatorsStep("zero-division", 3, "Não dá para dividir 18 reais entre zero pessoas. O programa parou e avisou o motivo.",
                wrong, new OperatorsState(stored, both, List.of(), List.of("18 ÷ 0", "erro"), false, "ZeroDivisionError: division by zero")),
            step("fixed", 3, "Com 2 pessoas, a divisão funciona e o programa vai até o fim.",
                List.of("total = 18", "pessoas = 2", "print(total / pessoas)"), List.of(whole("total", TOTAL), whole("pessoas", 2)),
                both, List.of("18 ÷ 2", SHARE), SHARE));
    }

    private static Variable whole(String name, int value) { return new Variable(name, String.valueOf(value), "int"); }

    private static OperatorsStep step(String id, int line, String caption, List<String> code, List<Variable> variables,
                                      List<String> active, List<String> display, String... output) {
        return new OperatorsStep(id, line, caption, code, new OperatorsState(variables, active, List.of(output), display, false, null));
    }
}
