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
class LogicOperatorsControllerTest {
    private static final String BASE = "/api/logic/operators";
    @Autowired
    MockMvc api;

    private ResultActions pay(String body) throws Exception {
        return api.perform(post(BASE + "/simulations").contentType("application/json").content(body));
    }

    @Test
    void openingMultipliesBeforeAddingAndStopsAtThePayment() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalSteps").value(11))
            .andExpect(jsonPath("$.opening[*].line").value(contains(1, 2, 3, 3, 4, 5)))
            // A linha 3 tem duas contas: enquanto só a multiplicação foi feita, total ainda não existe.
            .andExpect(jsonPath("$.opening[2].state.display").value(contains("2 × 5 + 8", "10 + 8")))
            .andExpect(jsonPath("$.opening[2].state.variables[*].name").value(contains("suco", "pastel")))
            .andExpect(jsonPath("$.opening[3].state.variables[2].value").value("18"))
            .andExpect(jsonPath("$.opening[4].state.output").value(contains("Total: 18")))
            .andExpect(jsonPath("$.opening[5].state.waiting").value(true))
            .andExpect(jsonPath("$.opening[5].code[4]").value("pago = ____"))
            .andExpect(jsonPath("$.steps").doesNotExist());
    }

    @ParameterizedTest
    @CsvSource({"50,32", "' 20 ',2", "18,0", "100,82"})
    void paymentDefinesTheChangeAndDivisionIsAlwaysDecimal(String paid, String change) throws Exception {
        pay("{\"paid\":\"" + paid + "\"}")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps", hasSize(11)))
            .andExpect(jsonPath("$.steps[6].code[4]").value("pago = " + paid.strip()))
            .andExpect(jsonPath("$.steps[7].state.variables[4].value").value(change))
            .andExpect(jsonPath("$.steps[9].state.variables[5].value").value("9.0"))
            .andExpect(jsonPath("$.steps[9].state.variables[5].type").value("float"))
            .andExpect(jsonPath("$.steps[10].state.output").value(contains("Total: 18", "Troco: " + change, "Cada um: 9.0")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"paid\":\"\"}", "{\"paid\":\"vinte\"}", "{\"paid\":\"20.5\"}", "{\"paid\":\"17\"}", "{\"paid\":\"0\"}",
        "{\"paid\":\"-20\"}", "{\"paid\":\"101\"}", "{\"paid\":\"020\"}", "{\"paid\":\"99999999999\"}"})
    void onlyAWholeNumberThatCoversTheTotalIsAccepted(String body) throws Exception {
        pay(body).andExpect(status().isBadRequest());
    }

    @Test
    void dividingByZeroStopsTheProgramAndShowsTheFix() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(jsonPath("$.mistake[*].id").value(contains("store-total", "store-people", "zero-division", "fixed")))
            .andExpect(jsonPath("$.mistake[2].state.error").value("ZeroDivisionError: division by zero"))
            .andExpect(jsonPath("$.mistake[3].code[1]").value("pessoas = 2"))
            .andExpect(jsonPath("$.mistake[3].state.output").value(contains("9.0")));
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotUseTheLesson() throws Exception {
        api.perform(get(BASE + "/state")).andExpect(status().isUnauthorized());
        pay("{\"paid\":\"20\"}").andExpect(status().isUnauthorized());
    }
}
