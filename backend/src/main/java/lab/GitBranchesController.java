package lab;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lab.GitOutput.Entry;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import static lab.GitOutput.entry;
import static lab.GitOutput.failure;

/**
 * Aula 4 de GitHub: branches e conflitos em duas bancadas. Na primeira parte o aluno escolhe o que aconteceu na main enquanto
 * trabalhava em dicas; na segunda, qual linha fica depois do conflito. Nenhum comando é executado: as respostas seguem o
 * formato do Git 2.43.
 */
@RestController
@RequestMapping("/api/git")
@Tag(name = "Módulo — GitHub")
public class GitBranchesController {
    private static final String BLANK = "____", MAIN = "main", DICAS = "dicas", BASE = "base", MARKER = "marker", NEW = "new";
    private static final String PLAIN = "    print(\"Errou\")", OURS = "    print(\"Errou, tente outra vez\")", THEIRS = "    print(\"Dica: menor que 10\")", BOTH = "    print(\"Errou. Dica: menor que 10\")";
    private static final String GAME = "c47d9e2", RANGE = "8d3f6a1", READ = "2c9e7b4", JOIN = "b6a5d08", TIP = "e91c4f7", WARN = "3f7d2e5", SOLVED = "d05b8a6", NUMBER = "a47e0c9";
    /** Do mais novo ao mais antigo, na ordem do git log --graph. */
    private static final Map<String, String> MESSAGES = messages();
    private static final Entry TO_MAIN = entry("git switch main", "Switched to branch 'main'"), TO_DICAS = entry("git switch dicas", "Switched to branch 'dicas'");
    private static final Entry CREATE = entry("git switch -c dicas", "Switched to a new branch 'dicas'");
    private static final Entry CONFLICT = entry("git merge dicas", "Auto-merging jogo.py", "CONFLICT (content): Merge conflict in jogo.py", "Automatic merge failed; fix conflicts and then commit the result.");
    private static final Entry UNMERGED = entry("git status", "On branch main", "You have unmerged paths.", "  (fix conflicts and run \"git commit\")", "  (use \"git merge --abort\" to abort the merge)", "",
        "Unmerged paths:", "  (use \"git add <file>...\" to mark resolution)", "        both modified:   jogo.py", "", "no changes added to commit (use \"git add\" and/or \"git commit -a\")");
    private static final Entry ADD = entry("git add jogo.py"), CONCLUDE = entry("git commit --no-edit", "[main " + SOLVED + "] Merge branch 'dicas'");

    private static Map<String, String> messages() {
        var all = new LinkedHashMap<String, String>();
        all.put(SOLVED, "Merge branch 'dicas'");
        all.put(TIP, "Dica para quem errou");
        all.put(WARN, "Muda o aviso de erro");
        all.put(JOIN, "Merge branch 'dicas'");
        all.put(RANGE, "Avisa que vai de 1 a 10");
        all.put(READ, "Completa o README");
        all.put(NUMBER, "Troca o número");
        all.put(GAME, "Explica como jogar");
        return all;
    }

    record MergeRequest(
        @Schema(description = "O que aconteceu na main enquanto o aluno trabalhava em dicas: same, nada mudou; other, um commit em outro arquivo.", allowableValues = {"same", "other"}, requiredMode = Schema.RequiredMode.REQUIRED) String main) {}

    record BranchesRequest(
        @Schema(description = "A mesma escolha da parte 1.", allowableValues = {"same", "other"}, requiredMode = Schema.RequiredMode.REQUIRED) String main,
        @Schema(description = "A linha que fica depois do conflito: a da main, a de dicas ou uma que combina as duas.", allowableValues = {"main", "dicas", "both"}, requiredMode = Schema.RequiredMode.REQUIRED) String line) {}

    @Schema(description = "Um commit. lane: a linha do desenho em que ele aparece; branches: as que apontam para ele.")
    record Commit(String id, String message, @Schema(allowableValues = {"main", "dicas"}) String lane, List<String> parents, List<String> branches) {}

    @Schema(description = "Uma linha do jogo.py. origin: base, main, dicas, both, new (mudança não guardada) ou marker (marca do conflito).")
    record CodeLine(String text, String origin) {}

