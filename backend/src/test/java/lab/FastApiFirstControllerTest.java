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

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** As respostas e as linhas do servidor foram copiadas do FastAPI 0.170.7, com este mesmo main.py. */
@SpringBootTest
@WithMockUser(roles = "LEARNER")
@AutoConfigureMockMvc
class FastApiFirstControllerTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String BOOKS = "[\"Dom Casmurro\",\"O Quinze\",\"Vidas Secas\"]";
    @Autowired
    MockMvc api;

    private ResultActions send(String path, String route, String address) throws Exception {
        var body = new HashMap<String, String>();
        body.put("route", route);
        if (address != null) body.put("address", address);
        return api.perform(post("/api/fastapi/" + path + "/simulations").contentType("application/json").content(JSON.writeValueAsString(body)));
    }
    private ResultActions first(String route) throws Exception { return send("first-route", route, null); }
    private ResultActions both(String route, String address) throws Exception { return send("first", route, address); }

    private static JsonNode body(ResultActions result) throws Exception { return JSON.readTree(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray()); }
    private static JsonNode find(JsonNode steps, String id) { for (var s : steps) if (s.path("id").asText().equals(id)) return s; throw new AssertionError(id); }
    private static List<String> ids(JsonNode steps) { var list = new ArrayList<String>(); steps.forEach(s -> list.add(s.path("id").asText())); return list; }
    private static List<String> texts(JsonNode array) { var list = new ArrayList<String>(); array.forEach(s -> list.add(s.asText())); return list; }
    private static JsonNode browser(JsonNode step) { return step.path("state").path("browser"); }
    private static String log(JsonNode step) { var lines = texts(step.path("state").path("console").get(0).path("output")); return lines.get(lines.size() - 1); }
    private static String place(JsonNode step, String person) { for (var p : step.path("state").path("people")) if (p.path("person").asText().equals(person)) return p.path("place").asText(); return "ausente"; }

    @Test
    void openingStopsAtTheRouteWithTheServerOff() throws Exception {
        var steps = body(api.perform(get("/api/fastapi/first/state"))).path("opening");
        assertEquals(List.of("api-import", "api-app", "api-function", "api-blank"), ids(steps));
        assertEquals(List.of("from fastapi import FastAPI", "", "app = FastAPI()", "", "@app.get(\"____\")", "def listar_livros():",
            "    return [\"Dom Casmurro\", \"O Quinze\", \"Vidas Secas\"]"), texts(steps.get(0).path("code")));
        for (var step : steps) {
            assertFalse(step.path("state").path("open").asBoolean());
            assertEquals("ausente", place(step, "clerk"), "Sem servidor ligado, não há atendente");
            assertTrue(step.path("state").path("browser").isNull());
        }
        assertEquals(5, steps.get(3).path("line").asInt());
        assertTrue(steps.get(3).path("state").path("waiting").asBoolean());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/livros", "/acervo", "/livros-2026"})
    void theChosenRouteAnswersWithTheBooks(String route) throws Exception {
        var steps = body(first(route)).path("steps");
        assertEquals(List.of("api-import", "api-app", "api-function", "api-blank", "api-server", "api-ask", "api-find", "api-run", "api-answer", "api-again", "api-other"), ids(steps));
        assertEquals("@app.get(\"" + route + "\")", find(steps, "api-server").path("code").get(4).asText());
        var server = find(steps, "api-server").path("state");
        assertEquals("fastapi dev", server.path("console").get(0).path("command").asText());
        assertTrue(texts(server.path("console").get(0).path("output")).contains(" 🌐 Server started at http://127.0.0.1:8000"));
        assertTrue(server.path("open").asBoolean());
        assertEquals("counter", place(find(steps, "api-ask"), "visitor"));
        assertEquals(5, find(steps, "api-find").path("line").asInt());
        assertEquals("shelf", place(find(steps, "api-run"), "clerk"));
        assertEquals(7, find(steps, "api-run").path("line").asInt());
        var answer = find(steps, "api-answer");
        assertEquals("127.0.0.1:8000" + route, browser(answer).path("address").asText());
        assertEquals(200, browser(answer).path("status").asInt());
        assertEquals(BOOKS, browser(answer).path("body").asText());
        assertEquals("a lista de livros", answer.path("state").path("result").asText());
        assertEquals("INFO:     127.0.0.1:46056 - \"GET " + route + " HTTP/1.1\" 200 OK", log(answer));
        assertTrue(find(steps, "api-find").path("state").path("browser").path("status").isNull(), "Ainda sem resposta");
        assertTrue(steps.get(10).path("state").path("waiting").asBoolean());
    }

    @ParameterizedTest
    @CsvSource({"/livros,/autores", "/acervo,/revistas", "/livros,/filmes"})
    void anUnknownAddressIsAnsweredWith404(String route, String address) throws Exception {
        var part = body(first(route)).path("steps");
        var steps = body(both(route, address)).path("steps");
        for (int i = 0; i < part.size(); i++) assertEquals(part.get(i), steps.get(i));
        assertEquals(List.of("missing-ask", "missing-search", "missing-answer", "missing-docs"), ids(steps).subList(part.size(), steps.size()));
        assertEquals("desk", place(find(steps, "missing-search"), "clerk"), "Sem rota, nenhuma função busca livros");
        var answer = find(steps, "missing-answer");
        assertEquals(404, browser(answer).path("status").asInt());
        assertEquals("Not Found", browser(answer).path("reason").asText());
        assertEquals("{\"detail\":\"Not Found\"}", browser(answer).path("body").asText());
        assertEquals("erro 404", answer.path("state").path("result").asText());
        assertTrue(log(answer).endsWith("\"GET " + address + " HTTP/1.1\" 404 Not Found"));
        assertTrue(answer.path("state").path("open").asBoolean(), "O 404 não desliga o servidor");
        var docs = steps.get(steps.size() - 1);
        assertEquals("127.0.0.1:8000/docs", browser(docs).path("address").asText());
        assertEquals("GET " + route + " Listar Livros", browser(docs).path("body").asText());
    }

    @Test
    void mistakesShowTheRealAnswersAndEndFixed() throws Exception {
        var state = body(api.perform(get("/api/fastapi/first/state")));
        var undecorated = state.path("undecorated");
        assertEquals(List.of("undecorated-start", "undecorated-error", "undecorated-fixed"), ids(undecorated));
        assertFalse(texts(undecorated.get(1).path("code")).toString().contains("@app.get"));
        assertEquals(404, browser(undecorated.get(1)).path("status").asInt());
        var typo = state.path("typo");
        assertEquals("127.0.0.1:8000/livro", browser(typo.get(1)).path("address").asText());
        assertEquals(404, browser(typo.get(1)).path("status").asInt());
        var offline = state.path("offline");
        assertEquals("ERR_CONNECTION_REFUSED", browser(offline.get(1)).path("body").asText());
        assertTrue(browser(offline.get(1)).path("status").isNull(), "Sem servidor não existe código HTTP");
        assertFalse(offline.get(1).path("state").path("open").asBoolean());
        for (var example : List.of(undecorated, typo, offline)) {
            assertEquals(200, browser(example.get(2)).path("status").asInt());
            assertEquals(BOOKS, browser(example.get(2)).path("body").asText());
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "livros", "/", "/li", "/Livros", "/livros/", "/meus livros", "/livros\")", "/docs", "/redoc", "/autores", "/abcdefghijklmnopqrstu"})
    void routesOutsideTheRulesAreRejected(String route) throws Exception {
        first(route).andExpect(status().isBadRequest());
        both(route, "/filmes").andExpect(status().isBadRequest());
    }

    @Test
    void missingValuesAndOtherAddressesAreRejected() throws Exception {
        for (var path : List.of("first-route", "first")) api.perform(post("/api/fastapi/" + path + "/simulations").contentType("application/json").content("{}")).andExpect(status().isBadRequest());
        both("/livros", null).andExpect(status().isBadRequest());
        both("/livros", "/livros").andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void requiresLogin() throws Exception {
        api.perform(get("/api/fastapi/first/state")).andExpect(status().isUnauthorized());
        first("/livros").andExpect(status().isUnauthorized());
        both("/livros", "/filmes").andExpect(status().isUnauthorized());
    }
}
