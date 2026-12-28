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

/** As saídas esperadas foram copiadas do Git 2.43, em inglês, com os mesmos arquivos; só os códigos dos commits são fictícios. */
@SpringBootTest
@WithMockUser(roles = "LEARNER")
@AutoConfigureMockMvc
class GitHistoryControllerTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String LIMIT = "b4ce1d7", IGNORE = "e25a9c3";
    @Autowired
    MockMvc api;

    private ResultActions first(String pattern) throws Exception {
        return api.perform(post("/api/git/history-ignore/simulations").contentType("application/json").content(JSON.writeValueAsString(Map.of("pattern", pattern))));
    }

    private ResultActions both(String pattern, String commit) throws Exception {
        return api.perform(post("/api/git/history/simulations").contentType("application/json").content(JSON.writeValueAsString(Map.of("pattern", pattern, "commit", commit))));
    }

    private static JsonNode body(ResultActions result) throws Exception { return JSON.readTree(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray()); }
    private static JsonNode find(JsonNode steps, String id) { for (var s : steps) if (s.path("id").asText().equals(id)) return s; throw new AssertionError(id); }
    private static List<String> ids(JsonNode steps) { var list = new ArrayList<String>(); steps.forEach(s -> list.add(s.path("id").asText())); return list; }
    private static JsonNode last(JsonNode step) { var console = step.path("state").path("console"); return console.get(console.size() - 1); }
    private static String output(JsonNode step) { var lines = new ArrayList<String>(); last(step).path("output").forEach(l -> lines.add(l.asText())); return String.join("\n", lines); }
    /** Na ordem jogo.py, notas.txt e senhas.txt. */
    private static String statuses(JsonNode step) { var list = new ArrayList<String>(); step.path("state").path("files").forEach(f -> list.add(f.path("status").asText())); return String.join(" ", list); }

    @Test
    void openingComparesAndDiscardsTheMistake() throws Exception {
        var steps = body(api.perform(get("/api/git/history/state"))).path("opening");
        assertEquals(List.of("history-log", "history-edit", "history-diff", "history-restore", "history-status", "history-blank"), ids(steps));
        assertEquals("b4ce1d7 (HEAD -> main) Limita os palpites\n7c1f0a2 Primeira versão do jogo", output(steps.get(0)));
        assertEquals("CHANGED NEW NEW", statuses(steps.get(1)));
        assertEquals("""
            diff --git a/jogo.py b/jogo.py
            index 31382f1..743a2f3 100644
            --- a/jogo.py
            +++ b/jogo.py
            @@ -1,4 +1,4 @@
            -numero = 7
            +numero = 70
             palpite = int(input("Palpite: "))
             print(palpite == numero)
             limite = 10""", output(steps.get(2)));
        var line = steps.get(2).path("state").path("compare").path("lines").get(0);
        assertEquals("numero = 7", line.path("before").asText());
        assertEquals("numero = 70", line.path("after").asText());
        assertEquals("git restore jogo.py", last(steps.get(3)).path("command").asText());
        assertEquals("", output(steps.get(3)), "O git restore não responde nada quando dá certo");
        assertEquals("SAVED NEW NEW", statuses(steps.get(3)));
        assertTrue(steps.get(3).path("state").path("compare").isNull());
        assertEquals("""
            On branch main
            Untracked files:
              (use "git add <file>..." to include in what will be committed)
                    notas.txt
                    senhas.txt

            nothing added to commit but untracked files present (use "git add" to track)""", output(steps.get(4)));
        assertEquals("echo \"____\" > .gitignore", last(steps.get(5)).path("command").asText());
        assertTrue(steps.get(5).path("state").path("waiting").asBoolean());
    }

    @ParameterizedTest
    @CsvSource({"senhas.txt,1 arquivo,SAVED NEW IGNORED,.gitignore notas.txt", "*.txt,2 arquivos,SAVED IGNORED IGNORED,.gitignore", "*.py,nenhum,SAVED NEW NEW,.gitignore notas.txt senhas.txt"})
    void eachPatternHidesOnlyWhatGitDoesNotFollow(String pattern, String result, String files, String listed) throws Exception {
        var steps = body(first(pattern)).path("steps");
        var ignore = find(steps, "history-ignore");
        assertEquals(result, ignore.path("state").path("result").asText());
        assertEquals(files, statuses(ignore));
        assertEquals("On branch main\nUntracked files:\n  (use \"git add <file>...\" to include in what will be committed)\n        " + listed.replace(" ", "\n        ")
            + "\n\nnothing added to commit but untracked files present (use \"git add\" to track)", output(ignore));
        assertEquals(pattern, ignore.path("state").path("ignore").get(0).asText());
        // *.py não protege a senha: a aula corrige a linha antes do commit.
        assertEquals(pattern.equals("*.py"), ids(steps).contains("history-correct"));
        var keep = find(steps, "history-keep");
        assertEquals("[main e25a9c3] Ignora as senhas\n 1 file changed, 1 insertion(+)\n create mode 100644 .gitignore", output(keep));
        assertEquals("IGNORED", keep.path("state").path("files").get(2).path("status").asText(), "A senha nunca entra no commit");
        assertEquals(3, keep.path("state").path("history").size());
        var end = steps.get(steps.size() - 1);
        assertEquals("git revert --no-edit ____", last(end).path("command").asText());
        assertTrue(end.path("state").path("waiting").asBoolean());
    }

    @ParameterizedTest
    @ValueSource(strings = {"senhas.txt", "*.txt", "*.py"})
    void revertAddsACommitAndKeepsTheOthers(String pattern) throws Exception {
        var part = body(first(pattern)).path("steps");
        for (String commit : List.of(LIMIT, IGNORE)) {
            var steps = body(both(pattern, commit)).path("steps");
            assertEquals(part.size() + 3, steps.size());
            for (int i = 0; i < part.size(); i++) assertEquals(part.get(i), steps.get(i));
            String title = commit.equals(LIMIT) ? "Limita os palpites" : "Ignora as senhas";
            var end = steps.get(steps.size() - 1);
            assertEquals("9d0c4f8 (HEAD -> main) Revert \"" + title + "\"\ne25a9c3 Ignora as senhas\nb4ce1d7 Limita os palpites\n7c1f0a2 Primeira versão do jogo", output(end));
            assertEquals("4 fotos", end.path("state").path("result").asText());
            assertEquals(4, end.path("state").path("history").size());
        }
    }

    @Test
    void revertingTheLimitRemovesOnlyThatLine() throws Exception {
        var steps = body(both("*.txt", LIMIT)).path("steps");
        var revert = find(steps, "history-revert");
        assertEquals("git revert --no-edit b4ce1d7", last(revert).path("command").asText());
        assertEquals("[main 9d0c4f8] Revert \"Limita os palpites\"\n Date: Mon Dec 28 19:35:05 2026 -0300\n 1 file changed, 1 deletion(-)", output(revert));
        var lines = revert.path("state").path("compare").path("lines");
        assertEquals("limite = 10", lines.get(3).path("before").asText());
        assertTrue(lines.get(3).path("after").isNull());
        assertEquals("On branch main\nnothing to commit, working tree clean", output(find(steps, "history-after")));
        assertTrue(output(find(body(both("senhas.txt", LIMIT)).path("steps"), "history-after")).contains("        notas.txt"));
    }

    @Test
    void revertingTheIgnoreShowsThePasswordAgain() throws Exception {
        var steps = body(both("*.txt", IGNORE)).path("steps");
        assertEquals("[main 9d0c4f8] Revert \"Ignora as senhas\"\n Date: Mon Dec 28 19:35:05 2026 -0300\n 1 file changed, 1 deletion(-)\n delete mode 100644 .gitignore", output(find(steps, "history-revert")));
        var after = find(steps, "history-after");
        assertEquals("SAVED NEW NEW", statuses(after));
        assertEquals(0, after.path("state").path("ignore").size());
        assertTrue(output(after).contains("        notas.txt\n        senhas.txt"));
    }

    @Test
    void mistakesShowTheRealMessageAndTheFix() throws Exception {
        var preview = body(api.perform(get("/api/git/history/state")));
        assertEquals("error: pathspec 'jogos.py' did not match any file(s) known to git", output(preview.path("misspelled").get(1)));
        assertEquals("""
            error: Your local changes to the following files would be overwritten by merge:
                    jogo.py
            Please commit your changes or stash them before you merge.
            Aborting
            fatal: revert failed""", output(preview.path("unsaved").get(1)));
        for (String key : List.of("misspelled", "unsaved")) {
            var steps = preview.path(key);
            assertEquals(3, steps.size());
            assertTrue(last(steps.get(1)).path("error").asBoolean());
            assertFalse(last(steps.get(2)).path("error").asBoolean());
        }
        var late = preview.path("late");
        assertEquals(3, late.size());
        assertTrue(output(late.get(1)).contains("        modified:   senhas.txt"), "O .gitignore não vale para o que já é acompanhado");
        assertEquals("[main 3a7e5b1] Para de guardar a senha\n 2 files changed, 1 insertion(+), 1 deletion(-)\n create mode 100644 .gitignore\n delete mode 100644 senhas.txt", output(late.get(2)));
        assertEquals("rm 'senhas.txt'", late.get(2).path("state").path("console").get(0).path("output").get(0).asText());
        assertTrue(late.get(2).path("caption").asText().contains("troque a senha"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "*", "notas.txt", "senhas.txt\n*.py", "$(whoami)"})
    void rejectsAnyOtherPattern(String pattern) throws Exception {
        first(pattern).andExpect(status().isBadRequest());
        both(pattern, LIMIT).andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "7c1f0a2", "HEAD", "b4ce1d7; ls"})
    void rejectsAnyOtherCommit(String commit) throws Exception { both("senhas.txt", commit).andExpect(status().isBadRequest()); }

    @Test
    void missingFieldsAreBadRequests() throws Exception {
        for (String path : List.of("history-ignore", "history")) api.perform(post("/api/git/" + path + "/simulations").contentType("application/json").content("{}")).andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotRunTheLesson() throws Exception {
        api.perform(get("/api/git/history/state")).andExpect(status().isUnauthorized());
        for (String path : List.of("history-ignore", "history")) api.perform(post("/api/git/" + path + "/simulations").contentType("application/json").content("{}")).andExpect(status().isUnauthorized());
    }
}