    @Schema(description = "Uma peça da bancada: o jogo ou uma mudança.")
    record Piece(@Schema(allowableValues = {"jogo", "1 a 10", "README", "aviso"}) String name, @Schema(allowableValues = {"base", "main", "dicas", "both"}) String origin) {}

    @Schema(description = "Onde a pessoa está: main ou dicas para you; home ou deliver para helper. carry é o que ela leva no caminho.")
    record Worker(String person, String place, @Schema(types = {"string", "null"}) String carry) {}

    @Schema(description = "Situação ao fim da etapa. branch é a atual; file, o jogo.py da pasta; main e dicas, as peças de cada bancada (dicas é null quando a branch não existe); result é o que o palpite compara.")
    record BranchState(int part, String branch, List<Commit> history, List<CodeLine> file, List<Piece> main, @Schema(types = {"array", "null"}) List<Piece> dicas, boolean conflict, List<Worker> people,
                       List<Entry> console, List<String> display, @Schema(types = {"string", "null"}) String result, boolean waiting) {}

    record BranchStep(String id, String caption, BranchState state) {}

    @Schema(description = "opening vai até o primeiro palpite; returned continua até a escolha sobre a main. Os três exemplos de erro são: trocar com mudança não guardada, commit com conflito aberto e marca esquecida. Nada disso conta como aula vista.")
    record BranchPreview(List<BranchStep> opening, List<BranchStep> returned, List<BranchStep> dirty, List<BranchStep> unresolved, List<BranchStep> forgotten) {}

    record BranchRun(List<BranchStep> steps) {}

    @GetMapping("/branches/state")
    @Operation(summary = "Abrir a aula de branches e conflitos", description = "Retorna as etapas até a escolha sobre a main e os exemplos de erro.")
    public BranchPreview opening() { return new BranchPreview(before(), returned(), dirty(), unresolved(), forgotten()); }

    /** Parte 1 completa e a parte 2 até o conflito. Não é a rota avaliada: por isso, não cria execução nem libera o quiz. */
    @PostMapping("/branches-merge/simulations")
    @Operation(summary = "Juntar a branch com git merge",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = MergeRequest.class), examples = @ExampleObject(name = "A main também mudou", value = "{\"main\":\"other\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência até o conflito.", content = @Content(schema = @Schema(implementation = BranchRun.class)))
    @ApiResponse(responseCode = "400", description = "Situação fora das opções.", content = @Content)
    public BranchRun first(@RequestBody MergeRequest request) { return new BranchRun(untilConflict(moved(request.main()))); }

