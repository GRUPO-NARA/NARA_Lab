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
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** As respostas foram copiadas do FastAPI 0.170.7, com as mesmas rotas e os mesmos três livros. */
@SpringBootTest
@WithMockUser(roles = "LEARNER")
@AutoConfigureMockMvc
class FastApiParamsControllerTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String DOM = "{\"id\":1,\"titulo\":\"Dom Casmurro\",\"autor\":\"Machado\"}", QUINZE = "{\"id\":2,\"titulo\":\"O Quinze\",\"autor\":\"Rachel\"}", QUINCAS = "{\"id\":3,\"titulo\":\"Quincas Borba\",\"autor\":\"Machado\"}";
    @Autowired
    MockMvc api;

    private ResultActions send(String path, String content) throws Exception { return api.perform(post("/api/fastapi/" + path + "/simulations").contentType("application/json").content(content)); }
    private ResultActions one(int book) throws Exception { return send("params-path", "{\"book\":" + book + "}"); }
    private ResultActions two(int book, String author) throws Exception { return send("params-query", "{\"book\":" + book + ",\"author\":\"" + author + "\"}"); }
    private ResultActions all(int book, String author, String number) throws Exception { return send("params", "{\"book\":" + book + ",\"author\":\"" + author + "\",\"number\":\"" + number + "\"}"); }

    private static JsonNode body(ResultActions result) throws Exception { return JSON.readTree(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray()); }
    private static JsonNode find(JsonNode steps, String id) { for (var s : steps) if (s.path("id").asText().equals(id)) return s; throw new AssertionError(id); }
    private static List<String> texts(JsonNode array) { var list = new ArrayList<String>(); array.forEach(s -> list.add(s.asText())); return list; }
    private static List<String> ids(JsonNode steps) { var list = new ArrayList<String>(); steps.forEach(s -> list.add(s.path("id").asText())); return list; }
    private static JsonNode browser(JsonNode step) { return step.path("state").path("browser"); }
    private static String log(JsonNode step) { var lines = texts(step.path("state").path("console").get(0).path("output")); return lines.get(lines.size() - 1); }
    private static String place(JsonNode step, String person) { for (var p : step.path("state").path("people")) if (p.path("person").asText().equals(person)) return p.path("place").asText(); return "ausente"; }
    private static String line(JsonNode step) { return step.path("code").get(step.path("line").asInt() - 1).asText().strip(); }
    private static void continues(JsonNode part, JsonNode steps) { for (int i = 0; i < part.size(); i++) assertEquals(part.get(i), steps.get(i)); }

    @Test
    void openingExplainsTheRouteAndStopsAtTheNumber() throws Exception {
        var steps = body(api.perform(get("/api/fastapi/params/state"))).path("opening");
        assertEquals(List.of("param-list", "param-path", "param-type", "param-book"), ids(steps));
        assertEquals(List.of("livros = [", "    {\"id\": 1, \"titulo\": \"Dom Casmurro\", \"autor\": \"Machado\"},", "    {\"id\": 2, \"titulo\": \"O Quinze\", \"autor\": \"Rachel\"},",
            "    {\"id\": 3, \"titulo\": \"Quincas Borba\", \"autor\": \"Machado\"},", "]"), texts(steps.get(0).path("code")));
        assertEquals(List.of("# a lista livros continua aqui em cima", "@app.get(\"/livros/{livro_id}\")", "def buscar_livro(livro_id: int):",
            "    for livro in livros:", "        if livro[\"id\"] == livro_id:", "            return livro"), texts(steps.get(1).path("code")), "Sem a lista, o navegador cabe na tela junto com o código");
        assertEquals("@app.get(\"/livros/{livro_id}\")", line(steps.get(1)));
        assertEquals("def buscar_livro(livro_id: int):", line(steps.get(2)));
        for (var step : steps) assertTrue(browser(step).isNull());
        assertTrue(steps.get(3).path("state").path("waiting").asBoolean());
    }

    @ParameterizedTest
    @CsvSource({"1,Dom Casmurro", "2,O Quinze", "3,Quincas Borba"})
    void theClerkChecksTheNumbersInOrderAndStopsAtTheBook(int book, String title) throws Exception {
        var steps = body(one(book)).path("steps");
        var checks = new ArrayList<JsonNode>();
        steps.forEach(s -> { if (s.path("id").asText().startsWith("param-check")) checks.add(s); });
        assertEquals(book, checks.size());
        for (int k = 0; k < book; k++) {
            assertEquals("b" + (k + 1), place(checks.get(k), "clerk"));
            assertEquals(k + 1, checks.get(k).path("state").path("looking").asInt());
            assertEquals("if livro[\"id\"] == livro_id:", line(checks.get(k)));
            assertEquals(k + 1 + " == " + book, checks.get(k).path("state").path("display").get(0).asText());
            assertEquals(k + 1 == book ? "True" : "False", checks.get(k).path("state").path("display").get(1).asText());
        }
        assertEquals("desk", place(find(steps, "param-convert"), "clerk"));
        var answer = find(steps, "param-answer");
        assertEquals("127.0.0.1:8000/livros/" + book, browser(answer).path("address").asText());
        assertEquals(200, browser(answer).path("status").asInt());
        assertEquals(List.of(DOM, QUINZE, QUINCAS).get(book - 1), browser(answer).path("body").asText());
        assertEquals(title, answer.path("state").path("result").asText());
        assertTrue(log(answer).endsWith("\"GET /livros/" + book + " HTTP/1.1\" 200 OK"));
        var last = steps.get(steps.size() - 1);
        assertEquals("filter-author", last.path("id").asText());
        assertTrue(last.path("state").path("waiting").asBoolean());
        assertEquals("def listar_livros(autor: str = \"\"):", line(find(steps, "filter-route")));
    }

    @ParameterizedTest
    @CsvSource({"Machado,2 livros,2", "Rachel,1 livro,1", "Clarice,nenhum livro,0"})
    void theFilterKeepsOnlyTheAuthor(String author, String result, int found) throws Exception {
        var part = body(one(2)).path("steps");
        var steps = body(two(2, author)).path("steps");
        continues(part, steps);
        assertEquals(List.of("filter-ask", "filter-scan", "filter-run", "filter-answer", "type-again", "type-bad"), ids(steps).subList(part.size(), steps.size()));
        var answer = find(steps, "filter-answer");
        assertEquals("127.0.0.1:8000/livros?autor=" + author, browser(answer).path("address").asText());
        assertEquals(200, browser(answer).path("status").asInt(), "Lista vazia também é sucesso");
        assertEquals(author.equals("Machado") ? "[" + DOM + "," + QUINCAS + "]" : author.equals("Rachel") ? "[" + QUINZE + "]" : "[]", browser(answer).path("body").asText());
        assertEquals(result, answer.path("state").path("result").asText());
        assertEquals(found, find(steps, "filter-run").path("state").path("found").size());
        assertTrue(steps.get(steps.size() - 1).path("state").path("waiting").asBoolean());
    }

    @ParameterizedTest
    @ValueSource(strings = {"dois", "2.5"})
    void aTextInPlaceOfTheNumberIsAnsweredWith422BeforeTheFunction(String number) throws Exception {
        var part = body(two(3, "Rachel")).path("steps");
        var steps = body(all(3, "Rachel", number)).path("steps");
        continues(part, steps);
        assertEquals(List.of("type-ask", "type-check", "type-answer", "type-read"), ids(steps).subList(part.size(), steps.size()));
        for (var id : List.of("type-check", "type-answer")) assertEquals("desk", place(find(steps, id), "clerk"), "A função não chega a ser executada");
        var answer = find(steps, "type-answer");
        assertEquals(422, browser(answer).path("status").asInt());
        assertEquals("Unprocessable Entity", browser(answer).path("reason").asText());
        assertEquals("{\"detail\":[{\"type\":\"int_parsing\",\"loc\":[\"path\",\"livro_id\"],\"msg\":\"Input should be a valid integer, unable to parse string as an integer\",\"input\":\"" + number + "\"}]}", browser(answer).path("body").asText());
        assertEquals("erro 422", answer.path("state").path("result").asText());
        assertTrue(log(answer).endsWith("\"GET /livros/" + number + " HTTP/1.1\" 422 Unprocessable Entity"));
    }

    @Test
    void mistakesShowTheRealAnswers() throws Exception {
        var state = body(api.perform(get("/api/fastapi/params/state")));
        var names = state.path("names");
        assertTrue(texts(names.get(1).path("code")).contains("def buscar_livro(id: int):"));
        assertEquals("{\"detail\":[{\"type\":\"missing\",\"loc\":[\"query\",\"id\"],\"msg\":\"Field required\",\"input\":null}]}", browser(names.get(1)).path("body").asText());
        var order = state.path("order");
        assertEquals("127.0.0.1:8000/livros/novos", browser(order.get(1)).path("address").asText());
        assertTrue(browser(order.get(1)).path("body").asText().contains("\"input\":\"novos\""));
        var fixed = texts(order.get(2).path("code"));
        assertTrue(fixed.indexOf("@app.get(\"/livros/novos\")") < fixed.indexOf("@app.get(\"/livros/{livro_id}\")"));
        for (var example : List.of(names, order)) {
            assertEquals(422, browser(example.get(1)).path("status").asInt());
            assertEquals(200, browser(example.get(2)).path("status").asInt());
        }
        var ghost = state.path("ghost");
        assertEquals("null", browser(ghost.get(1)).path("body").asText());
        assertEquals(200, browser(ghost.get(1)).path("status").asInt(), "A API responde sucesso mesmo sem achar o livro");
        assertTrue(ghost.get(2).path("caption").asText().contains("aula 4"));
    }

    @Test
    void valuesOutsideTheListsAreRejected() throws Exception {
        for (int book : new int[]{0, 4, -1}) one(book).andExpect(status().isBadRequest());
        two(2, "machado").andExpect(status().isBadRequest());
        two(9, "Machado").andExpect(status().isBadRequest());
        all(2, "Machado", "2").andExpect(status().isBadRequest());
        all(2, "Jorge", "dois").andExpect(status().isBadRequest());
        for (var path : List.of("params-path", "params-query", "params")) send(path, "{}").andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void requiresLogin() throws Exception {
        api.perform(get("/api/fastapi/params/state")).andExpect(status().isUnauthorized());
        one(2).andExpect(status().isUnauthorized());
        two(2, "Machado").andExpect(status().isUnauthorized());
        all(2, "Machado", "dois").andExpect(status().isUnauthorized());
    }
}
