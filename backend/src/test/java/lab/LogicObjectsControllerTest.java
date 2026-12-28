package lab;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@WithMockUser(roles = "LEARNER")
@AutoConfigureMockMvc
class LogicObjectsControllerTest {
    private static final String BASE = "/api/logic/objects";
    @Autowired
    MockMvc api;

    private ResultActions robot(String battery) throws Exception {
        return api.perform(post("/api/logic/objects-robot/simulations").contentType("application/json").content("{\"battery\":\"" + battery + "\"}"));
    }

    private ResultActions both(String battery, String kind) throws Exception {
        return api.perform(post(BASE + "/simulations").contentType("application/json").content("{\"battery\":\"" + battery + "\",\"kind\":\"" + kind + "\"}"));
    }

    private static JsonNode steps(ResultActions result) throws Exception {
        return new ObjectMapper().readTree(result.andReturn().getResponse().getContentAsByteArray()).path("steps");
    }

    @Test
    void theClassIsAPlanAndInitFillsTheAttributesOneByOne() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.opening[*].line").value(contains(1, 7, 3, 4, 8)))
            .andExpect(jsonPath("$.opening[0].state.robots", hasSize(0)))
            .andExpect(jsonPath("$.opening[0].state.classes[0].attributes").value(contains("nome", "bateria")))
            .andExpect(jsonPath("$.opening[0].state.classes[0].methods").value(contains("trabalhar()")))
            .andExpect(jsonPath("$.opening[1].state.robots[0].attributes", hasSize(0)))
            .andExpect(jsonPath("$.opening[2].state.robots[0].attributes[*].name").value(contains("nome")))
            .andExpect(jsonPath("$.opening[2].state.pointer.name").value("self"))
            .andExpect(jsonPath("$.opening[3].state.robots[0].attributes[*].value").value(contains("\"Beto\"", "100")))
            .andExpect(jsonPath("$.opening[4].code[7]").value("lia = Robo(\"Lia\", ____)"))
            .andExpect(jsonPath("$.opening[4].state.waiting").value(true));
    }

    @ParameterizedTest
    @ValueSource(strings = {"30", "80", "100"})
    void onlyTheRobotThatWorksLosesBattery(String battery) throws Exception {
        robot(battery)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps[*].line").value(contains(1, 7, 3, 4, 8, 8, 9, 6, 10, 11, 1, 6, 12)))
            .andExpect(jsonPath("$.steps[5].code[7]").value("lia = Robo(\"Lia\", " + battery + ")"))
            .andExpect(jsonPath("$.steps[7].state.pointer.robot").value("beto"))
            .andExpect(jsonPath("$.steps[7].state.active").value(contains("beto.bateria")))
            .andExpect(jsonPath("$.steps[7].state.robots[0].attributes[1].value").value("70"))
            .andExpect(jsonPath("$.steps[7].state.robots[1].attributes[1].value").value(battery))
            .andExpect(jsonPath("$.steps[9].state.output").value(contains("Beto 70", "Lia " + battery)))
            .andExpect(jsonPath("$.steps[11].state.classes[1].parent").value("Robo"))
            .andExpect(jsonPath("$.steps[12].state.part").value(2))
            .andExpect(jsonPath("$.steps[12].state.waiting").value(true));
    }

    @ParameterizedTest
    @CsvSource({"Robo,espera,5,wait", "Pintor,pinta,8,paint1", "Entregador,entrega,11,deliver1"})
    void theSameCallRunsTheMethodOfEachClass(String kind, String action, int line, String place) throws Exception {
        both("80", kind)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps", hasSize(23)))
            .andExpect(jsonPath("$.steps[13].code[11]").value("equipe = [Pintor(\"Lia\"), Entregador(\"Beto\"), " + kind + "(\"Max\")]"))
            .andExpect(jsonPath("$.steps[13].state.robots[*].kind").value(contains("Pintor", "Entregador", kind)))
            .andExpect(jsonPath("$.steps[13].state.robots[*].attributes[0].value").value(contains("\"Lia\"", "\"Beto\"", "\"Max\"")))
            .andExpect(jsonPath("$.steps[15].line").value(8))
            .andExpect(jsonPath("$.steps[18].line").value(11))
            .andExpect(jsonPath("$.steps[21].line").value(line))
            .andExpect(jsonPath("$.steps[22].state.robots[*].place").value(contains("paint0", "deliver0", place)))
            .andExpect(jsonPath("$.steps[22].state.output").value(contains("Lia pinta", "Beto entrega", "Max " + action)));
    }

    @Test
    void theFullRunStartsWithTheSameStepsOfTheFirstPart() throws Exception {
        var first = steps(robot("55"));
        var full = steps(both("55", "Robo"));
        assertEquals(13, first.size());
        for (int i = 0; i < first.size(); i++) assertEquals(first.get(i), full.get(i));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "29", "101", "-50", "oitenta", "80.5", "080"})
    void onlyWholeBatteriesFromThirtyToOneHundredAreAccepted(String battery) throws Exception {
        robot(battery).andExpect(status().isBadRequest());
        both(battery, "Robo").andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "robo", "Soldador", "Pintor "})
    void onlyTheOfferedClassesAreAccepted(String kind) throws Exception {
        both("80", kind).andExpect(status().isBadRequest());
    }

    @Test
    void missingFieldsAreRejected() throws Exception {
        api.perform(post(BASE + "/simulations").contentType("application/json").content("{\"battery\":\"80\"}")).andExpect(status().isBadRequest());
        api.perform(post(BASE + "/simulations").contentType("application/json").content("{\"kind\":\"Robo\"}")).andExpect(status().isBadRequest());
    }

    @Test
    void mistakesShowTheRealMessagesAndTheFix() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(jsonPath("$.self[1].state.error").value("TypeError: Robo.trabalhar() takes 0 positional arguments but 1 was given"))
            .andExpect(jsonPath("$.self[2].state.output").value(contains("entrega")))
            .andExpect(jsonPath("$.attribute[1].state.error").value("AttributeError: 'Robo' object has no attribute 'bateria'"))
            .andExpect(jsonPath("$.attribute[2].state.output").value(contains("Lia")))
            .andExpect(jsonPath("$.hidden[1].state.error").value("AttributeError: 'Robo' object has no attribute '__bateria'"))
            .andExpect(jsonPath("$.hidden[2].state.output").value(contains("80")));
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotUseTheLesson() throws Exception {
        api.perform(get(BASE + "/state")).andExpect(status().isUnauthorized());
        robot("80").andExpect(status().isUnauthorized());
        both("80", "Robo").andExpect(status().isUnauthorized());
    }
}
