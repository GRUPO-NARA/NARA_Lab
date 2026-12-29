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
class LogicFunctionsControllerTest {
    private static final String BASE = "/api/logic/functions";
    @Autowired
    MockMvc api;

    private ResultActions average(String first, String second) throws Exception {
        return api.perform(post("/api/logic/functions-average/simulations").contentType("application/json").content("{\"first\":\"" + first + "\",\"second\":\"" + second + "\"}"));
    }

    private ResultActions both(String first, String second, String minimum) throws Exception {
        return api.perform(post(BASE + "/simulations").contentType("application/json")
            .content("{\"first\":\"" + first + "\",\"second\":\"" + second + "\",\"minimum\":\"" + minimum + "\"}"));
    }

    @Test
    void definingDoesNotRunTheFunction() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.opening[*].line").value(contains(1, 4)))
            .andExpect(jsonPath("$.opening[0].state.skipped").value(contains(2, 3)))
            .andExpect(jsonPath("$.opening[0].state.variables", hasSize(0)))
            .andExpect(jsonPath("$.opening[0].state.output", hasSize(0)))
            .andExpect(jsonPath("$.opening[1].code[3]").value("nota = media(____, ____)"))
            .andExpect(jsonPath("$.opening[1].state.waiting").value(true));
    }

    @ParameterizedTest
    @CsvSource({"8,6,7.0", "7,8,7.5", "0,0,0.0", "10,10,10.0", "0,5,2.5"})
    void theCallEntersTheFunctionAndComesBackWithTheResult(String first, String second, String result) throws Exception {
        average(first, second)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps[*].line").value(contains(1, 4, 4, 1, 2, 3, 4, 5, 1, 5, 7)))
            .andExpect(jsonPath("$.steps[3].state.local.name").value("media"))
            .andExpect(jsonPath("$.steps[3].state.local.variables[*].name").value(contains("a", "b")))
            .andExpect(jsonPath("$.steps[3].state.local.variables[*].value").value(contains(first, second)))
            .andExpect(jsonPath("$.steps[5].state.local.variables[2].value").value(result))
            .andExpect(jsonPath("$.steps[5].state.variables", hasSize(0)))
            .andExpect(jsonPath("$.steps[5].state.machine.result").value(result))
            // Ao voltar, sobra só nota: as variáveis da função somem.
            .andExpect(jsonPath("$.steps[6].state.local").value(nullValue()))
            .andExpect(jsonPath("$.steps[6].state.variables[*].name").value(contains("nota")))
            .andExpect(jsonPath("$.steps[7].state.output").value(contains("Média: " + result)))
            .andExpect(jsonPath("$.steps[10].state.part").value(2))
            .andExpect(jsonPath("$.steps[10].state.waiting").value(true));
    }

    @ParameterizedTest
    @CsvSource({"'',7,recuperação,recuperação", "7,7,recuperação,recuperação", "6,6,recuperação,aprovado", "5,5,aprovado,aprovado"})
    void theMinimumChangesWhoPassesAndHasADefault(String minimum, String used, String carlos, String pedro) throws Exception {
        both("8", "6", minimum)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps", hasSize(24)))
            .andExpect(jsonPath("$.steps[12].code[6]").value("    print(nome, situacao(turma[nome]" + (minimum.isEmpty() ? "" : ", " + minimum) + "))"))
            .andExpect(jsonPath("$.steps[13].state.local.variables[*].value").value(contains("8", used)))
            .andExpect(jsonPath("$.steps[13].state.machine.inputs[1].standard").value(minimum.isEmpty()))
            .andExpect(jsonPath("$.steps[23].state.output").value(contains("Ana aprovado", "Carlos " + carlos, "Pedro " + pedro)));
    }

    @Test
    void returnEndsTheFunctionAndEachPersonLeavesOnce() throws Exception {
        both("8", "6", "6")
            .andExpect(jsonPath("$.steps[*].line").value(contains(1, 4, 4, 1, 2, 3, 4, 5, 1, 5, 7, 6, 7, 2, 3, 7, 6, 2, 4, 7, 6, 2, 3, 7)))
            .andExpect(jsonPath("$.steps[14].state.skipped").value(contains(4)))
            .andExpect(jsonPath("$.steps[18].state.skipped").value(contains(3)))
            .andExpect(jsonPath("$.steps[15].state.people[*].person").value(contains("Ana", "Carlos", "Pedro")))
            .andExpect(jsonPath("$.steps[15].state.people[0].place").value("exit"))
            .andExpect(jsonPath("$.steps[16].state.people[*].person").value(contains("Carlos", "Pedro")))
            .andExpect(jsonPath("$.steps[23].state.people[*].person").value(contains("Pedro")));
    }

    @Test
    void theFullRunStartsWithTheSameStepsOfTheFirstPart() throws Exception {
        var mapper = new com.fasterxml.jackson.databind.ObjectMapper();
        var first = mapper.readTree(average("9", "4").andReturn().getResponse().getContentAsByteArray()).path("steps");
        var full = mapper.readTree(both("9", "4", "5").andReturn().getResponse().getContentAsByteArray()).path("steps");
        for (int i = 0; i < first.size(); i++) org.junit.jupiter.api.Assertions.assertEquals(first.get(i), full.get(i));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "11", "-1", "oito", "7.5", "07"})
    void onlyWholeGradesFromZeroToTenAreAccepted(String grade) throws Exception {
        average(grade, "6").andExpect(status().isBadRequest());
        average("6", grade).andExpect(status().isBadRequest());
        both(grade, "6", "6").andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = {"4", "8", "seis", "6.5"})
    void onlyTheOfferedMinimumsAreAccepted(String minimum) throws Exception {
        both("8", "6", minimum).andExpect(status().isBadRequest());
    }

    @Test
    void theMinimumMustBeSentEvenWhenEmpty() throws Exception {
        api.perform(post(BASE + "/simulations").contentType("application/json").content("{\"first\":\"8\",\"second\":\"6\"}")).andExpect(status().isBadRequest());
    }

    @Test
    void mistakesShowTheRealMessagesAndTheFix() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(jsonPath("$.missing[1].state.error").value("TypeError: media() missing 1 required positional argument: 'b'"))
            .andExpect(jsonPath("$.missing[2].state.output").value(contains("Média: 7.0")))
            // Sem return não há mensagem de erro: a função mostra o valor, mas devolve None.
            .andExpect(jsonPath("$.printed[1].state.output").value(contains("7.0")))
            .andExpect(jsonPath("$.printed[2].state.variables[0].value").value("None"))
            .andExpect(jsonPath("$.printed[2].state.output").value(contains("7.0", "Média: None")))
            .andExpect(jsonPath("$.printed[3].state.output").value(contains("Média: 7.0")))
            .andExpect(jsonPath("$.scope[2].state.error").value("NameError: name 'resultado' is not defined"))
            .andExpect(jsonPath("$.scope[3].state.output").value(contains("7.0")));
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotUseTheLesson() throws Exception {
        api.perform(get(BASE + "/state")).andExpect(status().isUnauthorized());
        average("8", "6").andExpect(status().isUnauthorized());
        both("8", "6", "6").andExpect(status().isUnauthorized());
    }
}
