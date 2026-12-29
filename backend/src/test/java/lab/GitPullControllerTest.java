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
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** As saídas esperadas foram copiadas do Git 2.43, em inglês, com os mesmos passos; os códigos dos commits são fictícios e a página do GitHub é uma simulação. */
@SpringBootTest
@WithMockUser(roles = "LEARNER")
@AutoConfigureMockMvc
class GitPullControllerTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    @Autowired
    MockMvc api;

    private ResultActions open(String description) throws Exception {
        return api.perform(post("/api/git/pull-open/simulations").contentType("application/json").content(JSON.writeValueAsString(Map.of("description", description))));
    }

    private ResultActions full(String description, String fix) throws Exception {
        return api.perform(post("/api/git/pull/simulations").contentType("application/json").content(JSON.writeValueAsString(Map.of("description", description, "fix", fix))));
    }

    private JsonNode preview() throws Exception { return body(api.perform(get("/api/git/pull/state"))); }
    private JsonNode steps(String description, String fix) throws Exception { return body(full(description, fix)).path("steps"); }
    private static JsonNode body(ResultActions result) throws Exception { return JSON.readTree(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray()); }
    private static JsonNode find(JsonNode steps, String id) { for (var s : steps) if (s.path("id").asText().equals(id)) return s.path("state"); throw new AssertionError(id); }
    private static List<String> texts(JsonNode list, String field) { var all = new ArrayList<String>(); list.forEach(s -> all.add(field == null ? s.asText() : s.path(field).asText())); return all; }
    private static JsonNode end(JsonNode list) { return list.get(list.size() - 1); }
    private static List<String> commands(JsonNode state) { return texts(state.path("console"), "command"); }
    private static String output(JsonNode state) { return String.join("\n", texts(end(state.path("console")).path("output"), null)); }
    private static String result(JsonNode state) { return state.path("result").asText(null); }
    private static String stage(JsonNode state) { return state.path("pull").path("status").asText(null); }
    private static List<String> added(JsonNode state) { var all = new ArrayList<String>(); for (var line : state.path("pull").path("diff")) if (line.path("kind").asText().equals("add")) all.add(line.path("text").asText()); return all; }

    @Test
    void theOpeningGoesFromTheIssueToThePushedBranch() throws Exception {
        var opening = preview().path("opening");
        assertEquals(List.of("pr-start", "pr-branch", "pr-commit", "pr-push", "pr-describe"), texts(opening, "id"));
        var start = opening.get(0).path("state");
        assertEquals(1, start.path("issue").path("number").asInt());
        assertTrue(start.path("issue").path("open").asBoolean());
        assertTrue(start.path("pull").isNull());
        assertEquals("open", start.path("column").asText());
        assertEquals("[tentativas 5be27f0] Conta as tentativas\n 1 file changed, 3 insertions(+)", output(find(opening, "pr-commit")));
        assertTrue(output(find(opening, "pr-push")).endsWith("To https://github.com/seu-usuario/jogo.git\n * [new branch]      tentativas -> tentativas\nbranch 'tentativas' set up to track 'origin/tentativas'."));
        assertTrue(end(opening).path("state").path("waiting").asBoolean());
        assertTrue(find(opening, "pr-push").path("pull").isNull(), "O git push não abre o pull request sozinho");
    }

    @ParameterizedTest
    @CsvSource({"closes,Closes #1", "mentions,Ajuda na tarefa #1", "none,Atualiza o jogo"})
    void theDescriptionGoesToThePageAndTheReviewAsksForChanges(String description, String text) throws Exception {
        var steps = body(open(description)).path("steps");
        assertEquals(List.of("pr-start", "pr-branch", "pr-commit", "pr-push", "pr-describe", "pr-open", "pr-review", "pr-changes", "pr-choose"), texts(steps, "id"));
        var page = find(steps, "pr-open").path("pull");
        assertEquals(2, page.path("number").asInt(), "Issues e pull requests dividem a mesma numeração");
        assertEquals(text, page.path("description").asText());
        assertEquals(List.of("tentativas = 1", "    tentativas = tentativas + 1", "print(\"Tentativas:\", tentativas)"), added(find(steps, "pr-open")));
        assertEquals("open", stage(find(steps, "pr-open")));
        assertEquals("review", find(steps, "pr-open").path("column").asText());
        assertEquals("FRIEND", find(steps, "pr-review").path("owner").asText());
        assertEquals("De 1 a 10: 7\nAcertou!\nTentativas: 2", output(find(steps, "pr-review")), "Começar em 1 mostra uma tentativa a mais");
        assertEquals("changes", stage(find(steps, "pr-changes")));
        assertTrue(end(steps).path("state").path("waiting").asBoolean());
        assertEquals(1, end(steps).path("state").path("part").asInt() - 1);
    }

    @Test
    void pushingToTheSameBranchUpdatesTheOpenPullRequest() throws Exception {
        var steps = steps("closes", "same");
        var fix = find(steps, "pr-fix");
        assertEquals("sim", result(fix));
        assertEquals(2, fix.path("pull").path("number").asInt());
        assertEquals(List.of("5be27f0", "e03c8d1"), texts(fix.path("pull").path("commits"), "id"));
        assertTrue(added(fix).contains("tentativas = 0"));
        assertFalse(added(fix).contains("tentativas = 1"));
        assertEquals("To https://github.com/seu-usuario/jogo.git\n   5be27f0..e03c8d1  tentativas -> tentativas", output(fix));
        assertFalse(texts(steps, "id").contains("pr-return"));
        assertEquals("approved", stage(find(steps, "pr-approve")));
        assertEquals("approved", find(steps, "pr-approve").path("column").asText());
    }

    @Test
    void anotherPullRequestLeavesTheReviewBehindAndTheLessonComesBack() throws Exception {
        var steps = steps("closes", "new");
        var fix = find(steps, "pr-fix");
        assertEquals("não", result(fix));
        assertEquals(3, fix.path("pull").path("number").asInt());
        assertTrue(fix.path("pull").path("talk").size() < find(steps, "pr-changes").path("pull").path("talk").size(), "A conversa não vai junto");
        assertTrue(fix.path("notice").asText().contains("#2"));
        var back = find(steps, "pr-return");
        assertEquals(List.of("git switch tentativas", "git merge tentativas-2", "git push"), commands(back));
        assertEquals(2, back.path("pull").path("number").asInt());
        assertTrue(added(back).contains("tentativas = 0"));
        assertTrue(output(find(steps, "pr-end")).contains("origin/tentativas-2"));
    }

    @ParameterizedTest
    @CsvSource({"closes,sim", "mentions,não", "none,não"})
    void onlyAKeywordClosesTheIssueOnMerge(String description, String closed) throws Exception {
        for (String fix : List.of("same", "new")) {
            var steps = steps(description, fix);
            var merge = find(steps, "pr-merge");
            assertEquals(closed, result(merge));
            assertEquals(closed.equals("não"), merge.path("issue").path("open").asBoolean());
            assertEquals("merged", stage(merge));
            assertEquals("merged", merge.path("column").asText());
            assertEquals(List.of("jogo", "contador"), texts(merge.path("main"), null));
            assertEquals(closed.equals("não"), texts(steps, "id").contains("pr-close"));
            assertFalse(end(steps).path("state").path("issue").path("open").asBoolean(), "No fim, a tarefa está fechada");
        }
    }

    @Test
    void theLocalMainOnlyMovesWithGitPull() throws Exception {
        var steps = steps("closes", "same");
        assertEquals("tentativas", find(steps, "pr-merge").path("branch").asText());
        assertEquals(List.of("git switch main", "git pull"), commands(find(steps, "pr-pull")));
        assertEquals("From https://github.com/seu-usuario/jogo\n   a91d3c5..7ac419e  main       -> origin/main\nUpdating a91d3c5..7ac419e\nFast-forward\n jogo.py | 3 +++\n 1 file changed, 3 insertions(+)", output(find(steps, "pr-pull")));
        var last = end(steps).path("state");
        assertEquals("Deleted branch tentativas (was e03c8d1).", last.path("console").get(0).path("output").get(0).asText());
        assertEquals("From https://github.com/seu-usuario/jogo\n - [deleted]         (none)     -> origin/tentativas", output(last));
    }

    @Test
    void theAssessedRunRepeatsWhatWasSeen() throws Exception {
        for (String description : List.of("closes", "mentions", "none")) {
            var seen = body(open(description)).path("steps");
            var opening = preview().path("opening");
            for (int i = 0; i < opening.size(); i++) assertEquals(opening.get(i), seen.get(i));
            for (String fix : List.of("same", "new")) {
                var all = steps(description, fix);
                for (int i = 0; i < seen.size(); i++) assertEquals(seen.get(i), all.get(i));
                assertFalse(end(all).path("state").path("waiting").asBoolean());
                assertEquals(texts(all, "id").size(), texts(all, "id").stream().distinct().count());
            }
        }
    }

    @Test
    void theErrorsShowTheProblemAndTheWayOut() throws Exception {
        var preview = preview();
        var direct = preview.path("direct");
        assertEquals("error: src refspec tentativas does not match any\nerror: failed to push some refs to 'https://github.com/seu-usuario/jogo.git'", output(find(direct, "direct-error")));
        assertTrue(commands(find(direct, "direct-fixed")).containsAll(List.of("git switch -c tentativas", "git branch -f main origin/main")));
        var blocked = preview.path("blocked");
        assertEquals("conflict", stage(find(blocked, "blocked-start")));
        assertTrue(output(find(blocked, "blocked-error")).contains("CONFLICT (content): Merge conflict in jogo.py"));
        assertEquals("open", stage(find(blocked, "blocked-fixed")));
        assertEquals("[tentativas 91fe5a2] Merge remote-tracking branch 'origin/main' into tentativas", find(blocked, "blocked-fixed").path("console").get(2).path("output").get(0).asText());
        var stale = preview.path("stale");
        assertFalse(output(find(stale, "stale-error")).contains("Tentativas"));
        assertTrue(output(find(stale, "stale-fixed")).endsWith("Tentativas: 1"));
        for (var error : List.of(direct, blocked)) assertTrue(end(error.get(1).path("state").path("console")).path("error").asBoolean());
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"description\":\"x\"}", "{\"description\":null}", "nada"})
    void anUnknownDescriptionIsRefused(String json) throws Exception {
        api.perform(post("/api/git/pull-open/simulations").contentType("application/json").content(json)).andExpect(status().isBadRequest());
        api.perform(post("/api/git/pull/simulations").contentType("application/json").content(json)).andExpect(status().isBadRequest());
    }

    @Test
    void anUnknownFixIsRefused() throws Exception {
        full("closes", "x").andExpect(status().isBadRequest());
        open("closes").andExpect(status().isOk());
        api.perform(post("/api/git/pull/simulations").contentType("application/json").content("{\"description\":\"closes\"}")).andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void theLessonRequiresLogin() throws Exception {
        api.perform(get("/api/git/pull/state")).andExpect(status().isUnauthorized());
        open("closes").andExpect(status().isUnauthorized());
        full("closes", "same").andExpect(status().isUnauthorized());
    }
}