    /** Sequência inteira: começa pelas etapas anteriores, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/branches/simulations")
    @Operation(summary = "Resolver o conflito e executar as duas partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = BranchesRequest.class), examples = @ExampleObject(name = "Combinar as duas linhas", value = "{\"main\":\"other\",\"line\":\"both\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das duas partes.", content = @Content(schema = @Schema(implementation = BranchRun.class)))
    @ApiResponse(responseCode = "400", description = "Situação ou linha fora das opções.", content = @Content)
    public BranchRun complete(@RequestBody BranchesRequest request) {
        boolean moved = moved(request.main());
        String line = request.line();
        if (line == null || !List.of("main", "dicas", "both").contains(line)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha a linha da main, a de dicas ou as duas combinadas.");
        var steps = new ArrayList<>(untilConflict(moved));
        steps.addAll(solve(moved, line));
        return new BranchRun(steps);
    }

    private static boolean moved(String text) {
        if (text == null || !List.of("same", "other").contains(text)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha o que aconteceu na main: nada mudou ou mudou outro arquivo.");
        return text.equals("other");
    }

    // --- Parte 1: criar a branch, voltar e juntar

    private static List<BranchStep> before() {
        return List.of(
            step("branch-start", "O jogo funciona, e a versão boa está na main. Você quer testar uma ideia sem estragar o que já está pronto.",
                at(1, MAIN, history(false, GAME, null), code(false, PLAIN, BASE), pieces(false, false, null), null, List.of(entry("git branch", "* main")), "git branch", "* main")),
            step("branch-create", "git switch -c cria a branch dicas e já leva você para ela. A bancada nova começa com o mesmo jogo.",
                at(1, DICAS, history(false, GAME, GAME), code(false, PLAIN, BASE), pieces(false, false, null), pieces(false, false, null), List.of(CREATE), "git switch -c", DICAS)),
            step("branch-commit", "Na branch dicas, você muda a pergunta para “De 1 a 10” e faz um commit. A peça nova fica só nesta bancada.",
                at(1, DICAS, history(false, GAME, RANGE), code(true, PLAIN, BASE, true), pieces(false, false, null), pieces(true, false, null), List.of(CREATE, commit(DICAS, RANGE, true)), "git commit", "em dicas")),
            step("branch-blank", "Agora você vai voltar para a main. Olhe a linha 2 do jogo.py: ela continua com “De 1 a 10”?",
                waiting(at(1, DICAS, history(false, GAME, RANGE), code(true, PLAIN, BASE), pieces(false, false, null), pieces(true, false, null), List.of(commit(DICAS, RANGE, true), entry("git switch main")), "git switch main", "?"))));
    }

    private static List<BranchStep> returned() {
        var steps = new ArrayList<>(before());
        var history = history(false, GAME, RANGE);
        steps.add(step("branch-back", "O git switch trocou o conteúdo do jogo.py: na main, a pergunta é a antiga. Nada se perdeu, a mudança está guardada em dicas.",
            result(at(1, MAIN, history, code(false, PLAIN, BASE), pieces(false, false, null), pieces(true, false, null), List.of(TO_MAIN), "git switch", MAIN), "não")));
        steps.add(step("branch-choose", "A ideia deu certo, e você quer levar a mudança para a main. O que aconteceu na main enquanto você trabalhava em dicas?",
            waiting(at(1, MAIN, history, code(false, PLAIN, BASE), pieces(false, false, null), pieces(true, false, null), List.of(entry("# enquanto isso, na main: " + BLANK)), "git merge dicas", "?"))));
        return steps;
    }

    private static List<BranchStep> untilConflict(boolean moved) {
        var steps = new ArrayList<>(returned());
        var idea = pieces(true, false, null);
        if (moved) steps.add(step("branch-other", "Na main, você completou o README.md e fez um commit. Agora cada branch tem um commit que a outra não tem.",
            at(1, MAIN, history(true, READ, RANGE), code(false, PLAIN, BASE), pieces(false, true, null), idea, List.of(commit(MAIN, READ, false)), "na main", "README.md")));
        String joined = moved ? JOIN : RANGE;
        steps.add(step("branch-merge", moved ? "git merge traz a mudança de dicas para a main. Como os dois lados andaram, nasceu um commit de união, com dois pais."
                : "Fast-forward: a main estava parada, então bastou avançar até o commit de dicas. Nenhum commit novo nasceu.",
            result(delivery(at(1, MAIN, history(moved, joined, RANGE), code(true, PLAIN, BASE), pieces(true, moved, null), idea, List.of(moved
                    ? entry("git merge --no-edit dicas", "Merge made by the 'ort' strategy.", " jogo.py | 2 +-", " 1 file changed, 1 insertion(+), 1 deletion(-)")
                    : entry("git merge dicas", "Updating " + GAME + ".." + RANGE, "Fast-forward", " jogo.py | 2 +-", " 1 file changed, 1 insertion(+), 1 deletion(-)")), "git merge", moved ? "união" : "só avançou")), moved ? "sim" : "não")));

        // Parte 2: a mesma linha muda nas duas branches.
        var tipped = pieces(true, false, DICAS);
        steps.add(step("branch-dicas", "Parte 2. De volta à branch dicas, você troca o aviso “Errou” por uma dica e faz um commit.",
            at(2, DICAS, history(moved, joined, TIP), code(true, THEIRS, DICAS), pieces(true, moved, null), tipped, List.of(TO_DICAS, commit(DICAS, TIP, true)), "git commit", "em dicas")));
        steps.add(step("branch-main", "Na main, a mesma linha muda de outro jeito: “Errou, tente outra vez”. Cada branch tem uma versão da linha 4.",
            at(2, MAIN, history(moved, WARN, TIP), code(true, OURS, MAIN), pieces(true, moved, MAIN), tipped, List.of(TO_MAIN, commit(MAIN, WARN, true)), "git commit", "em main")));
        steps.add(step("branch-conflict", "Conflito. As duas peças querem o mesmo encaixe, e o Git não escolhe por você. Ele para e pergunta. Nada foi perdido.",
            delivery(conflicted(moved, List.of(CONFLICT), "CONFLITO", "mesma linha"))));
        steps.add(step("branch-marks", "O Git escreveu as duas versões no arquivo. Entre <<<<<<< e ======= está a sua, da main. Entre ======= e >>>>>>> está a de dicas.",
            conflicted(moved, List.of(CONFLICT, UNMERGED), "duas versões", "jogo.py")));
        steps.add(step("branch-resolve", "Resolver é decidir como a linha fica, apagar as três marcas e salvar. Qual linha você deixa no jogo.py?",
            waiting(conflicted(moved, List.of(UNMERGED, entry("# linha que fica no jogo.py: " + BLANK)), "o que fica", "?"))));
        return steps;
    }

    // --- Parte 2: resolver

    private static List<BranchStep> solve(boolean moved, String line) {
        String text = line.equals(MAIN) ? OURS : line.equals(DICAS) ? THEIRS : BOTH;
        var file = code(true, text, line);
        var bench = pieces(true, moved, line);
        var tipped = pieces(true, false, DICAS);
        var open = history(moved, WARN, TIP);
        var fixed = new ArrayList<>(List.of("On branch main", "All conflicts fixed but you are still merging.", "  (use \"git commit\" to conclude merge)", ""));
        if (!line.equals(MAIN)) fixed.addAll(List.of("Changes to be committed:", "        modified:   jogo.py", ""));
        var closed = history(moved, SOLVED, null);
        return List.of(
            step("branch-edited", "O arquivo está certo e sem as marcas, mas o git status ainda mostra o conflito. Salvar não basta: falta avisar o Git.",
                result(at(2, MAIN, open, file, bench, tipped, List.of(UNMERGED), "git status", "both modified"), "não")),
            step("branch-added", line.equals(MAIN) ? "git add diz ao Git que o conflito do jogo.py está resolvido. Como você ficou com a linha da main, ele não lista nenhuma mudança."
                    : "git add diz ao Git que o conflito do jogo.py está resolvido. Falta só concluir a união.",
                at(2, MAIN, open, file, bench, tipped, List.of(ADD, new Entry("git status", fixed, false)), "git add", "resolvido")),
            step("branch-done", "git commit conclui a união. O commit novo tem dois pais: um de cada branch.",
                at(2, MAIN, history(moved, SOLVED, TIP), file, bench, tipped, List.of(ADD, CONCLUDE), "git commit", "união")),
            step("branch-end", "O trabalho já está na main, então git branch -d apaga o nome dicas. Os commits continuam no histórico.",
                at(2, MAIN, closed, file, bench, null, List.of(entry("git branch -d dicas", "Deleted branch dicas (was " + TIP + ")."), graph(moved)), "git branch -d", DICAS)));
    }

    // --- Exemplos de erro

    private static List<BranchStep> dirty() {
        var start = history(false, GAME, RANGE);
        var idea = pieces(true, false, null);
        var game = pieces(false, false, null);
        var changed = new ArrayList<>(code(false, PLAIN, BASE));
        changed.set(0, new CodeLine("numero = 9", NEW));
        var saved = new ArrayList<>(changed);
        saved.set(0, new CodeLine("numero = 9", BASE));
        var fail = failure("git switch dicas", "error: Your local changes to the following files would be overwritten by checkout:", "        jogo.py", "Please commit your changes or stash them before you switch branches.", "Aborting");
        return List.of(
            step("dirty-start", "Você está na main e trocou o número de 7 para 9, mas ainda não fez o commit.",
                at(1, MAIN, start, changed, game, idea, List.of(GitOutput.status(true, List.of(), List.of("jogo.py"), List.of())), "git status", "sem commit")),
            step("dirty-error", "O Git recusa a troca: o jogo.py de dicas apagaria a mudança que você não guardou. Seu trabalho continua na pasta.",
                at(1, MAIN, start, changed, game, idea, List.of(fail), "git switch", "recusado")),
            step("dirty-commit", "Guarde primeiro: com o commit, a mudança fica a salvo na main.",
                at(1, MAIN, history(false, NUMBER, RANGE), saved, game, idea, List.of(fail, commit(MAIN, NUMBER, true)), "git commit", "guardado")),
            step("dirty-fixed", "Agora a troca funciona. Em dicas o número ainda é 7, porque o 9 ficou guardado na main.",
                at(1, DICAS, history(false, NUMBER, RANGE), code(true, PLAIN, BASE), game, idea, List.of(commit(MAIN, NUMBER, true), TO_DICAS), "git switch", DICAS)));
    }

    private static List<BranchStep> unresolved() {
        var fail = failure("git commit -m \"Junta as dicas\"", "U\tjogo.py", "error: Committing is not possible because you have unmerged files.", "hint: Fix them up in the work tree, and then use 'git add/rm <file>'",
            "hint: as appropriate to mark resolution and make a commit.", "fatal: Exiting because of an unresolved conflict.");
        return List.of(
            step("unresolved-start", "O merge parou em um conflito, e o jogo.py está com as duas versões da linha 4.", conflicted(false, List.of(CONFLICT), "CONFLITO", "mesma linha")),
            step("unresolved-error", "O Git recusa o commit: o U ao lado do arquivo quer dizer “ainda não resolvido”.", conflicted(false, List.of(fail), "git commit", "recusado")),
            step("unresolved-fixed", "Deixe só a linha que vale, apague as marcas, use git add e repita o commit.",
                at(2, MAIN, history(false, SOLVED, TIP), code(true, BOTH, "both"), pieces(true, false, "both"), pieces(true, false, DICAS), List.of(fail, ADD, CONCLUDE), "git commit", "união")));
    }

    private static List<BranchStep> forgotten() {
        var open = history(false, WARN, TIP);
        var tipped = pieces(true, false, DICAS);
        var bench = pieces(true, false, "both");
        var clean = code(true, BOTH, "both");
        var left = new ArrayList<>(clean);
        left.add(new CodeLine(">>>>>>> dicas", MARKER));
        var fail = failure("python3 jogo.py", "  File \"/home/voce/jogo/jogo.py\", line 5", "    >>>>>>> dicas", "    ^^", "SyntaxError: invalid syntax");
        return List.of(
            step("forgotten-start", "Você combinou as duas linhas e salvou, mas esqueceu a última marca no fim do arquivo.", at(2, MAIN, open, left, bench, tipped, List.of(UNMERGED), "jogo.py", "falta uma marca")),
            step("forgotten-error", "O Python não conhece essa marca e para na linha 5. Execute o programa antes do git add: assim você descobre a tempo.",
                at(2, MAIN, open, left, bench, tipped, List.of(fail), "python3", "SyntaxError")),
            step("forgotten-fixed", "Sem a marca, o programa volta a funcionar. Aí sim, git add e git commit.",
                at(2, MAIN, history(false, SOLVED, TIP), clean, bench, tipped, List.of(fail, entry("python3 jogo.py", "De 1 a 10: 5", "Errou. Dica: menor que 10"), ADD, CONCLUDE), "git commit", "união")));
    }

    // --- Peças comuns

    /** Commits que se alcançam a partir das branches. Quem está no caminho principal da main fica na linha dela. */
    private static List<Commit> history(boolean moved, String main, String dicas) {
        var trunk = new HashSet<String>();
        for (String id = main; id != null; id = parents(moved, id).stream().findFirst().orElse(null)) trunk.add(id);
        var reached = new HashSet<String>();
        reach(moved, main, reached);
        if (dicas != null) reach(moved, dicas, reached);
        return MESSAGES.keySet().stream().filter(reached::contains).map(id -> {
            var names = new ArrayList<String>();
            if (id.equals(main)) names.add(MAIN);
            if (id.equals(dicas)) names.add(DICAS);
            return new Commit(id, MESSAGES.get(id), trunk.contains(id) ? MAIN : DICAS, parents(moved, id), names);
        }).toList();
    }

