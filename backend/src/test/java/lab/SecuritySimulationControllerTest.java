package lab;

import java.util.Map;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class SecuritySimulationControllerTest {
    private final ObjectMapper json = new ObjectMapper();
    private final MockMvc api = MockMvcBuilders.standaloneSetup(new SecuritySimulationController()).build();
    private JsonNode run(String role, String target, String operation, boolean authorized, String registration, String password) throws Exception {
        String input = json.writeValueAsString(Map.of("role", role, "target", target, "operation", operation,
            "studentAuthorized", authorized, "professorLab", "nara", "registration", registration, "password", password));
        String result = api.perform(post("/api/security/simulations").contentType("application/json").content(input))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertFalse(result.contains("aluno123")); assertFalse(result.contains("prof123"));
        return json.readTree(result);
    }
    private JsonNode student(String target, boolean authorized) throws Exception { return run("student", target, "access", authorized, "A001", "aluno123"); }
    private JsonNode professor(String target, String operation) throws Exception { return run("professor", target, operation, true, "P001", "prof123"); }
    private int simulatedStatus(JsonNode run) { return run.at("/simulatedResponse/status").asInt(); }
    @Test void commonAreasAndSpecificStudentAuthorization() throws Exception {
        assertEquals(200, simulatedStatus(student("classroom", false)));
        assertEquals(200, simulatedStatus(student("general", false)));
        for (String lab : new String[]{"nara", "cyber", "automation"}) {
            JsonNode denied = student(lab, false), allowed = student(lab, true);
            assertEquals(403, simulatedStatus(denied)); assertEquals(200, simulatedStatus(allowed));
            assertEquals("door", denied.path("steps").get(denied.path("steps").size() - 1).at("/state/location").asText());
            assertFalse(denied.path("steps").get(denied.path("steps").size() - 1).at("/state/doorOpen").asBoolean());
            assertEquals("inside", allowed.path("steps").get(allowed.path("steps").size() - 1).at("/state/location").asText());
        }
    }
    @Test void professorOwnershipAndGrantAreCheckedServerSideInTheScenario() throws Exception {
        assertEquals(200, simulatedStatus(professor("classroom", "access")));
        assertEquals(200, simulatedStatus(professor("general", "access")));
        assertEquals(200, simulatedStatus(professor("nara", "access")));
        assertEquals(403, simulatedStatus(professor("cyber", "access")));
        assertEquals(403, simulatedStatus(professor("cyber", "grant")));
        assertEquals(403, simulatedStatus(professor("classroom", "grant")));
        assertEquals(403, simulatedStatus(run("student", "nara", "grant", true, "A001", "aluno123")));
        JsonNode grant = professor("nara", "grant");
        assertEquals(200, simulatedStatus(grant));
        assertEquals("A001", grant.path("steps").get(grant.path("steps").size() - 1).at("/state/grant/studentRegistration").asText());
        assertEquals("nara", grant.path("steps").get(grant.path("steps").size() - 1).at("/state/grant/laboratory").asText());
        assertEquals(403, simulatedStatus(student("nara", false)), "nova execução não herda a autorização emitida");
    }
    @Test void identityIsRequiredBeforeAnyProtectedMovementAndFutureStateDoesNotLeak() throws Exception {
        for (JsonNode result : new JsonNode[]{run("visitor", "general", "access", true, "A001", "aluno123"),
            run("student", "general", "access", true, "A001", "errada"), run("professor", "nara", "grant", true, "errada", "prof123")}) {
            assertEquals(401, simulatedStatus(result));
            for (JsonNode step : result.path("steps")) {
                assertFalse(step.at("/state/turnstileOpen").asBoolean());
                assertNotEquals("inside", step.path("to").asText());
                assertNotEquals("door", step.path("to").asText());
            }
        }
        JsonNode valid = student("general", false);
        assertFalse(valid.at("/steps/0/state/identity/authenticated").asBoolean());
        assertTrue(valid.at("/steps/2/state/identity/authenticated").asBoolean());
        assertTrue(valid.at("/steps/2/state/allowed").isNull());
        for (int i = 0; i < valid.path("steps").size() - 1; i++) assertTrue(valid.path("steps").get(i).at("/state/response").isNull());
        assertEquals(valid, student("general", false));
    }
    @Test void invalidConfigurationAndCatalog() throws Exception {
        api.perform(post("/api/security/simulations").contentType("application/json").content("{}"))
            .andExpect(status().isBadRequest());
        api.perform(get("/api/security/scenarios")).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value("security-cct"));
    }
}
