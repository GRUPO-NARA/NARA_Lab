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
class LogicSimulationControllerTest {
    private static final String BASE = "/api/logic/print-input";
    @Autowired
    MockMvc api;

    private ResultActions answer(String body) throws Exception {
        return api.perform(post(BASE + "/simulations").contentType("application/json").content(body));
    }

    @Test
    void openingStopsAtTheQuestionWithoutAnAnswer() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalSteps").value(4))
            .andExpect(jsonPath("$.opening[*].id").value(contains("welcome", "ask")))
            .andExpect(jsonPath("$.opening[0].state.waiting").value(false))
            .andExpect(jsonPath("$.opening[1].line").value(2))
            .andExpect(jsonPath("$.opening[1].state.waiting").value(true))
            .andExpect(jsonPath("$.opening[1].state.name").value(nullValue()))
            // Sem "steps" na raiz: a abertura e o erro nunca contam como aula vista.
            .andExpect(jsonPath("$.steps").doesNotExist());
    }

    @Test
    void answerIsStoredAndUsedByTheLastLine() throws Exception {
        answer("{\"name\":\"  Bia  \"}")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps[*].id").value(contains("welcome", "ask", "store", "greet")))
            .andExpect(jsonPath("$.steps[*].line").value(contains(1, 2, 2, 3)))
            .andExpect(jsonPath("$.steps[1].state.name").value(nullValue()))
            .andExpect(jsonPath("$.steps[2].state.name").value("Bia"))
            .andExpect(jsonPath("$.steps[3].state.output").value(contains(
                "Bem-vindo ao NARA!", "Qual é o seu nome? Bia", "Olá, Bia!")))
            .andExpect(jsonPath("$.steps[3].state.panel").value("Olá, Bia!"));
    }

    @Test
    void namesAreKeptAsPlainText() throws Exception {
        answer("{\"name\":\"D'Ávila <b>\"}").andExpect(status().isOk())
            .andExpect(jsonPath("$.steps[3].state.panel").value("Olá, D'Ávila <b>!"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"name\":\"   \"}", "{\"name\":\"Ana\\nBia\"}",
        "{\"name\":\"aaaaaaaaaabbbbbbbbbbccccccccccd\"}"})
    void rejectsMissingLongOrMultilineAnswers(String body) throws Exception {
        answer(body).andExpect(status().isBadRequest());
    }

    @Test
    void missingQuotesStopTheProgramAndShowTheFix() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(jsonPath("$.mistake[*].id").value(contains("without-quotes", "name-error", "fixed")))
            .andExpect(jsonPath("$.mistake[1].code[0]").value("print(Olá)"))
            .andExpect(jsonPath("$.mistake[1].state.error").value("NameError: name 'Olá' is not defined"))
            .andExpect(jsonPath("$.mistake[2].code[0]").value("print(\"Olá\")"))
            .andExpect(jsonPath("$.mistake[2].state.error").value(nullValue()))
            .andExpect(jsonPath("$.mistake[2].state.output").value(contains("Olá")));
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotUseTheLesson() throws Exception {
        api.perform(get(BASE + "/state")).andExpect(status().isUnauthorized());
        answer("{\"name\":\"Ana\"}").andExpect(status().isUnauthorized());
    }
}
