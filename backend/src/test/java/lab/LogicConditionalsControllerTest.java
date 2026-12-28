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
class LogicConditionalsControllerTest {
    private static final String BASE = "/api/logic/conditionals";
    @Autowired
    MockMvc api;

    private ResultActions card(String body) throws Exception {
        return api.perform(post(BASE + "/simulations").contentType("application/json").content(body));
    }

    @Test
    void openingBringsTheVisitorToTheReaderAndWaits() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalSteps").value(8))
            .andExpect(jsonPath("$.opening[*].line").value(contains(1, 2)))
            .andExpect(jsonPath("$.opening[*].state.place").value(contains("reader", "reader")))
            .andExpect(jsonPath("$.opening[1].code[1]").value("creditos = ____"))
            .andExpect(jsonPath("$.opening[1].state.waiting").value(true))
            .andExpect(jsonPath("$.opening[1].state.variables", hasSize(0)))
            .andExpect(jsonPath("$.steps").doesNotExist());
    }

    @ParameterizedTest
    @CsvSource({"3,2", "1,0", "' 10 ',9"})
    void withCreditOnlyTheIfPathRunsAndTheGateOpens(String credits, int left) throws Exception {
        card("{\"credits\":\"" + credits + "\"}")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps[*].line").value(contains(1, 2, 2, 3, 3, 4, 5, 8)))
            .andExpect(jsonPath("$.steps[4].state.display").value(contains(credits.strip() + " >= 1", "True")))
            .andExpect(jsonPath("$.steps[3].state.skipped", hasSize(0)))
            .andExpect(jsonPath("$.steps[4].state.skipped").value(contains(6, 7)))
            // A barra só abre na linha que autoriza a entrada, e é nela que a pessoa atravessa.
            .andExpect(jsonPath("$.steps[*].state.gate").value(contains("closed", "closed", "closed", "checking", "checking", "open", "open", "open")))
            .andExpect(jsonPath("$.steps[*].state.place").value(contains("reader", "reader", "reader", "reader", "reader", "inside", "inside", "inside")))
            .andExpect(jsonPath("$.steps[7].state.variables[0].value").value(String.valueOf(left)))
            .andExpect(jsonPath("$.steps[7].state.output").value(contains("Passe o cartão", "Pode entrar", "Créditos: " + left)));
    }

    @Test
    void withoutCreditTheProgramJumpsToElseAndNobodyEnters() throws Exception {
        card("{\"credits\":\"0\"}")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps[*].line").value(contains(1, 2, 2, 3, 3, 6, 7, 8)))
            .andExpect(jsonPath("$.steps[4].state.display").value(contains("0 >= 1", "False")))
            .andExpect(jsonPath("$.steps[4].state.skipped").value(contains(4, 5)))
            .andExpect(jsonPath("$.steps[5].state.gate").value("denied"))
            .andExpect(jsonPath("$.steps[*].state.place").value(contains("reader", "reader", "reader", "reader", "reader", "back", "recharge", "recharge")))
            .andExpect(jsonPath("$.steps[7].state.output").value(contains("Passe o cartão", "Recarregue o cartão", "Créditos: 0")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"credits\":\"\"}", "{\"credits\":\"dois\"}", "{\"credits\":\"1.5\"}", "{\"credits\":\"-1\"}",
        "{\"credits\":\"11\"}", "{\"credits\":\"03\"}", "{\"credits\":\"99999999999\"}"})
    void onlyAWholeNumberFromZeroToTenIsAccepted(String body) throws Exception {
        card(body).andExpect(status().isBadRequest());
    }

    @Test
    void missingIndentationStopsTheProgramBeforeItStarts() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(jsonPath("$.mistake[*].id").value(contains("no-indent", "indentation-error", "fixed-indent")))
            .andExpect(jsonPath("$.mistake[1].state.error").value("IndentationError: expected an indented block after 'if' statement on line 2"))
            // O programa nem começou: nada na tela, nada guardado e ninguém sai do lugar.
            .andExpect(jsonPath("$.mistake[1].state.output", hasSize(0)))
            .andExpect(jsonPath("$.mistake[1].state.variables", hasSize(0)))
            .andExpect(jsonPath("$.mistake[1].state.place").value("door"))
            .andExpect(jsonPath("$.mistake[2].code[2]").value("    print(\"Pode entrar\")"))
            .andExpect(jsonPath("$.mistake[2].state.output").value(contains("Pode entrar")));
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotUseTheLesson() throws Exception {
        api.perform(get(BASE + "/state")).andExpect(status().isUnauthorized());
        card("{\"credits\":\"3\"}").andExpect(status().isUnauthorized());
    }
}
