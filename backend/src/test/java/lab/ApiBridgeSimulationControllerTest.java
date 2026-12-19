package lab;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ApiBridgeSimulationControllerTest {
    private final MockMvc api = MockMvcBuilders.standaloneSetup(new ApiBridgeSimulationController()).build();
    private final ObjectMapper json = new ObjectMapper();
    private JsonNode run(int studentId, String failure) throws Exception {
        return json.readTree(api.perform(post("/api/http-bridge/simulations").contentType("application/json")
            .content("{\"studentId\":" + studentId + ",\"failure\":\"" + failure + "\"}"))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }
    @Test void bridgeIsPreparedBeforeMessagesAndSnapshotsDoNotLeakFutureResponse() throws Exception {
        JsonNode result = run(1, "none");
        int lastSegments = 0;
        for (JsonNode step : result.path("steps")) {
            int segments = step.at("/state/bridgeSegments").asInt();
            assertTrue(segments >= lastSegments); lastSegments = segments;
            if (step.path("motion").asText().equals("request")) assertTrue(step.at("/state/bridgeReady").asBoolean());
            if (step.path("id").asInt() < 7) assertTrue(step.at("/state/response").isNull());
            assertFalse(step.at("/caption/basic").asText().isBlank());
            assertFalse(step.at("/history/technical").asText().isBlank());
        }
        assertEquals(8, result.path("steps").size());
        assertEquals(200, result.at("/simulatedResponse/status").asInt());
        assertEquals("CCT-102", result.at("/simulatedResponse/body/sala").asText());
        assertEquals(result, run(1, "none"));
    }
    @Test void didacticErrorsReturnAnExplanationAcrossTheReadyBridge() throws Exception {
        JsonNode absent = run(99, "none"), wrong = run(1, "wrong-route"), unavailable = run(1, "service-unavailable");
        assertEquals(404, absent.at("/simulatedResponse/status").asInt());
        assertEquals("TIMETABLE_NOT_FOUND", absent.at("/simulatedResponse/body/code").asText());
        assertEquals("ROUTE_NOT_FOUND", wrong.at("/simulatedResponse/body/code").asText());
        assertEquals(503, unavailable.at("/simulatedResponse/status").asInt());
        for (JsonNode result : new JsonNode[]{absent, wrong, unavailable}) {
            assertTrue(result.at("/steps/7/state/bridgeReady").asBoolean());
            assertEquals("response", result.at("/steps/6/motion").asText());
            assertFalse(result.at("/simulatedResponse/body/message").asText().isBlank());
        }
    }
    @Test void badConfigurationIsAnActualApiErrorAndCatalogIsAvailable() throws Exception {
        for (String input : new String[]{"{}", "{\"studentId\":0,\"failure\":\"none\"}", "{\"studentId\":1,\"failure\":\"unknown\"}"}) {
            api.perform(post("/api/http-bridge/simulations").contentType("application/json").content(input)).andExpect(status().isBadRequest());
        }
        api.perform(get("/api/http-bridge/scenarios")).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value("api-http-bridge"));
    }
}
