package lab;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@WithMockUser(roles = "LEARNER")
@AutoConfigureMockMvc
class LogicLoopsControllerTest {
    private static final String BASE = "/api/logic/loops";
    @Autowired
    MockMvc api;

    private ResultActions range(String values) throws Exception {
        return api.perform(post("/api/logic/loops-range/simulations").contentType("application/json").content("{\"range\":" + values + "}"));
    }

    private ResultActions both(String values, String queue) throws Exception {
        return api.perform(post(BASE + "/simulations").contentType("application/json").content("{\"range\":" + values + ",\"queue\":\"" + queue + "\"}"));
    }

    @Test
    void openingShowsFourPeopleAndWaitsForTheRange() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.opening[*].line").value(contains(1, 2)))
            .andExpect(jsonPath("$.opening[1].code[1]").value("for numero in range(____):"))
            .andExpect(jsonPath("$.opening[1].state.people[*].place").value(contains("p0", "p1", "p2", "p3")))
            .andExpect(jsonPath("$.opening[1].state.waiting").value(true));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {"[\"3\"]|3|0,1,2", "[\"0\",\"2\"]|0, 2|0,1", "[\"1\",\"4\"]|1, 4|1,2,3", "[\"0\",\"4\",\"2\"]|0, 4, 2|0,2",
        "[\" 0 \",\"4\",\"3\"]|0, 4, 3|0,3", "[\"0\"]|0|", "[\"3\",\"1\"]|3, 1|"})
    void eachFormOfRangeCallsOnlyItsNumbers(String values, String written, String numbers) throws Exception {
        var called = numbers == null ? java.util.List.<String>of() : java.util.List.of(numbers.split(","));
        var output = new java.util.ArrayList<String>(java.util.List.of("Impressora ligada"));
        called.forEach(n -> output.add("Crachá " + n));
        output.add("Fim da impressão");
        int finish = 3 + 2 * called.size();
        range(values)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps[2].code[1]").value("for numero in range(" + written + "):"))
            .andExpect(jsonPath("$.steps[*].id", hasSize(finish + 2)))
            .andExpect(jsonPath("$.steps[" + finish + "].state.output").value(output))
            // Quem não foi chamado continua no seu lugar.
            .andExpect(jsonPath("$.steps[" + finish + "].state.people[?(@.place != 'exit')]", hasSize(4 - called.size())))
            .andExpect(jsonPath("$.steps[" + (finish + 1) + "].state.part").value(2))
            .andExpect(jsonPath("$.steps[" + (finish + 1) + "].state.waiting").value(true));
    }

    @Test
    void theCurrentLineGoesBackToTheForOnEveryTurn() throws Exception {
        range("[\"0\",\"4\",\"2\"]")
            .andExpect(jsonPath("$.steps[*].line").value(contains(1, 2, 2, 2, 3, 2, 3, 4, 1)))
            .andExpect(jsonPath("$.steps[4].state.people[0].place").value("printer"))
            .andExpect(jsonPath("$.steps[4].state.people[0].badge").value(0))
            .andExpect(jsonPath("$.steps[5].state.people[0].place").value("exit"))
            .andExpect(jsonPath("$.steps[5].state.variables[0].value").value("2"));
    }

    @Test
    void whileAsksBeforeEveryTurnAndTheQueueMovesForward() throws Exception {
        both("[\"1\"]", "2")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps[*].line").value(contains(1, 2, 2, 2, 3, 4, 1, 1, 2, 3, 4, 2, 3, 4, 2, 5)))
            .andExpect(jsonPath("$.steps[7].state.people[*].place").value(contains("p0", "p1")))
            .andExpect(jsonPath("$.steps[8].state.display").value(contains("2 > 0", "True")))
            .andExpect(jsonPath("$.steps[10].state.people[*].place").value(contains("printer", "p0")))
            .andExpect(jsonPath("$.steps[14].state.display").value(contains("0 > 0", "False")))
            .andExpect(jsonPath("$.steps[14].state.skipped").value(contains(3, 4)))
            .andExpect(jsonPath("$.steps[15].state.output").value(contains("Na fila: 2", "Na fila: 1", "Fila vazia")));
    }

    /** Quem já saiu não volta: exit aparece só na etapa em que a pessoa deixa a impressora. */
    @Test
    void whoeverLeftNeverShowsUpAgain() throws Exception {
        var steps = new com.fasterxml.jackson.databind.ObjectMapper().readTree(both("[\"4\"]", "4").andReturn().getResponse().getContentAsByteArray()).path("steps");
        for (int i = 1; i < steps.size(); i++)
            for (var person : steps.get(i).path("state").path("people")) if (person.path("place").asText().equals("exit")) {
                var before = new java.util.HashMap<Integer, String>();
                steps.get(i - 1).path("state").path("people").forEach(p -> before.put(p.path("person").asInt(), p.path("place").asText()));
                org.junit.jupiter.api.Assertions.assertEquals("printer", before.get(person.path("person").asInt()), "Etapa " + i);
            }
    }

    @Test
    void anEmptyQueueNeverEntersTheWhile() throws Exception {
        both("[\"0\"]", "0")
            .andExpect(jsonPath("$.steps[*].line").value(contains(1, 2, 2, 4, 1, 1, 2, 5)))
            .andExpect(jsonPath("$.steps[7].state.output").value(contains("Fila vazia")));
    }

    /** As etapas da parte 1 abrem a execução avaliada: é assim que o quiz depende das duas partes. */
    @Test
    void theFullRunStartsWithTheSameStepsOfTheFirstPart() throws Exception {
        var mapper = new com.fasterxml.jackson.databind.ObjectMapper();
        var first = mapper.readTree(range("[\"0\",\"4\",\"2\"]").andReturn().getResponse().getContentAsByteArray()).path("steps");
        var full = mapper.readTree(both("[\"0\",\"4\",\"2\"]", "4").andReturn().getResponse().getContentAsByteArray()).path("steps");
        for (int i = 0; i < first.size(); i++) org.junit.jupiter.api.Assertions.assertEquals(first.get(i), full.get(i));
    }

    @ParameterizedTest
    @ValueSource(strings = {"null", "[]", "[\"\"]", "[\"5\"]", "[\"dois\"]", "[null]", "[\"0\",\"5\"]", "[\"4\",\"4\"]", "[\"0\",\"4\",\"0\"]", "[\"0\",\"4\",\"4\"]", "[\"-1\",\"3\"]", "[\"0\",\"1\",\"1\",\"1\"]", "[\"03\"]"})
    void onlyRangesThatFitTheRoomAreAccepted(String values) throws Exception {
        range(values).andExpect(status().isBadRequest());
        both(values, "2").andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "5", "-1", "1.5", "duas", "02"})
    void theQueueAcceptsFromZeroToFourPeople(String queue) throws Exception {
        both("[\"3\"]", queue).andExpect(status().isBadRequest());
    }

    @Test
    void mistakesShowTheRealMessagesAndTheFix() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(jsonPath("$.mistake[1].state.error").value("TypeError: 'str' object cannot be interpreted as an integer"))
            .andExpect(jsonPath("$.mistake[2].state.output").value(contains("Impressora ligada", "Crachá 0", "Crachá 1", "Crachá 2", "Fim da impressão")))
            // Sem diminuir a fila, a resposta continua True e a mesma linha se repete.
            .andExpect(jsonPath("$.endless[*].line").value(contains(1, 2, 3, 2, 3, 2, 3, 4)))
            .andExpect(jsonPath("$.endless[6].state.error").value("KeyboardInterrupt"))
            .andExpect(jsonPath("$.endless[6].state.output").value(contains("Na fila: 3", "Na fila: 3", "Na fila: 3")))
            .andExpect(jsonPath("$.endless[7].code[3]").value("    fila = fila - 1"));
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotUseTheLesson() throws Exception {
        api.perform(get(BASE + "/state")).andExpect(status().isUnauthorized());
        range("[\"3\"]").andExpect(status().isUnauthorized());
        both("[\"3\"]", "2").andExpect(status().isUnauthorized());
    }
}
