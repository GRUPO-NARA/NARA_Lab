package lab;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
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

/** As respostas foram copiadas do FastAPI 0.170.7, com o mesmo modelo, as mesmas rotas e os mesmos livros. */
@SpringBootTest
@WithMockUser(roles = "LEARNER")
@AutoConfigureMockMvc
class FastApiBodyControllerTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String THREE = "{\"id\":1,\"titulo\":\"Dom Casmurro\",\"autor\":\"Machado\",\"ano\":1899},{\"id\":2,\"titulo\":\"O Quinze\",\"autor\":\"Rachel\",\"ano\":1930},{\"id\":3,\"titulo\":\"Quincas Borba\",\"autor\":\"Machado\",\"ano\":1891}";
    @Autowired
    MockMvc api;

    private ResultActions send(String path, String content) throws Exception { return api.perform(post("/api/fastapi/" + path + "/simulations").contentType("application/json").content(content)); }
    private ResultActions one(String title) throws Exception { return send("body-send", "{\"title\":\"" + title + "\"}"); }
    private ResultActions two(String title, String problem) throws Exception { return send("body-check", "{\"title\":\"" + title + "\",\"problem\":\"" + problem + "\"}"); }
    private ResultActions all(String title, String problem) throws Exception { return send("body", "{\"title\":\"" + title + "\",\"problem\":\"" + problem + "\"}"); }

    private static JsonNode body(ResultActions result) throws Exception { return JSON.readTree(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray()); }
    private static JsonNode find(JsonNode steps, String id) { for (var s : steps) if (s.path("id").asText().equals(id)) return s; throw new AssertionError(id); }
    private static List<String> texts(JsonNode array) { var list = new ArrayList<String>(); array.forEach(s -> list.add(s.asText())); return list; }
    private static List<String> ids(JsonNode steps) { var list = new ArrayList<String>(); steps.forEach(s -> list.add(s.path("id").asText())); return list; }
    private static JsonNode browser(JsonNode step) { return step.path("state").path("browser"); }
    private static JsonNode request(JsonNode step) { return step.path("state").path("request"); }
    private static String log(JsonNode step) { var lines = texts(step.path("state").path("console").get(0).path("output")); return lines.get(lines.size() - 1); }
    private static String place(JsonNode step, String person) { for (var p : step.path("state").path("people")) if (p.path("person").asText().equals(person)) return p.path("place").asText(); return "ausente"; }
    private static String line(JsonNode step) { return step.path("code").get(step.path("line").asInt() - 1).asText().strip(); }
    private static void continues(JsonNode part, JsonNode steps) { for (int i = 0; i < part.size(); i++) assertEquals(part.get(i), steps.get(i)); }

    @Test
    void openingExplainsTheModelAndTheRouteAndStopsAtTheForm() throws Exception {
        var steps = body(api.perform(get("/api/fastapi/body/state"))).path("opening");
        assertEquals(List.of("body-model", "body-fields", "body-post", "body-param", "body-form"), ids(steps));
        assertEquals("class Livro(BaseModel):", line(steps.get(0)));
        assertEquals("titulo: str", line(steps.get(1)));
        assertEquals("@app.post(\"/livros\", status_code=201)", line(steps.get(2)));
        assertEquals("def cadastrar_livro(livro: Livro):", line(steps.get(3)));
        for (var step : steps) { assertTrue(browser(step).isNull()); assertTrue(step.path("state").path("added").isNull()); }
        assertTrue(steps.get(4).path("state").path("waiting").asBoolean());
    }

    @ParameterizedTest
    @CsvSource({"Vidas Secas,Graciliano,1938", "Capitães da Areia,Jorge,1937", "Iracema,José,1865"})
    void aCompleteFormBecomesTheFourthBook(String title, String author, int year) throws Exception {
        var steps = body(one(title)).path("steps");
        assertEquals("{\"titulo\": \"" + title + "\", \"autor\": \"" + author + "\", \"ano\": " + year + "}", request(find(steps, "body-send")).path("body").asText());
        assertEquals("POST", request(find(steps, "body-send")).path("method").asText());
        assertTrue(find(steps, "body-id").path("state").path("added").isNull(), "O livro só entra no append");
        var append = find(steps, "body-append");
        assertEquals("livros.append(novo)", line(append));
        assertEquals("b4", place(append, "clerk"));
        assertEquals(title, append.path("state").path("added").path("title").asText());
        var answer = find(steps, "body-answer");
        assertEquals("return novo", line(answer));
        assertEquals(201, browser(answer).path("status").asInt());
        assertEquals("Created", browser(answer).path("reason").asText());
        assertEquals("{\"id\":4,\"titulo\":\"" + title + "\",\"autor\":\"" + author + "\",\"ano\":" + year + "}", browser(answer).path("body").asText());
        assertEquals("201 Created", answer.path("state").path("result").asText());
        assertTrue(log(answer).endsWith("\"POST /livros HTTP/1.1\" 201 Created"));
        var last = steps.get(steps.size() - 1);
        assertEquals("wrong-form", last.path("id").asText());
        assertTrue(last.path("state").path("waiting").asBoolean());
    }

    @ParameterizedTest
    @CsvSource(delimiter = ';', value = {
        "sem o ano;{\"titulo\": \"A Hora da Estrela\", \"autor\": \"Clarice\"};{\"detail\":[{\"type\":\"missing\",\"loc\":[\"body\",\"ano\"],\"msg\":\"Field required\",\"input\":{\"titulo\":\"A Hora da Estrela\",\"autor\":\"Clarice\"}}]}",
        "ano mil;{\"titulo\": \"A Hora da Estrela\", \"autor\": \"Clarice\", \"ano\": \"mil\"};{\"detail\":[{\"type\":\"int_parsing\",\"loc\":[\"body\",\"ano\"],\"msg\":\"Input should be a valid integer, unable to parse string as an integer\",\"input\":\"mil\"}]}"})
    void aWrongFormIsAnsweredWith422AndTheShelfDoesNotChange(String problem, String sent, String answered) throws Exception {
        var part = body(one("Iracema")).path("steps");
        var steps = body(two("Iracema", problem)).path("steps");
        continues(part, steps);
        assertEquals(List.of("wrong-send", "wrong-check", "wrong-answer", "wrong-read", "list-form"), ids(steps).subList(part.size(), steps.size()));
        assertEquals(sent, request(find(steps, "wrong-send")).path("body").asText());
        assertEquals("ano: int", line(find(steps, "wrong-check")));
        for (var id : List.of("wrong-check", "wrong-answer")) assertEquals("desk", place(find(steps, id), "clerk"), "A função não chega a ser executada");
        var answer = find(steps, "wrong-answer");
        assertEquals(422, browser(answer).path("status").asInt());
        assertEquals(answered, browser(answer).path("body").asText());
        assertEquals("não entra", answer.path("state").path("result").asText());
        assertEquals("Iracema", answer.path("state").path("added").path("title").asText(), "Continua só o livro da parte 1");
        assertTrue(log(answer).endsWith("\"POST /livros HTTP/1.1\" 422 Unprocessable Entity"));
        assertTrue(steps.get(steps.size() - 1).path("state").path("waiting").asBoolean());
    }

    @Test
    void theListHasFourBooks() throws Exception {
        var part = body(two("Vidas Secas", "ano mil")).path("steps");
        var steps = body(all("Vidas Secas", "ano mil")).path("steps");
        continues(part, steps);
        assertEquals(List.of("list-send", "list-answer", "list-end"), ids(steps).subList(part.size(), steps.size()));
        var answer = find(steps, "list-answer");
        assertEquals("127.0.0.1:8000/livros", browser(answer).path("address").asText());
        assertEquals("[" + THREE + ",{\"id\":4,\"titulo\":\"Vidas Secas\",\"autor\":\"Graciliano\",\"ano\":1938}]", browser(answer).path("body").asText());
        assertEquals("4 livros", answer.path("state").path("result").asText());
        assertEquals("GET", request(answer).path("method").asText());
        assertTrue(find(steps, "list-end").path("caption").asText().contains("aula 4"));
    }

    @Test
    void mistakesShowTheRealAnswers() throws Exception {
        var state = body(api.perform(get("/api/fastapi/body/state")));
        var verb = state.path("verb");
        assertEquals("@app.get(\"/livros\", status_code=201)", line(verb.get(0)));
        assertEquals(405, browser(verb.get(1)).path("status").asInt());
        assertEquals("{\"detail\":\"Method Not Allowed\"}", browser(verb.get(1)).path("body").asText());
        var loose = state.path("loose");
        assertEquals("def cadastrar_livro(titulo: str, autor: str, ano: int):", line(loose.get(0)));
        assertEquals("{\"detail\":[" + String.join(",", List.of("titulo", "autor", "ano").stream().map(name -> "{\"type\":\"missing\",\"loc\":[\"query\",\"" + name + "\"],\"msg\":\"Field required\",\"input\":null}").toList()) + "]}", browser(loose.get(1)).path("body").asText());
        var comma = state.path("comma");
        assertEquals("{\"titulo\": \"Vidas Secas\", \"autor\": \"Graciliano\", \"ano\": 1938,}", request(comma.get(1)).path("body").asText());
        assertEquals("{\"detail\":[{\"type\":\"json_invalid\",\"loc\":[\"body\",61],\"msg\":\"JSON decode error\",\"input\":{},\"ctx\":{\"error\":\"Expecting property name enclosed in double quotes\"}}]}", browser(comma.get(1)).path("body").asText());
        for (var example : List.of(loose, comma)) assertEquals(422, browser(example.get(1)).path("status").asInt());
        for (var example : List.of(verb, loose, comma)) {
            assertTrue(example.get(1).path("state").path("added").isNull());
            assertEquals(201, browser(example.get(2)).path("status").asInt());
            assertEquals("Vidas Secas", example.get(2).path("state").path("added").path("title").asText());
        }
    }

    @Test
    void valuesOutsideTheListsAreRejected() throws Exception {
        one("Outro livro").andExpect(status().isBadRequest());
        two("Iracema", "outro").andExpect(status().isBadRequest());
        two("iracema", "ano mil").andExpect(status().isBadRequest());
        all("Iracema", "").andExpect(status().isBadRequest());
        for (var path : List.of("body-send", "body-check", "body")) send(path, "{}").andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void requiresLogin() throws Exception {
        api.perform(get("/api/fastapi/body/state")).andExpect(status().isUnauthorized());
        one("Iracema").andExpect(status().isUnauthorized());
        two("Iracema", "ano mil").andExpect(status().isUnauthorized());
        all("Iracema", "ano mil").andExpect(status().isUnauthorized());
    }
}
