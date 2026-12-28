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

/** As saídas esperadas foram copiadas do Git 2.43, em inglês, com os mesmos arquivos e a mesma quantidade de linhas. */
@SpringBootTest
@WithMockUser(roles = "LEARNER")
@AutoConfigureMockMvc
class GitCommitControllerTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    @Autowired
    MockMvc api;

    private ResultActions first(String target) throws Exception {
        return api.perform(post("/api/git/commit-first/simulations").contentType("application/json").content(JSON.writeValueAsString(Map.of("target", target))));
    }

    private ResultActions both(String target, String message) throws Exception {
        return api.perform(post("/api/git/commit/simulations").contentType("application/json").content(JSON.writeValueAsString(Map.of("target", target, "message", message))));
    }

    private static JsonNode body(ResultActions result) throws Exception { return JSON.readTree(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray()); }
    private static JsonNode find(JsonNode steps, String id) { for (var s : steps) if (s.path("id").asText().equals(id)) return s; throw new AssertionError(id); }
    private static List<String> ids(JsonNode steps) { var list = new ArrayList<String>(); steps.forEach(s -> list.add(s.path("id").asText())); return list; }
    private static JsonNode last(JsonNode step) { var console = step.path("state").path("console"); return console.get(console.size() - 1); }
    private static String output(JsonNode step) { var lines = new ArrayList<String>(); last(step).path("output").forEach(l -> lines.add(l.asText())); return String.join("\n", lines); }
    private static String statuses(JsonNode step) { var list = new ArrayList<String>(); step.path("state").path("files").forEach(f -> list.add(f.path("status").asText())); return String.join(" ", list); }

    @Test
    void openingStopsAtTheFileToAdd() throws Exception {
        var steps = body(api.perform(get("/api/git/commit/state"))).path("opening");
        assertEquals(List.of("commit-folder", "commit-init", "commit-status", "commit-blank"), ids(steps));
        assertFalse(steps.get(0).path("state").path("repository").asBoolean());
        assertEquals("Initialized empty Git repository in /home/voce/jogo/.git/", output(steps.get(1)));
        assertEquals("""
            On branch main

            No commits yet

            Untracked files:
              (use "git add <file>..." to include in what will be committed)
                    README.md
                    jogo.py
                    senhas.txt

            nothing added to commit but untracked files present (use "git add" to track)""", output(steps.get(2)));
        assertEquals("git add ____", last(steps.get(3)).path("command").asText());
        assertTrue(steps.get(3).path("state").path("waiting").asBoolean());
    }

    @ParameterizedTest
    @CsvSource({"jogo.py,1 file changed,3 insertions(+),NEW STAGED NEW", "README.md,1 file changed,1 insertion(+),STAGED NEW NEW", ".,3 files changed,5 insertions(+),STAGED STAGED STAGED"})
    void onlyChosenFilesEnterTheFirstCommit(String target, String files, String lines, String staged) throws Exception {
        var steps = body(first(target)).path("steps");
        assertEquals(List.of("commit-folder", "commit-init", "commit-status", "commit-blank", "commit-add", "commit-check", "commit-photo", "commit-rest", "commit-edit", "commit-changed", "commit-restage", "commit-message"), ids(steps));
        assertEquals("git add " + target, last(find(steps, "commit-add")).path("command").asText());
        assertEquals("", output(find(steps, "commit-add")), "O git add não responde nada quando dá certo");
        assertEquals(staged, statuses(find(steps, "commit-add")));
        var photo = find(steps, "commit-photo");
        assertTrue(output(photo).startsWith("[main (root-commit) 7c1f0a2] Primeira versão do jogo\n " + files + ", " + lines + "\n create mode 100644 "), output(photo));
        assertEquals(files.split(" ")[0], photo.path("state").path("result").asText());
        assertEquals(1, photo.path("state").path("history").size());
        assertEquals(output(photo).split("create mode").length - 1, photo.path("state").path("history").get(0).path("files").size());
        assertEquals("git commit -m \"____\"", last(steps.get(steps.size() - 1)).path("command").asText());
    }

    @Test
    void statusFollowsTheRealGit() throws Exception {
        var one = body(first("jogo.py")).path("steps");
        assertEquals("""
            On branch main

            No commits yet

            Changes to be committed:
              (use "git rm --cached <file>..." to unstage)
                    new file:   jogo.py

            Untracked files:
              (use "git add <file>..." to include in what will be committed)
                    README.md
                    senhas.txt
            """, output(find(one, "commit-check")));
        assertEquals("""
            On branch main
            Untracked files:
              (use "git add <file>..." to include in what will be committed)
                    README.md
                    senhas.txt

            nothing added to commit but untracked files present (use "git add" to track)""", output(find(one, "commit-rest")));
        assertEquals("""
            On branch main
            Changes not staged for commit:
              (use "git add <file>..." to update what will be committed)
              (use "git restore <file>..." to discard changes in working directory)
                    modified:   jogo.py

            Untracked files:
              (use "git add <file>..." to include in what will be committed)
                    README.md
                    senhas.txt

            no changes added to commit (use "git add" and/or "git commit -a")""", output(find(one, "commit-changed")));
        assertEquals("On branch main\nnothing to commit, working tree clean", output(find(body(first(".")).path("steps"), "commit-rest")));
        assertTrue(output(find(body(first("README.md")).path("steps"), "commit-changed")).contains("modified:   README.md"), "Só muda um arquivo que o Git já acompanha");
    }

    @Test
    void secondCommitKeepsTheFirstAndStartsWithTheSameSteps() throws Exception {
        var part = body(first("jogo.py")).path("steps");
        var steps = body(both("jogo.py", "  Limita os palpites  ")).path("steps");
        assertEquals(14, steps.size());
        for (int i = 0; i < part.size(); i++) assertEquals(part.get(i), steps.get(i));
        var second = steps.get(12);
        assertEquals("git commit -m \"Limita os palpites\"", last(second).path("command").asText());
        assertEquals("[main b4ce1d7] Limita os palpites\n 1 file changed, 1 insertion(+)", output(second));
        var log = steps.get(13);
        assertEquals("b4ce1d7 (HEAD -> main) Limita os palpites\n7c1f0a2 Primeira versão do jogo", output(log));
        assertEquals("continua guardada", log.path("state").path("result").asText());
        assertEquals(2, log.path("state").path("history").size());
        assertEquals("NEW SAVED NEW", statuses(log));
    }

    @Test
    void mistakesShowTheRealMessageAndTheFix() throws Exception {
        var preview = body(api.perform(get("/api/git/commit/state")));
        assertEquals("fatal: not a git repository (or any of the parent directories): .git", output(preview.path("outside").get(1)));
        assertTrue(output(preview.path("unstaged").get(1)).endsWith("nothing added to commit but untracked files present (use \"git add\" to track)"));
        assertTrue(output(preview.path("identity").get(1)).startsWith("Author identity unknown\n\n*** Please tell me who you are."));
        for (String key : List.of("unstaged", "outside", "identity")) {
            var steps = preview.path(key);
            assertEquals(3, steps.size());
            assertTrue(last(steps.get(1)).path("error").asBoolean());
            assertFalse(last(steps.get(2)).path("error").asBoolean());
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "senhas.txt", "jogo.py README.md", "; rm -rf /"})
    void rejectsAnyOtherFile(String target) throws Exception {
        first(target).andExpect(status().isBadRequest());
        both(target, "Limita os palpites").andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "  ", "oi", "123", "com \"aspas\"", "$(whoami)", "`ls`", "barra \\", "urgente!", "duas\nlinhas", "012345678901234567890123456789012345678901234567890"})
    void rejectsMessagesThatWouldNotWorkInTheTerminal(String message) throws Exception {
        both("jogo.py", message).andExpect(status().isBadRequest());
    }

    @Test
    void missingFieldsAreBadRequests() throws Exception {
        for (String path : List.of("commit-first", "commit")) api.perform(post("/api/git/" + path + "/simulations").contentType("application/json").content("{}")).andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotRunTheLesson() throws Exception {
        api.perform(get("/api/git/commit/state")).andExpect(status().isUnauthorized());
        for (String path : List.of("commit-first", "commit")) api.perform(post("/api/git/" + path + "/simulations").contentType("application/json").content("{}")).andExpect(status().isUnauthorized());
    }
}
