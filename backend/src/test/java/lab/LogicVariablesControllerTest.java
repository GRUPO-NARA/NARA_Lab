package lab;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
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
class LogicVariablesControllerTest {
    private static final String BASE = "/api/logic/variables";
    @Autowired
    MockMvc api;

    private ResultActions complete(String body) throws Exception {
        return api.perform(post(BASE + "/simulations").contentType("application/json").content(body));
    }

    @Test
    void openingFillsOneLockerPerLineAndStopsAtTheBlank() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalSteps").value(8))
            .andExpect(jsonPath("$.opening[*].line").value(contains(1, 2, 3, 4, 5, 6)))
            .andExpect(jsonPath("$.opening[0].state.variables[*].name").value(contains("nome")))
            .andExpect(jsonPath("$.opening[3].state.variables[*].type").value(contains("str", "int", "float", "bool")))
            .andExpect(jsonPath("$.opening[3].state.variables[*].value").value(contains("\"Ana\"", "18", "1.65", "True")))
            // Ler não esvazia: depois do print, os quatro valores continuam guardados.
            .andExpect(jsonPath("$.opening[4].state.output").value(contains("Ana 18")))
            .andExpect(jsonPath("$.opening[4].state.variables", hasSize(4)))
            .andExpect(jsonPath("$.opening[4].state.active").value(contains("nome", "idade")))
            .andExpect(jsonPath("$.opening[5].state.waiting").value(true))
            .andExpect(jsonPath("$.opening[5].code[5]").value("idade = ____"))
            .andExpect(jsonPath("$.steps").doesNotExist());
    }

    @Test
    void completedLineReplacesTheOldValueInTheSameLocker() throws Exception {
        complete("{\"age\":\" 21 \"}")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps[*].id").value(contains("store-name", "store-age", "store-height", "store-freshman", "show", "blank", "replace", "show-again")))
            .andExpect(jsonPath("$.steps[5].state.variables[1].value").value("18"))
            .andExpect(jsonPath("$.steps[6].code[5]").value("idade = 21"))
            .andExpect(jsonPath("$.steps[6].state.variables", hasSize(4)))
            .andExpect(jsonPath("$.steps[6].state.variables[1].value").value("21"))
            .andExpect(jsonPath("$.steps[7].state.output").value(contains("Ana 18", "Ana 21")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"age\":\"\"}", "{\"age\":\"vinte\"}", "{\"age\":\"19.5\"}", "{\"age\":19.5}", "{\"age\":\"0\"}",
        "{\"age\":\"-3\"}", "{\"age\":\"121\"}", "{\"age\":\"18\"}", "{\"age\":\"99999999999\"}"})
    void onlyAnotherWholeNumberCompletesTheLine(String body) throws Exception {
        complete(body).andExpect(status().isBadRequest());
    }

    @Test
    void joiningTextAndNumberStopsTheProgramAndShowsTheFix() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(jsonPath("$.mistake[*].id").value(contains("store-age", "type-error", "fixed")))
            .andExpect(jsonPath("$.mistake[1].code[1]").value("print(\"Idade: \" + idade)"))
            .andExpect(jsonPath("$.mistake[1].state.error").value("TypeError: can only concatenate str (not \"int\") to str"))
            .andExpect(jsonPath("$.mistake[2].code[1]").value("print(\"Idade:\", idade)"))
            .andExpect(jsonPath("$.mistake[2].state.output").value(contains("Idade: 18")));
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotUseTheLesson() throws Exception {
        api.perform(get(BASE + "/state")).andExpect(status().isUnauthorized());
        complete("{\"age\":\"21\"}").andExpect(status().isUnauthorized());
    }
}