    private static void reach(boolean moved, String id, Set<String> reached) {
        if (reached.add(id)) parents(moved, id).forEach(parent -> reach(moved, parent, reached));
    }

    private static List<String> parents(boolean moved, String id) {
        return switch (id) {
            case GAME -> List.of();
            case JOIN -> List.of(READ, RANGE);
            case TIP -> List.of(RANGE);
            case WARN -> List.of(moved ? JOIN : RANGE);
            case SOLVED -> List.of(WARN, TIP);
            default -> List.of(GAME);
        };
    }

    private static Entry graph(boolean moved) {
        var lines = new ArrayList<>(List.of("*   " + SOLVED + " (HEAD -> main) " + MESSAGES.get(SOLVED), "|\\  ", "| * " + TIP + " " + MESSAGES.get(TIP), "* | " + WARN + " " + MESSAGES.get(WARN)));
        lines.addAll(moved ? List.of("* | " + JOIN + " " + MESSAGES.get(JOIN), "|\\| ", "| * " + RANGE + " " + MESSAGES.get(RANGE), "* | " + READ + " " + MESSAGES.get(READ), "|/  ") : List.of("|/  ", "* " + RANGE + " " + MESSAGES.get(RANGE)));
        lines.add("* " + GAME + " " + MESSAGES.get(GAME));
        return new Entry("git log --oneline --graph -" + (moved ? 7 : 5), lines, false);
    }

