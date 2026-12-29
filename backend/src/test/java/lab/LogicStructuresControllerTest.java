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
class LogicStructuresControllerTest {
    private static final String BASE = "/api/logic/structures";
    @Autowired
    MockMvc api;

    private ResultActions list(String position) throws Exception {
        return api.perform(post("/api/logic/structures-list/simulations").contentType("application/json").content("{\"position\":\"" + position + "\"}"));
    }

    private ResultActions both(String position, String order, String quantity) throws Exception {
        return api.perform(post(BASE + "/simulations").contentType("application/json")
            .content("{\"position\":\"" + position + "\",\"order\":\"" + order + "\",\"quantity\":\"" + quantity + "\"}"));
    }

    @Test
    void openingAppendsTheFourthPieceAndWaitsForThePosition() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.opening[*].line").value(contains(1, 2, 3)))
            .andExpect(jsonPath("$.opening[0].state.shelf[*].name").value(contains("cabo", "sensor", "placa")))
            .andExpect(jsonPath("$.opening[1].state.shelf[*].name").value(contains("cabo", "sensor", "placa", "motor")))
            .andExpect(jsonPath("$.opening[2].code[2]").value("print(pecas[____])"))
            .andExpect(jsonPath("$.opening[2].state.waiting").value(true));
    }

    @ParameterizedTest
    @CsvSource({"0,cabo", "1,sensor", "2,placa", "3,motor"})
    void thePositionStartsAtZeroAndReadingKeepsTheList(String position, String piece) throws Exception {
        list(position)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps", hasSize(12)))
            .andExpect(jsonPath("$.steps[3].state.output").value(contains(piece)))
            .andExpect(jsonPath("$.steps[3].state.shelf", hasSize(4)))
            .andExpect(jsonPath("$.steps[3].state.people[0].place").value("s" + position))
            .andExpect(jsonPath("$.steps[9].state.output").value(contains(piece, "Total: 4", "- cabo", "- sensor", "- placa", "- motor")))
            .andExpect(jsonPath("$.steps[11].state.part").value(2))
            .andExpect(jsonPath("$.steps[11].state.output", hasSize(0)))
            .andExpect(jsonPath("$.steps[11].state.waiting").value(true));
    }

    @ParameterizedTest
    @CsvSource({"cabo,2,3", "cabo,5,0", "sensor,1,1"})
    void enoughStockIsDeliveredAndTheAmountDrops(String order, String quantity, String left) throws Exception {
        both("1", order, quantity)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.steps[*].line").value(contains(1, 2, 3, 3, 4, 5, 6, 6, 6, 6, 1, 2, 2, 3, 4, 6, 7, 8)))
            .andExpect(jsonPath("$.steps[17].state.output").value(contains("Entregue. Restam: " + left)))
            .andExpect(jsonPath("$.steps[17].state.shelf[?(@.name == '" + order + "')].count").value(contains(Integer.parseInt(left))))
            .andExpect(jsonPath("$.steps[17].state.people[1].carry").value(order))
            .andExpect(jsonPath("$.steps[17].state.skipped").value(contains(5, 9, 10)));
    }

    @Test
    void lowStockAndUnknownPieceTakeTheOtherPaths() throws Exception {
        both("1", "sensor", "4")
            .andExpect(jsonPath("$.steps[*].line", hasSize(17)))
            .andExpect(jsonPath("$.steps[16].line").value(10))
            .andExpect(jsonPath("$.steps[16].state.output").value(contains("Só temos: 2")))
            .andExpect(jsonPath("$.steps[16].state.people[1].carry").value(nullValue()));
        // O motor entrou na lista da parte 1, mas o dicionário é outro programa.
        both("1", "motor", "1")
            .andExpect(jsonPath("$.steps[*].line", hasSize(16)))
            .andExpect(jsonPath("$.steps[14].state.display").value(contains("motor not in?", "True")))
            .andExpect(jsonPath("$.steps[15].state.output").value(contains("Peça não cadastrada")))
            .andExpect(jsonPath("$.steps[15].state.skipped").value(contains(6, 7, 8, 9, 10)));
    }

    @Test
    void theFullRunStartsWithTheSameStepsOfTheFirstPart() throws Exception {
        var mapper = new com.fasterxml.jackson.databind.ObjectMapper();
        var first = mapper.readTree(list("2").andReturn().getResponse().getContentAsByteArray()).path("steps");
        var full = mapper.readTree(both("2", "cabo", "1").andReturn().getResponse().getContentAsByteArray()).path("steps");
        for (int i = 0; i < first.size(); i++) org.junit.jupiter.api.Assertions.assertEquals(first.get(i), full.get(i));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "4", "-1", "um", "1.5", "01"})
    void onlyExistingPositionsAreAccepted(String position) throws Exception {
        list(position).andExpect(status().isBadRequest());
        both(position, "cabo", "1").andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @CsvSource({"parafuso,1", "'',1", "cabo,0", "cabo,10", "cabo,''", "cabo,dois", "cabo,02"})
    void onlyPiecesAndAmountsOfTheCounterAreAccepted(String order, String quantity) throws Exception {
        both("1", order, quantity).andExpect(status().isBadRequest());
    }

    @Test
    void mistakesShowTheRealMessagesAndTheFix() throws Exception {
        api.perform(get(BASE + "/state"))
            .andExpect(jsonPath("$.position[1].state.error").value("IndexError: list index out of range"))
            .andExpect(jsonPath("$.position[2].state.output").value(contains("motor")))
            .andExpect(jsonPath("$.key[1].state.error").value("KeyError: 'motor'"))
            .andExpect(jsonPath("$.key[2].state.output").value(contains("Não temos motor")))
            // A tupla pode ser lida; só a mudança dá erro. Com lista, a mesma linha funciona.
            .andExpect(jsonPath("$.tuple[1].state.output").value(contains("Largura: 30")))
            .andExpect(jsonPath("$.tuple[1].state.error").value(nullValue()))
            .andExpect(jsonPath("$.tuple[2].state.error").value("TypeError: 'tuple' object does not support item assignment"))
            .andExpect(jsonPath("$.tuple[2].state.locked").value(true))
            .andExpect(jsonPath("$.tuple[3].code[0]").value("medidas = [30, 20]"))
            .andExpect(jsonPath("$.tuple[3].state.output").value(contains("Largura: 30", "Nova largura: 40")));
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotUseTheLesson() throws Exception {
        api.perform(get(BASE + "/state")).andExpect(status().isUnauthorized());
        list("1").andExpect(status().isUnauthorized());
        both("1", "cabo", "1").andExpect(status().isUnauthorized());
    }
}
