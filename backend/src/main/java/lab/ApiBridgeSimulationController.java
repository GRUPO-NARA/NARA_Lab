package lab;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;

/** Comunicação HTTP ilustrada; não publica a API de horários nem altera dados. */
@RestController
@RequestMapping("/api/http-bridge")
@Tag(name = "Módulo backend\\Springboot")
public class ApiBridgeSimulationController {
    record Input(Integer studentId, String failure) {}
    record Request(String method, String path, Map<String, String> headers) {}
    record Response(int status, Map<String, String> headers, Map<String, Object> body) {}
    record State(int bridgeSegments, boolean bridgeReady, String phase, Request request, Response response) {}
    record Explanation(String basic, String technical) {}
    record Step(int id, String actor, String action, String motion, String dialogue,
                Explanation caption, Explanation history, State state) {}
    record Run(String schemaVersion, List<Step> steps, Response simulatedResponse) {}

    @GetMapping("/scenarios")
    public List<Map<String, String>> scenarios() {
        return List.of(Map.of("id", "api-http-bridge", "title", "API e comunicação HTTP",
            "description", "Prepare a ponte entre a casa e o CCT e acompanhe uma consulta de horários."));
    }

    @PostMapping("/simulations")
    @Operation(summary = "Simular uma consulta HTTP pela ponte",
        description = "Retorna HTTP 200 ao calcular o roteiro, inclusive para resultados didáticos 404/503. Configurações inválidas retornam HTTP 400 real.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Roteiro calculado"),
        @ApiResponse(responseCode = "400", description = "Configuração inválida")})
    public Run simulate(@RequestBody Input input) {
        if (input == null || input.studentId() == null || input.studentId() <= 0
                || input.failure() == null || !Set.of("none", "wrong-route", "service-unavailable").contains(input.failure())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe studentId positivo e failure válido.");
        }
        String route = input.failure().equals("wrong-route") ? "/api/horario" : "/api/horarios";
        Request request = new Request("GET", route + "?alunoId=" + input.studentId(), Map.of("Accept", "application/json"));
        int status = input.failure().equals("wrong-route") ? 404
            : input.failure().equals("service-unavailable") ? 503 : input.studentId() > 3 ? 404 : 200;
        Map<String, Object> body;
        if (status == 200) {
            body = Map.of("alunoId", input.studentId(), "disciplina", "Programação", "sala", "CCT-102", "horario", "08:00");
        } else {
            String code = input.failure().equals("wrong-route") ? "ROUTE_NOT_FOUND"
                : status == 503 ? "SERVICE_UNAVAILABLE" : "TIMETABLE_NOT_FOUND";
            String message = input.failure().equals("wrong-route") ? "Rota não encontrada. Use /api/horarios."
                : status == 503 ? "Serviço de horários temporariamente indisponível." : "Horário não encontrado para este aluno.";
            body = Map.of("code", code, "message", message);
        }
        Response response = new Response(status, Map.of("Content-Type", "application/json"), body);
        var steps = new ArrayList<Step>();
        add(steps, "student", "need", "idle", 0, "Quero descobrir a sala e o horário da minha aula no CCT.",
            "A pessoa usa uma aplicação cliente, representada pela casa. O objetivo é obter informações para estudar.",
            "O cliente consulta uma API HTTP. O sprite é a pessoa; as mensagens, não o usuário, atravessam a ponte.", request, null);
        add(steps, "bridge", "route", "build", 1, "Primeiro definimos o endereço: /api/horarios.",
            "A primeira parte da ponte apresenta a rota que permite consultar horários. A API precisa estar preparada antes do atendimento.",
            "O contrato define GET /api/horarios. A construção é uma analogia da preparação da interface, não de cada requisição.", request, null);
        add(steps, "bridge", "method", "build", 2, "GET significa consultar. alunoId identifica a consulta desejada.",
            "O método informa a ação. O parâmetro alunoId escolhe de qual aluno queremos o horário; consultar não altera os registros.",
            "GET com query parameter alunoId. Não há corpo JSON nesta requisição; Accept anuncia o formato de resposta aceito.", request, null);
        add(steps, "bridge", "format", "build", 3, "Combinamos uma resposta em JSON. A ponte está pronta para receber mensagens.",
            "JSON organiza os campos da resposta. A ponte representa um contrato disponível, não uma passagem física para a pessoa.",
            "A resposta usa Content-Type: application/json. A ponte permanece pronta nos próximos passos, mesmo quando o resultado é um erro HTTP.", request, null);
        add(steps, "student", "request", "request", 3, "Minha aplicação envia: GET " + request.path(),
            "O envelope atravessa da casa ao CCT. Ele transporta o pedido de consulta, enquanto o estudante continua em casa.",
            "Requisição ilustrativa: " + request.method() + " " + request.path() + ", Accept: application/json. Esta rota não é chamada pelo navegador de verdade.", request, null);
        add(steps, "cct", "process", "idle", 3, status == 200 ? "Recebi a consulta e encontrei as informações da aula." : "Recebi a consulta; vou explicar o problema na resposta.",
            "O backend interpreta a rota e o parâmetro e tenta obter as informações. A consulta não cadastra nem altera um horário.",
            "A aula distingue rota inexistente, horário ausente e serviço temporariamente indisponível. O resultado ainda não foi entregue ao cliente.", request, null);
        add(steps, "cct", "response", "response", 3, "A resposta volta ao cliente com HTTP " + status + " e um corpo JSON.",
            status == 200 ? "O envelope traz disciplina, sala e horário. O retorno faz parte da comunicação, assim como o pedido."
                : "O envelope traz um status de erro e uma explicação. A ponte continua pronta: receber um erro HTTP não significa que ela desapareceu.",
            "Resposta ilustrativa HTTP " + status + ", Content-Type: application/json. O serviço responde 503 nesta falha simulada; não representamos ausência total de resposta de rede.", request, response);
        add(steps, "student", "result", "idle", 3, status == 200 ? "Minha aula de Programação será na sala CCT-102, às 08:00!"
            : String.valueOf(body.get("message")),
            "A aplicação cliente interpreta o JSON e apresenta o resultado à pessoa. Agora ela sabe a informação ou o motivo de não obtê-la.",
            "Fim da consulta didática, sem mutações. Uma nova consulta usa o mesmo contrato; repetir a preparação da ponte em uma nova execução serve apenas para revisar o conceito.", request, response);
        return new Run("1.0", List.copyOf(steps), response);
    }

    private void add(List<Step> steps, String actor, String action, String motion, int segments,
                     String dialogue, String basic, String technical, Request request, Response response) {
        var explanation = new Explanation(basic, technical);
        steps.add(new Step(steps.size() + 1, actor, action, motion, dialogue, explanation, explanation,
            new State(segments, segments == 3, action, request, response)));
    }
}