    private static Entry commit(String branch, String id, boolean replaced) {
        return entry("git commit -am \"" + MESSAGES.get(id) + "\"", "[" + branch + " " + id + "] " + MESSAGES.get(id), " 1 file changed, 1 insertion(+)" + (replaced ? ", 1 deletion(-)" : ""));
    }

    private static List<CodeLine> code(boolean range, String last, String origin) { return code(range, last, origin, false); }

    private static List<CodeLine> code(boolean range, String last, String origin, boolean fresh) {
        return List.of(new CodeLine("numero = 7", BASE), new CodeLine(range ? "palpite = int(input(\"De 1 a 10: \"))" : "palpite = int(input(\"Palpite: \"))", fresh ? DICAS : BASE), new CodeLine("if palpite != numero:", BASE), new CodeLine(last, origin));
    }

    /** O jogo e as mudanças que já estão na bancada; warning diz de onde veio o aviso novo, se houver. */
    private static List<Piece> pieces(boolean range, boolean read, String warning) {
        var all = new ArrayList<>(List.of(new Piece("jogo", BASE)));
        if (range) all.add(new Piece("1 a 10", DICAS));
        if (read) all.add(new Piece("README", MAIN));
        if (warning != null) all.add(new Piece("aviso", warning));
        return all;
    }

