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

/** As saídas esperadas foram copiadas do Git 2.43, em inglês, com os mesmos passos; os códigos dos commits são fictícios. */
@SpringBootTest
@WithMockUser(roles = "LEARNER")
@AutoConfigureMockMvc
class GitBranchesControllerTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String TIP = "palpite = int(input(\"De 1 a 10: \"))";
    @Autowired
    MockMvc api;

    private ResultActions first(String main) throws Exception {
        return api.perform(post("/api/git/branches-merge/simulations").contentType("application/json").content(JSON.writeValueAsString(Map.of("main", main))));
    }

    private ResultActions both(String main, String line) throws Exception {
        return api.perform(post("/api/git/branches/simulations").contentType("application/json").content(JSON.writeValueAsString(Map.of("main", main, "line", line))));
    }

    private JsonNode preview() throws Exception { return body(api.perform(get("/api/git/branches/state"))); }
    private static JsonNode body(ResultActions result) throws Exception { return JSON.readTree(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray()); }
    private static JsonNode find(JsonNode steps, String id) { for (var s : steps) if (s.path("id").asText().equals(id)) return s.path("state"); throw new AssertionError(id); }
    private static List<String> texts(JsonNode list, String field) { var all = new ArrayList<String>(); list.forEach(s -> all.add(field == null ? s.asText() : s.path(field).asText())); return all; }
    private static JsonNode end(JsonNode list) { return list.get(list.size() - 1); }
    private static String command(JsonNode state) { return end(state.path("console")).path("command").asText(); }
    private static String output(JsonNode state) { return String.join("\n", texts(end(state.path("console")).path("output"), null)); }
    private static String file(JsonNode state) { return String.join("\n", texts(state.path("file"), "text")); }
    private static String result(JsonNode state) { return state.path("result").asText(null); }

    @Test
    void aNewBranchKeepsTheMainFileAsItWas() throws Exception {
        var preview = preview();
        var opening = preview.path("opening");
        assertEquals(List.of("branch-start", "branch-create", "branch-commit", "branch-blank"), texts(opening, "id"));
        assertEquals("* main", output(opening.get(0).path("state")));
        var create = find(opening, "branch-create");
        assertEquals("git switch -c dicas", command(create));
        assertEquals("Switched to a new branch 'dicas'", output(create));
        assertEquals(file(opening.get(0).path("state")), file(create), "Criar a branch não muda arquivo nenhum");
        assertEquals(List.of("main", "dicas"), texts(create.path("history").get(0).path("branches"), null));
        var commit = find(opening, "branch-commit");
        assertEquals("[dicas 8d3f6a1] Avisa que vai de 1 a 10\n 1 file changed, 1 insertion(+), 1 deletion(-)", output(commit));
        assertTrue(file(commit).contains(TIP));
        assertTrue(find(opening, "branch-blank").path("waiting").asBoolean());

        var returned = preview.path("returned");
        for (int i = 0; i < opening.size(); i++) assertEquals(opening.get(i), returned.get(i), "A continuação repete o que já foi visto");
        var back = find(returned, "branch-back");
        assertEquals("Switched to branch 'main'", output(back));
        assertEquals("não", result(back));
        assertFalse(file(back).contains(TIP));
        assertEquals("main", back.path("branch").asText());
        assertEquals("branch-choose", end(returned).path("id").asText());
        assertTrue(command(end(returned).path("state")).contains("____"));
    }

    @Test
    void mainStandingStillOnlyMovesForward() throws Exception {
        var steps = body(first("same")).path("steps");
        assertFalse(texts(steps, "id").contains("branch-other"));
        var merge = find(steps, "branch-merge");
        assertEquals("git merge dicas", command(merge));
        assertEquals("Updating c47d9e2..8d3f6a1\nFast-forward\n jogo.py | 2 +-\n 1 file changed, 1 insertion(+), 1 deletion(-)", output(merge));
        assertEquals("não", result(merge));
        assertTrue(file(merge).contains(TIP));
        assertEquals(List.of("8d3f6a1", "c47d9e2"), texts(merge.path("history"), "id"));
        assertEquals("main", merge.path("history").get(0).path("lane").asText());
    }

    @Test
    void workOnBothSidesCreatesAJoiningCommit() throws Exception {
        var steps = body(first("other")).path("steps");
        assertEquals("[main 2c9e7b4] Completa o README\n 1 file changed, 1 insertion(+)", output(find(steps, "branch-other")));
        var merge = find(steps, "branch-merge");
        assertEquals("git merge --no-edit dicas", command(merge));
        assertEquals("Merge made by the 'ort' strategy.\n jogo.py | 2 +-\n 1 file changed, 1 insertion(+), 1 deletion(-)", output(merge));
        assertEquals("sim", result(merge));
        var join = merge.path("history").get(0);
        assertEquals("b6a5d08", join.path("id").asText());
        assertEquals(List.of("2c9e7b4", "8d3f6a1"), texts(join.path("parents"), null));
    }

    @ParameterizedTest
    @ValueSource(strings = {"same", "other"})
    void theSameLineOnBothSidesStopsTheMerge(String main) throws Exception {
        var steps = body(first(main)).path("steps");
        var conflict = find(steps, "branch-conflict");
        assertEquals("Auto-merging jogo.py\nCONFLICT (content): Merge conflict in jogo.py\nAutomatic merge failed; fix conflicts and then commit the result.", output(conflict));
        assertTrue(conflict.path("conflict").asBoolean());
        assertEquals("""
            numero = 7
            palpite = int(input("De 1 a 10: "))
            if palpite != numero:
            <<<<<<< HEAD
                print("Errou, tente outra vez")
            =======
                print("Dica: menor que 10")
            >>>>>>> dicas""", file(conflict));
        assertEquals(List.of("base", "base", "base", "marker", "main", "marker", "dicas", "marker"), texts(conflict.path("file"), "origin"));
        assertEquals("""
            On branch main
            You have unmerged paths.
              (fix conflicts and run "git commit")
              (use "git merge --abort" to abort the merge)

            Unmerged paths:
              (use "git add <file>..." to mark resolution)
                    both modified:   jogo.py

            no changes added to commit (use "git add" and/or "git commit -a")""", output(find(steps, "branch-marks")));
        assertEquals("branch-resolve", end(steps).path("id").asText());
        assertTrue(end(steps).path("state").path("waiting").asBoolean());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {"main|print(\"Errou, tente outra vez\")", "dicas|print(\"Dica: menor que 10\")", "both|print(\"Errou. Dica: menor que 10\")"})
    void savingTheFileIsNotEnoughToSolveTheConflict(String line, String expected) throws Exception {
        for (String main : List.of("same", "other")) {
            var part = body(first(main)).path("steps");
            var steps = body(both(main, line)).path("steps");
            for (int i = 0; i < part.size(); i++) assertEquals(part.get(i), steps.get(i));
            var edited = find(steps, "branch-edited");
            assertEquals("numero = 7\n" + TIP + "\nif palpite != numero:\n    " + expected, file(edited));
            assertTrue(output(edited).contains("both modified:   jogo.py"), "Sem git add, o Git não sabe da decisão");
            assertEquals("não", result(edited));
            // Ficar com a linha da main deixa o arquivo igual ao último commit: o Git não lista mudança alguma.
            String fixed = "On branch main\nAll conflicts fixed but you are still merging.\n  (use \"git commit\" to conclude merge)\n";
            assertEquals(line.equals("main") ? fixed : fixed + "\nChanges to be committed:\n        modified:   jogo.py\n", output(find(steps, "branch-added")));
            var done = find(steps, "branch-done");
            assertEquals("[main d05b8a6] Merge branch 'dicas'", output(done));
            assertFalse(done.path("conflict").asBoolean());
            var end = end(steps).path("state");
            assertEquals("branch-end", end(steps).path("id").asText());
            assertEquals("Deleted branch dicas (was e91c4f7).", String.join("", texts(end.path("console").get(0).path("output"), null)));
            assertTrue(end.path("dicas").isNull());
            assertEquals(List.of("main"), texts(end.path("history").get(0).path("branches"), null));
            assertEquals(main.equals("same") ? """
                *   d05b8a6 (HEAD -> main) Merge branch 'dicas'
                |\\
                | * e91c4f7 Dica para quem errou
                * | 3f7d2e5 Muda o aviso de erro
                |/
                * 8d3f6a1 Avisa que vai de 1 a 10
                * c47d9e2 Explica como jogar""" : """
                *   d05b8a6 (HEAD -> main) Merge branch 'dicas'
                |\\
                | * e91c4f7 Dica para quem errou
                * | 3f7d2e5 Muda o aviso de erro
                * | b6a5d08 Merge branch 'dicas'
                |\\|
                | * 8d3f6a1 Avisa que vai de 1 a 10
                * | 2c9e7b4 Completa o README
                |/
                * c47d9e2 Explica como jogar""", output(end).replaceAll(" +\n", "\n"));
            assertEquals(main.equals("same") ? 5 : 7, end.path("history").size());
        }
    }

    @Test
    void everyParentIsInTheHistoryItBelongsTo() throws Exception {
        for (String main : List.of("same", "other")) for (var step : body(both(main, "both")).path("steps")) {
            var ids = texts(step.path("state").path("history"), "id");
            for (var commit : step.path("state").path("history")) for (String parent : texts(commit.path("parents"), null)) assertTrue(ids.indexOf(parent) > ids.indexOf(commit.path("id").asText()), step.path("id").asText());
        }
    }

    @Test
    void mistakesShowTheRealMessageAndTheFix() throws Exception {
        var preview = preview();
        var dirty = preview.path("dirty");
        assertEquals("error: Your local changes to the following files would be overwritten by checkout:\n        jogo.py\nPlease commit your changes or stash them before you switch branches.\nAborting", output(find(dirty, "dirty-error")));
        assertTrue(file(find(dirty, "dirty-error")).contains("numero = 9"), "O trabalho continua na pasta");
        assertEquals("dicas", find(dirty, "dirty-fixed").path("branch").asText());
        assertTrue(file(find(dirty, "dirty-fixed")).contains("numero = 7"));
        assertEquals("U\tjogo.py\nerror: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add/rm <file>'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.", output(find(preview.path("unresolved"), "unresolved-error")));
        var marks = find(preview.path("forgotten"), "forgotten-error");
        assertTrue(output(marks).endsWith("line 5\n    >>>>>>> dicas\n    ^^\nSyntaxError: invalid syntax"));
        assertEquals(">>>>>>> dicas", end(marks.path("file")).path("text").asText());
        for (String key : List.of("dirty", "unresolved", "forgotten")) {
            assertTrue(end(preview.path(key).get(1).path("state").path("console")).path("error").asBoolean());
            assertFalse(end(end(preview.path(key)).path("state").path("console")).path("error").asBoolean());
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "none", "SAME", "same; ls"})
    void rejectsAnyOtherChoice(String choice) throws Exception {
        first(choice).andExpect(status().isBadRequest());
        both(choice, "both").andExpect(status().isBadRequest());
        both("same", choice).andExpect(status().isBadRequest());
    }

    @Test
    void missingFieldsAreBadRequests() throws Exception {
        for (String path : List.of("branches-merge", "branches")) api.perform(post("/api/git/" + path + "/simulations").contentType("application/json").content("{}")).andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void visitorsCannotRunTheLesson() throws Exception {
        api.perform(get("/api/git/branches/state")).andExpect(status().isUnauthorized());
        for (String path : List.of("branches-merge", "branches")) api.perform(post("/api/git/" + path + "/simulations").contentType("application/json").content("{}")).andExpect(status().isUnauthorized());
    }
}
