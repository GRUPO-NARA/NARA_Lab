package lab;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** As saídas esperadas foram copiadas do Git 2.43, em inglês, com os mesmos passos; o endereço e os códigos dos commits são fictícios. */
@SpringBootTest
@WithMockUser(roles = "LEARNER")
@AutoConfigureMockMvc
class GitRemoteControllerTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String URL = "https://github.com/seu-usuario/jogo.git", README = "c47d9e2";
    @Autowired
    MockMvc api;

    private ResultActions first(String commits) throws Exception {
        return api.perform(post("/api/git/remote-push/simulations").contentType("application/json").content(JSON.writeValueAsString(Map.of("commits", commits))));
    }

    private ResultActions both(String commits, String command) throws Exception {
        return api.perform(post("/api/git/remote/simulations").contentType("application/json").content(JSON.writeValueAsString(Map.of("commits", commits, "command", command))));
    }

    private static JsonNode body(ResultActions result) throws Exception { return JSON.readTree(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray()); }
    private static JsonNode find(JsonNode steps, String id) { for (var s : steps) if (s.path("id").asText().equals(id)) return s; throw new AssertionError(id); }
    private static List<String> ids(JsonNode steps) { var list = new ArrayList<String>(); steps.forEach(s -> list.add(s.path("id").asText())); return list; }
    private static JsonNode end(JsonNode steps) { return steps.get(steps.size() - 1); }
    private static JsonNode last(JsonNode step) { return end(step.path("state").path("console")); }
    private static String output(JsonNode step) { return output(step, step.path("state").path("console").size() - 1); }
    private static String output(JsonNode step, int entry) { var lines = new ArrayList<String>(); step.path("state").path("console").get(entry).path("output").forEach(l -> lines.add(l.asText())); return String.join("\n", lines); }
    private static List<String> commits(JsonNode step, String place) { var list = new ArrayList<String>(); step.path("state").path(place).forEach(c -> list.add(c.path("id").asText())); return list; }
    private static String result(JsonNode step) { return step.path("state").path("result").asText(null); }
    private static boolean inFolder(JsonNode step) { for (var f : step.path("state").path("folder")) if (f.asText().equals("README.md")) return true; return false; }
    private static JsonNode person(JsonNode step, String name) { for (var p : step.path("state").path("people")) if (p.path("person").asText().equals(name)) return p; throw new AssertionError(name); }

    @Test
    void openingRegistersTheAddressSendsAndClones() throws Exception {
        var steps = body(api.perform(get("/api/git/remote/state"))).path("opening");
        assertEquals(List.of("remote-start", "remote-add", "remote-first", "remote-clone", "remote-blank"), ids(steps));
        assertEquals(3, commits(steps.get(0), "computer").size());
        assertEquals(List.of(), commits(steps.get(0), "github"), "O commit fica só no computador até o push");
        assertTrue(steps.get(0).path("state").path("address").isNull());
        var add = steps.get(1);
        assertEquals("git remote add origin " + URL, add.path("state").path("console").get(0).path("command").asText());
        assertEquals("", output(add, 0), "O git remote add não responde nada quando dá certo");
        assertEquals("origin  " + URL + " (fetch)\norigin  " + URL + " (push)", output(add));
        assertEquals(List.of(), commits(add, "github"), "Cadastrar o endereço não envia nada");
        var push = steps.get(2);
        assertEquals("git push -u origin main", last(push).path("command").asText());
        assertEquals("To " + URL + "\n * [new branch]      main -> main\nbranch 'main' set up to track 'origin/main'.", output(push));
        assertEquals(commits(push, "computer"), commits(push, "github"));
        assertEquals("3 commits", person(push, "you").path("carry").asText());
        var clone = steps.get(3);
        assertEquals("FRIEND", clone.path("state").path("owner").asText());
        assertEquals("git clone " + URL, last(clone).path("command").asText());
        assertEquals("Cloning into 'jogo'...", output(clone));
        assertEquals(commits(clone, "computer"), commits(clone, "friend"), "O clone traz o histórico inteiro");
        assertTrue(steps.get(4).path("state").path("waiting").asBoolean());
        assertTrue(last(steps.get(4)).path("command").asText().contains("____"));
    }

    @Test
    void pushTakesEveryCommitNotSentYet() throws Exception {
        var none = body(first("0")).path("steps");
        assertFalse(ids(none).contains("remote-commit"));
        assertEquals("Everything up-to-date", output(find(none, "remote-send")));
        assertEquals("nenhum", result(find(none, "remote-send")));
        assertTrue(person(find(none, "remote-send"), "you").path("carry").isNull());

        var one = body(first("1")).path("steps");
        assertTrue(output(find(one, "remote-commit")).contains("Your branch is ahead of 'origin/main' by 1 commit."));
        assertEquals("To " + URL + "\n   e25a9c3..5f2b8d0  main -> main", output(find(one, "remote-send")));
        assertEquals("1 pacote", result(find(one, "remote-send")));

        var two = body(first("2")).path("steps");
        assertEquals("""
            On branch main
            Your branch is ahead of 'origin/main' by 2 commits.
              (use "git push" to publish your local commits)

            nothing to commit, working tree clean""", output(find(two, "remote-commit")));
        assertEquals(3, commits(find(two, "remote-commit"), "github").size(), "Os commits novos ainda não saíram do computador");
        assertEquals("To " + URL + "\n   e25a9c3..a81c3e6  main -> main", output(find(two, "remote-send")));
        assertEquals("2 pacotes", result(find(two, "remote-send")));
        assertEquals(5, commits(find(two, "remote-send"), "github").size());
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "1", "2"})
    void colleagueUpdatesFirstAndSendsTheReadme(String commits) throws Exception {
        var steps = body(first(commits)).path("steps");
        var work = find(steps, "remote-colleague");
        // Sem baixar antes, o envio do colega seria recusado.
        assertEquals(!commits.equals("0"), work.path("state").path("console").get(0).path("command").asText().equals("git pull"));
        assertEquals("[main c47d9e2] Explica como jogar\n 1 file changed, 1 insertion(+)\n create mode 100644 README.md", output(work));
        assertFalse(commits(work, "github").contains(README));
        var sent = find(steps, "remote-news");
        String before = List.of("e25a9c3", "5f2b8d0", "a81c3e6").get(Integer.parseInt(commits));
        assertEquals("To " + URL + "\n   " + before + "..c47d9e2  main -> main", output(sent));
        assertTrue(commits(sent, "github").contains(README));
        assertFalse(commits(sent, "computer").contains(README));
        var ask = end(steps);
        assertEquals("remote-choose", ask.path("id").asText());
        assertEquals("On branch main\nYour branch is up to date with 'origin/main'.\n\nnothing to commit, working tree clean", output(ask, 0), "O git status não consulta a internet");
        assertEquals("git ____", last(ask).path("command").asText());
        assertTrue(ask.path("state").path("waiting").asBoolean());
    }

    @Test
    void fetchWarnsButDoesNotTouchTheFolder() throws Exception {
        var steps = body(both("0", "fetch")).path("steps");
        var fetch = find(steps, "remote-fetch");
        assertEquals("From https://github.com/seu-usuario/jogo\n   e25a9c3..c47d9e2  main       -> origin/main", output(fetch));
        assertEquals("não", result(fetch));
        assertFalse(inFolder(fetch));
        assertTrue(end(fetch.path("state").path("computer")).path("waiting").asBoolean());
        assertEquals("""
            On branch main
            Your branch is behind 'origin/main' by 1 commit, and can be fast-forwarded.
              (use "git pull" to update your local branch)

            nothing to commit, working tree clean""", output(find(steps, "remote-behind")));
        var pull = find(steps, "remote-pull");
        assertEquals("Updating e25a9c3..c47d9e2\nFast-forward\n README.md | 1 +\n 1 file changed, 1 insertion(+)\n create mode 100644 README.md", output(pull), "A novidade já tinha sido baixada pelo fetch");
        assertNull(result(pull));
        assertTrue(inFolder(pull));
    }

    @Test
    void pullDownloadsAndUpdatesTheFolder() throws Exception {
        var pull = find(body(both("1", "pull")).path("steps"), "remote-pull");
        assertEquals("From https://github.com/seu-usuario/jogo\n   5f2b8d0..c47d9e2  main       -> origin/main\nUpdating 5f2b8d0..c47d9e2\nFast-forward\n README.md | 1 +\n 1 file changed, 1 insertion(+)\n create mode 100644 README.md", output(pull));
        assertEquals("sim", result(pull));
        assertTrue(inFolder(pull));
    }

    @Test
    void pushIsRefusedWhileThereIsSomethingToDownload() throws Exception {
        var steps = body(both("2", "push")).path("steps");
        var refused = find(steps, "remote-refused");
        assertEquals("To " + URL + """

             ! [rejected]        main -> main (fetch first)
            error: failed to push some refs to '%s'
            hint: Updates were rejected because the remote contains work that you do not
            hint: have locally. This is usually caused by another repository pushing to
            hint: the same ref. If you want to integrate the remote changes, use
            hint: 'git pull' before pushing again.
            hint: See the 'Note about fast-forwards' in 'git push --help' for details.""".formatted(URL), output(refused));
        assertTrue(last(refused).path("error").asBoolean());
        assertEquals("não", result(refused));
        assertFalse(inFolder(refused));
        assertTrue(inFolder(find(steps, "remote-pull")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "1", "2"})
    void everyPathStartsWithPartOneAndEndsWithTheThreePlacesEqual(String commits) throws Exception {
        var part = body(first(commits)).path("steps");
        for (String command : List.of("fetch", "pull", "push")) {
            var steps = body(both(commits, command)).path("steps");
            for (int i = 0; i < part.size(); i++) assertEquals(part.get(i), steps.get(i));
            var end = end(steps);
            assertEquals("remote-end", end.path("id").asText());
            assertEquals(4 + Integer.parseInt(commits), commits(end, "github").size());
            assertEquals(commits(end, "github"), commits(end, "computer"));
            assertEquals(commits(end, "github"), commits(end, "friend"));
            assertTrue(output(end).startsWith("c47d9e2 (HEAD -> main, origin/main) Explica como jogar"));
            for (var step : steps) assertEquals(List.of("you", "friend"), List.of(step.path("state").path("people").get(0).path("person").asText(), step.path("state").path("people").get(1).path("person").asText()));
        }
    }

    @Test
    void mistakesShowTheRealMessageAndTheFix() throws Exception {
        var preview = body(api.perform(get("/api/git/remote/state")));
        assertEquals("""
            fatal: No configured push destination.
            Either specify the URL from the command-line or configure a remote repository using

                git remote add <name> <url>

            and then push using the remote name

                git push <name>
            """, output(preview.path("address").get(1)));
        assertEquals("error: remote origin already exists.", output(preview.path("repeated").get(1)));
        assertEquals("git remote set-url origin " + URL, preview.path("repeated").get(2).path("state").path("console").get(1).path("command").asText());
        assertTrue(output(preview.path("diverged").get(1)).contains(" ! [rejected]        main -> main (fetch first)"));
        var join = preview.path("diverged").get(2);
        assertEquals("git pull --no-rebase --no-edit", last(join).path("command").asText());
        assertTrue(output(join).contains("Merge made by the 'ort' strategy.\n README.md | 1 +\n 1 file changed, 1 insertion(+)\n create mode 100644 README.md"));
        for (String key : List.of("address", "repeated", "diverged")) {
            var steps = preview.path(key);
            assertTrue(last(steps.get(1)).path("error").asBoolean());
            assertFalse(last(end(steps)).path("error").asBoolean());
        }
        var sent = end(preview.path("diverged"));
        assertEquals(commits(sent, "computer"), commits(sent, "github"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "3", "-1", "1.0", "dois", "1; ls"})
    void rejectsAnyOtherQuantity(String commits) throws Exception {
        first(commits).andExpect(status().isBadRequest());
        both(commits, "pull").andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "clone", "push --force", "pull; ls"})
    void rejectsAnyOtherCommand(String command) throws Exception { both("1", command).andExpect(status().isBadRequest()); }

    @Test
    void missingFieldsAreBadRequests() throws Exception {
        for (String path : List.of("remote-push", "remote")) api.perform(post("/api/git/" + path + "/simulations").contentType("application/json").content("{}")).andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotRunTheLesson() throws Exception {
        api.perform(get("/api/git/remote/state")).andExpect(status().isUnauthorized());
        for (String path : List.of("remote-push", "remote")) api.perform(post("/api/git/" + path + "/simulations").contentType("application/json").content("{}")).andExpect(status().isUnauthorized());
    }
}