    private static BranchState conflicted(boolean moved, List<Entry> console, String first, String second) {
        var file = new ArrayList<>(code(true, OURS, MAIN).subList(0, 3));
        file.addAll(List.of(new CodeLine("<<<<<<< HEAD", MARKER), new CodeLine(OURS, MAIN), new CodeLine("=======", MARKER), new CodeLine(THEIRS, DICAS), new CodeLine(">>>>>>> dicas", MARKER)));
        return new BranchState(2, MAIN, history(moved, WARN, TIP), file, pieces(true, moved, MAIN), pieces(true, false, DICAS), true, workers(MAIN, "home", null), console, List.of(first, second), null, false);
    }

    private static List<Worker> workers(String you, String helper, String carry) { return List.of(new Worker("you", you, null), new Worker("helper", helper, carry)); }

    private static BranchState at(int part, String branch, List<Commit> history, List<CodeLine> file, List<Piece> main, List<Piece> dicas, List<Entry> console, String first, String second) {
        return new BranchState(part, branch, history, List.copyOf(file), main, dicas, false, workers(branch, "home", null), console, List.of(first, second), null, false);
    }

    /** No merge, quem ajuda leva a peça da bancada dicas até a main. */
    private static BranchState delivery(BranchState s) {
        return new BranchState(s.part(), s.branch(), s.history(), s.file(), s.main(), s.dicas(), s.conflict(), workers(s.branch(), "deliver", s.part() == 1 ? "1 a 10" : "aviso"), s.console(), s.display(), s.result(), s.waiting());
    }

    private static BranchState result(BranchState s, String result) { return new BranchState(s.part(), s.branch(), s.history(), s.file(), s.main(), s.dicas(), s.conflict(), s.people(), s.console(), s.display(), result, s.waiting()); }

    private static BranchState waiting(BranchState s) { return new BranchState(s.part(), s.branch(), s.history(), s.file(), s.main(), s.dicas(), s.conflict(), s.people(), s.console(), s.display(), s.result(), true); }

    private static BranchStep step(String id, String caption, BranchState state) { return new BranchStep(id, caption, state); }
}
