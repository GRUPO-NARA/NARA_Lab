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
 * Aula 1 de Lógica: print e input na recepção do campus.
 * O programa em Python é didático: suas etapas são calculadas aqui e nenhum código do aluno é executado.
 */
@RestController
@RequestMapping("/api/logic")
@Tag(name = "Módulo — Lógica de Programação",
    description = "Simulações didáticas de Python para quem nunca programou.")
public class LogicSimulationController {
    static final int MAX_NAME = 30;
    private static final String WELCOME = "Bem-vindo ao NARA!";
    private static final String QUESTION = "Qual é o seu nome?";
    private static final List<String> PROGRAM = List.of(
        "print(\"" + WELCOME + "\")",
        "nome = input(\"" + QUESTION + " \")",
        "print(\"Olá, \" + nome + \"!\")");

    record PrintInputRequest(
        @Schema(description = "O que o aluno digitou quando o input parou o programa.", maxLength = MAX_NAME,
            requiredMode = Schema.RequiredMode.REQUIRED) String name) {}

    @Schema(description = "Situação do programa ao fim da etapa. name só existe depois que o input recebe a resposta.")
    record PrintInputState(String panel, List<String> output,
                           @Schema(types = {"string", "null"}) String name, boolean waiting,
                           @Schema(types = {"string", "null"}) String error) {}

    record PrintInputStep(String id, @Schema(description = "Linha em execução, a partir de 1.") int line,
                          String caption, List<String> code, PrintInputState state) {}

    @Schema(description = "Abertura até a pergunta e exemplo de erro. Não contam como aula vista.")
    record PrintInputPreview(int totalSteps, List<PrintInputStep> opening, List<PrintInputStep> mistake) {}

    record PrintInputRun(List<PrintInputStep> steps) {}

    /** Entrega as etapas até a pergunta: a página só continua depois que o aluno responder. */
    @GetMapping("/print-input/state")
    @Operation(summary = "Abrir a aula de print e input",
        description = "Retorna as etapas até o input e o exemplo de esquecer as aspas.")
    public PrintInputPreview opening() {
        return new PrintInputPreview(steps("").size(), steps("").subList(0, 2), mistake());
    }

    /** Recalcula a sequência inteira com a resposta. O nome não é gravado nem registrado em log. */
    @PostMapping("/print-input/simulations")
    @Operation(summary = "Responder ao input e continuar o programa",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = PrintInputRequest.class),
                examples = @ExampleObject(name = "Resposta", value = "{\"name\":\"Ana\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência calculada.",
        content = @Content(schema = @Schema(implementation = PrintInputRun.class)))
    @ApiResponse(responseCode = "400", description = "Resposta vazia, longa demais ou com mais de uma linha.", content = @Content)
    public PrintInputRun answer(@RequestBody PrintInputRequest request) {
        String name = request.name() == null ? "" : request.name().strip();
        if (name.isEmpty() || name.length() > MAX_NAME || name.chars().anyMatch(Character::isISOControl))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Digite um nome de até " + MAX_NAME + " caracteres, em uma linha.");
        return new PrintInputRun(steps(name));
    }

    private static List<PrintInputStep> steps(String name) {
        String hello = "Olá, " + name + "!";
        return List.of(
            step("welcome", 1, "O print mostra a mensagem que está entre aspas. Depois, o programa segue para a próxima linha.",
                WELCOME, null, false, WELCOME),
            step("ask", 2, "O input fez uma pergunta e parou o programa. Ele só continua depois da sua resposta.",
                QUESTION, null, true, WELCOME, QUESTION),
            step("store", 2, "A sua resposta ficou guardada com o nome que está antes do sinal de igual: nome.",
                QUESTION, name, false, WELCOME, QUESTION + " " + name),
            step("greet", 3, "O print juntou o texto entre aspas com o que estava guardado em nome.",
                hello, name, false, WELCOME, QUESTION + " " + name, hello));
    }

    private static PrintInputStep step(String id, int line, String caption, String panel, String name, boolean waiting, String... output) {
        return new PrintInputStep(id, line, caption, PROGRAM, new PrintInputState(panel, List.of(output), name, waiting, null));
    }

    private static List<PrintInputStep> mistake() {
        var wrong = List.of("print(Olá)");
        String error = "NameError: name 'Olá' is not defined";
        var steps = new ArrayList<PrintInputStep>();
        steps.add(new PrintInputStep("without-quotes", 1, "Aqui a palavra Olá está sem aspas. Veja o que o Python faz com ela.",
            wrong, new PrintInputState("", List.of(), null, false, null)));
        steps.add(new PrintInputStep("name-error", 1, "Sem aspas, o Python procurou algo guardado com o nome Olá. Como não existe, o programa parou.",
            wrong, new PrintInputState("ERRO", List.of(), null, false, error)));
        steps.add(new PrintInputStep("fixed", 1, "Com as aspas, o Python entende que Olá é um texto e mostra a palavra na tela.",
            List.of("print(\"Olá\")"), new PrintInputState("Olá", List.of("Olá"), null, false, null)));
        return List.copyOf(steps);
    }
}
