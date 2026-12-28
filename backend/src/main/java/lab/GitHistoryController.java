package lab;

import java.util.ArrayList;
import java.util.List;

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
 * Aula 2 de GitHub: comparar, descartar, ignorar e desfazer no arquivo de fotos. Na primeira parte o aluno escolhe a linha do
 * .gitignore; na segunda, o commit que será desfeito. Nenhum comando é executado: as respostas seguem o formato do Git 2.43.
 */
@RestController
@RequestMapping("/api/git")
@Tag(name = "Módulo — GitHub")
public class GitHistoryController {
    private static final String BLANK = "____", GAME = "jogo.py", NOTES = "notas.txt", SECRET = "senhas.txt", LIST = ".gitignore";
    private static final String FIRST_ID = "7c1f0a2", LIMIT_ID = "b4ce1d7", IGNORE_ID = "e25a9c3", REVERT_ID = "9d0c4f8", CLEAN_ID = "3a7e5b1";
    private static final String FIRST = "Primeira versão do jogo", LIMIT = "Limita os palpites", IGNORE = "Ignora as senhas";
    private static final String HINT = "Escolha senhas.txt, *.txt ou *.py.";
    private static final List<String> CODE = List.of("numero = 7", "palpite = int(input(\"Palpite: \"))", "print(palpite == numero)", "limite = 10");
    private static final List<SavedPhoto> TWO = List.of(new SavedPhoto(FIRST_ID, FIRST), new SavedPhoto(LIMIT_ID, LIMIT));
    private static final Entry RESTORE = entry("git restore " + GAME);

    @Schema(description = "NEW: o Git ainda não acompanha; SAVED: igual ao último commit; CHANGED: mudou depois dele; IGNORED: fora da lista do Git, mas ainda na pasta.")
    enum FileStatus { NEW, SAVED, CHANGED, IGNORED }

    record IgnoreRequest(
        @Schema(description = "Linha escrita no .gitignore.", allowableValues = {"senhas.txt", "*.txt", "*.py"}, requiredMode = Schema.RequiredMode.REQUIRED) String pattern) {}

    record HistoryRequest(
        @Schema(description = "A mesma escolha da parte 1.", allowableValues = {"senhas.txt", "*.txt", "*.py"}, requiredMode = Schema.RequiredMode.REQUIRED) String pattern,
        @Schema(description = "Commit que o git revert desfaz.", allowableValues = {LIMIT_ID, IGNORE_ID}, requiredMode = Schema.RequiredMode.REQUIRED) String commit) {}

    record FolderFile(String name, FileStatus status) {}

    record SavedPhoto(String id, String message) {}

    @Schema(description = "A mesma linha nas duas versões; null quando ela não existe em uma delas.")
    record ComparedLine(@Schema(types = {"string", "null"}) String before, @Schema(types = {"string", "null"}) String after) {}

    record Comparison(String file, List<ComparedLine> lines) {}

    @Schema(description = "Situação ao fim da etapa. ignore é o conteúdo do .gitignore; result é o que o palpite compara; flash marca a etapa em que um commit é feito.")
    record HistoryState(int part, List<FolderFile> files, List<String> ignore, List<SavedPhoto> history, @Schema(types = {"object", "null"}) Comparison compare, List<Entry> console,
                        List<String> display, List<String> active, boolean flash, @Schema(types = {"string", "null"}) String result, boolean waiting) {}

    record HistoryStep(String id, String caption, HistoryState state) {}

    @Schema(description = "Abertura até a linha do .gitignore e três exemplos: nome errado, mudança não guardada e .gitignore criado tarde. Não contam como aula vista.")
    record HistoryPreview(List<HistoryStep> opening, List<HistoryStep> misspelled, List<HistoryStep> unsaved, List<HistoryStep> late) {}

    record HistoryRun(List<HistoryStep> steps) {}

    @GetMapping("/history/state")
    @Operation(summary = "Abrir a aula de histórico e desfazer", description = "Retorna as etapas até a linha do .gitignore e os exemplos de erro.")
    public HistoryPreview opening() { return new HistoryPreview(before(), misspelled(), unsaved(), late()); }

    /** Parte 1 completa e a abertura da parte 2. Não é a rota avaliada: por isso, não cria execução nem libera o quiz. */
    @PostMapping("/history-ignore/simulations")
    @Operation(summary = "Escrever o .gitignore e guardá-lo em um commit",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = IgnoreRequest.class), examples = @ExampleObject(name = "Só a senha", value = "{\"pattern\":\"senhas.txt\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência da parte 1.", content = @Content(schema = @Schema(implementation = HistoryRun.class)))
    @ApiResponse(responseCode = "400", description = "Linha fora das opções.", content = @Content)
    public HistoryRun first(@RequestBody IgnoreRequest request) { return new HistoryRun(firstPart(pattern(request.pattern()))); }

    /** Sequência inteira: começa pelas etapas da parte 1, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/history/simulations")
    @Operation(summary = "Desfazer um commit e executar as duas partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = HistoryRequest.class), examples = @ExampleObject(name = "Desfazer o limite", value = "{\"pattern\":\"senhas.txt\",\"commit\":\"b4ce1d7\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das duas partes.", content = @Content(schema = @Schema(implementation = HistoryRun.class)))
    @ApiResponse(responseCode = "400", description = "Linha ou commit fora das opções.", content = @Content)
    public HistoryRun complete(@RequestBody HistoryRequest request) {
        String pattern = pattern(request.pattern()), commit = request.commit();
        if (!LIMIT_ID.equals(commit) && !IGNORE_ID.equals(commit)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha um dos dois commits.");
        var steps = new ArrayList<>(firstPart(pattern));
        steps.addAll(secondPart(kept(pattern), commit.equals(LIMIT_ID)));
        return new HistoryRun(steps);
    }

    private static String pattern(String text) {
        if (text == null || !(text.equals(SECRET) || text.equals("*.txt") || text.equals("*.py"))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, HINT);
        return text;
    }

    /** O padrão que vai para o commit: *.py não esconde a senha, e a aula o troca antes. */
    private static String kept(String pattern) { return pattern.equals("*.py") ? SECRET : pattern; }

    // --- Parte 1: comparar, descartar e ignorar

    private static List<HistoryStep> before() {
        var clean = files(FileStatus.SAVED, null);
        var changed = files(FileStatus.CHANGED, null);
        var log = entry("git log --oneline", LIMIT_ID + " (HEAD -> main) " + LIMIT, FIRST_ID + " " + FIRST);
        var status = status(clean, false);
        return List.of(
            step("history-log", "O jogo da aula passada já tem dois commits. Cada um é uma foto guardada na parede.",
                state(1, clean, List.of(), TWO, List.of(log), List.of("git log", "2 commits"), List.of())),
            step("history-edit", "Sem querer, você mudou o número secreto de " + GAME + " e salvou. O que exatamente mudou?",
                state(1, changed, List.of(), TWO, List.of(log), List.of(GAME, "mudou"), List.of(GAME))),
            step("history-diff", "git diff compara a pasta com a última foto. A linha com - é a antiga, e a linha com + é a nova.",
                compare(state(1, changed, List.of(), TWO, List.of(diff()), List.of("git diff", "1 linha mudou"), List.of(GAME)), mistake())),
            step("history-restore", "git restore traz de volta a versão guardada. Cuidado: a mudança descartada não volta, porque nunca entrou em um commit.",
                state(1, clean, List.of(), TWO, List.of(diff(), RESTORE), List.of("git restore", "desfeito"), List.of(GAME))),
            step("history-status", "Sobraram dois arquivos que o Git não acompanha. Um deles tem senhas: um git add . distraído o levaria junto.",
                state(1, clean, List.of(), TWO, List.of(RESTORE, status), List.of("git status", "2 não acompanhados"), List.of(NOTES, SECRET))),
            new HistoryStep("history-blank", "O arquivo .gitignore lista o que o Git deve deixar de fora. Que linha você quer escrever nele?",
                waiting(state(1, clean, List.of(), TWO, List.of(RESTORE, status, write(BLANK)), List.of(LIST, "?"), List.of()))));
    }

    private static List<HistoryStep> firstPart(String pattern) {
        var steps = new ArrayList<>(before());
        boolean useless = pattern.equals("*.py");
        var ignored = files(FileStatus.SAVED, pattern);
        long hidden = ignored.stream().filter(f -> f.status() == FileStatus.IGNORED).count();
        var console = new ArrayList<>(List.of(write(pattern), status(ignored, true)));
        steps.add(step("history-ignore", useless ? "Nenhum arquivo novo sumiu. *.py quer dizer “tudo que termina em .py”, mas " + GAME + " já é acompanhado, e o .gitignore não vale para ele."
                : hidden == 2 ? "*.txt quer dizer “tudo que termina em .txt”. Os dois saíram da lista do Git, mas continuam na sua pasta."
                : SECRET + " saiu da lista do Git, mas continua na sua pasta. notas.txt ainda aparece.",
            result(state(1, ignored, List.of(pattern), TWO, console, List.of(LIST, pattern), useless ? List.of(GAME) : List.of(SECRET)), hidden == 0 ? "nenhum" : hidden == 1 ? "1 arquivo" : hidden + " arquivos")));
        String kept = kept(pattern);
        var files = files(FileStatus.SAVED, kept);
        if (useless) {
            console = new ArrayList<>(List.of(write(kept), status(files, true)));
            steps.add(step("history-correct", "A senha ainda estava à vista. Com a linha " + SECRET + ", ela sai da lista do Git.",
                state(1, files, List.of(kept), TWO, console, List.of(LIST, kept), List.of(SECRET))));
        }
        var three = photos(new SavedPhoto(IGNORE_ID, IGNORE));
        console.add(entry("git add " + LIST));
        console.add(entry("git commit -m \"" + IGNORE + "\"", "[main " + IGNORE_ID + "] " + IGNORE, " 1 file changed, 1 insertion(+)", " create mode 100644 " + LIST));
        steps.add(step("history-keep", "O .gitignore entra em um commit como qualquer arquivo. Assim, quem baixar o projeto recebe a mesma lista.",
            flash(state(1, files, List.of(kept), three, console, List.of("git commit", IGNORE_ID), List.of()))));

        var log = entry("git log --oneline", IGNORE_ID + " (HEAD -> main) " + IGNORE, LIMIT_ID + " " + LIMIT, FIRST_ID + " " + FIRST);
        steps.add(step("history-list", "Parte 2. Agora são três fotos. E se um commit antigo foi uma má ideia? O git restore não resolve: a mudança já está no histórico.",
            state(2, files, List.of(kept), three, List.of(log), List.of("git log", "3 commits"), List.of())));
        steps.add(new HistoryStep("history-choose", "git revert desfaz um commit pelo código dele. Qual você quer desfazer? E quantas fotos vão ficar na parede?",
            waiting(state(2, files, List.of(kept), three, List.of(log, entry("git revert --no-edit " + BLANK)), List.of("git revert", "?"), List.of()))));
        return steps;
    }

    // --- Parte 2: desfazer sem apagar

    private static List<HistoryStep> secondPart(String kept, boolean limit) {
        String title = limit ? LIMIT : IGNORE, id = limit ? LIMIT_ID : IGNORE_ID;
        var ignore = limit ? List.of(kept) : List.<String>of();
        var files = files(FileStatus.SAVED, limit ? kept : null);
        var four = photos(new SavedPhoto(IGNORE_ID, IGNORE), new SavedPhoto(REVERT_ID, "Revert \"" + title + "\""));
        var output = new ArrayList<>(List.of("[main " + REVERT_ID + "] Revert \"" + title + "\"", " Date: Mon Dec 28 19:35:05 2026 -0300", " 1 file changed, 1 deletion(-)"));
        if (!limit) output.add(" delete mode 100644 " + LIST);
        var log = firstPart(kept).getLast().state().console().getFirst();
        var console = new ArrayList<>(List.of(log, new Entry("git revert --no-edit " + id, output, false)));
        var removed = limit ? new Comparison(GAME, CODE.stream().map(line -> new ComparedLine(line, line.equals("limite = 10") ? null : line)).toList())
            : new Comparison(LIST, List.of(new ComparedLine(kept, null)));
        var revert = step("history-revert", limit ? "Clique! O Git tirou uma foto nova, sem a linha do limite. A foto antiga continua na parede."
                : "Clique! O Git tirou uma foto nova, sem o .gitignore. A foto antiga continua na parede.",
            compare(flash(state(2, files, ignore, four, console, List.of("git revert", REVERT_ID), limit ? List.of(GAME) : List.of())), removed));
        console.add(status(files, false));
        var after = step("history-after", limit ? "Só a mudança do limite foi desfeita. A lista do .gitignore, feita depois dela, continua valendo."
                : "Sem o .gitignore, a senha voltou para a lista do git status. Desfazer também tem consequências.",
            state(2, files, ignore, four, console, List.of("git status", limit ? "senha protegida" : "senha à vista"), limit ? List.of() : List.of(NOTES, SECRET)));
        console.add(entry("git log --oneline", REVERT_ID + " (HEAD -> main) Revert \"" + title + "\"", IGNORE_ID + " " + IGNORE, LIMIT_ID + " " + LIMIT, FIRST_ID + " " + FIRST));
        return List.of(revert, after, step("history-end", "São quatro fotos: git revert acrescenta, nunca apaga. Por isso ele é seguro até para commits que a equipe já recebeu.",
            result(state(2, files, ignore, four, console, List.of("git log", "4 commits"), List.of()), "4 fotos")));
    }

    // --- Exemplos de erro

    private static List<HistoryStep> misspelled() {
        var changed = files(FileStatus.CHANGED, null);
        var fail = failure("git restore jogos.py", "error: pathspec 'jogos.py' did not match any file(s) known to git");
        return List.of(
            step("misspelled-start", "O arquivo mudou sem querer, e você quer descartar a mudança.",
                compare(state(1, changed, List.of(), TWO, List.of(diff()), List.of(GAME, "mudou"), List.of(GAME)), mistake())),
            step("misspelled-error", "O Git não conhece jogos.py. Um s a mais já basta: o nome precisa ser igual ao do git status.",
                state(1, changed, List.of(), TWO, List.of(fail), List.of("git restore", "não encontrado"), List.of())),
            step("misspelled-fixed", "Com o nome certo, a versão guardada volta. A falta de resposta é bom sinal.",
                state(1, files(FileStatus.SAVED, null), List.of(), TWO, List.of(fail, RESTORE), List.of("git restore", "desfeito"), List.of(GAME))));
    }

    private static List<HistoryStep> unsaved() {
        var changed = files(FileStatus.CHANGED, null);
        String command = "git revert --no-edit " + LIMIT_ID;
        var fail = failure(command, "error: Your local changes to the following files would be overwritten by merge:", "        " + GAME,
            "Please commit your changes or stash them before you merge.", "Aborting", "fatal: revert failed");
        String message = "Revert \"" + LIMIT + "\"";
        return List.of(
            step("unsaved-start", GAME + " tem uma mudança que ainda não entrou em nenhum commit.",
                state(1, changed, List.of(), TWO, List.of(status(changed, false)), List.of(GAME, "mudou"), List.of(GAME))),
            step("unsaved-error", "O revert mexeria no mesmo arquivo e apagaria sua mudança. O Git para e protege seu trabalho.",
                state(1, changed, List.of(), TWO, List.of(fail), List.of("git revert", "interrompido"), List.of(GAME))),
            step("unsaved-fixed", "Primeiro, resolva a mudança: guarde em um commit ou descarte com git restore. Depois, repita o git revert.",
                flash(state(1, files(FileStatus.SAVED, null), List.of(), photos(new SavedPhoto(REVERT_ID, message)),
                    List.of(fail, RESTORE, entry(command, "[main " + REVERT_ID + "] " + message, " Date: Mon Dec 28 19:35:05 2026 -0300", " 1 file changed, 1 deletion(-)")), List.of("git revert", REVERT_ID), List.of(GAME)))));
    }

    /** Aqui o Git não reclama: o engano é achar que o .gitignore esconde o que já está no histórico. */
    private static List<HistoryStep> late() {
        var before = List.of(new FolderFile(GAME, FileStatus.SAVED), new FolderFile(NOTES, FileStatus.NEW), new FolderFile(SECRET, FileStatus.SAVED));
        var after = List.of(before.get(0), before.get(1), new FolderFile(SECRET, FileStatus.CHANGED));
        var photo = List.of(new SavedPhoto(FIRST_ID, FIRST));
        String message = "Para de guardar a senha";
        return List.of(
            step("late-start", "Um git add . levou " + SECRET + " para o primeiro commit. Só depois você lembrou do .gitignore.",
                state(1, before, List.of(), photo, List.of(entry("git add ."), entry("git commit -m \"" + FIRST + "\"", "[main (root-commit) " + FIRST_ID + "] " + FIRST, " 2 files changed, 4 insertions(+)", " create mode 100644 " + GAME, " create mode 100644 " + SECRET)), List.of("git commit", "senha na foto"), List.of(SECRET))),
            step("late-error", "A senha está no .gitignore, mas o Git ainda mostra as mudanças dela: a lista só vale para arquivos que ele não acompanha.",
                state(1, after, List.of(SECRET), photo, List.of(write(SECRET), GitOutput.status(true, List.of(), List.of(SECRET), List.of(LIST, NOTES))), List.of(LIST, "tarde demais"), List.of(SECRET))),
            step("late-fixed", "git rm --cached tira o arquivo dos próximos commits, e ele continua na pasta. Mas a foto antiga ainda tem a senha: troque a senha.",
                flash(state(1, files(FileStatus.SAVED, SECRET), List.of(SECRET), List.of(photo.getFirst(), new SavedPhoto(CLEAN_ID, message)),
                    List.of(entry("git rm --cached " + SECRET, "rm '" + SECRET + "'"), entry("git add " + LIST), entry("git commit -m \"" + message + "\"", "[main " + CLEAN_ID + "] " + message, " 2 files changed, 1 insertion(+), 1 deletion(-)", " create mode 100644 " + LIST, " delete mode 100644 " + SECRET)),
                    List.of("git commit", CLEAN_ID), List.of(SECRET)))));
    }

    // --- Peças comuns

    /** jogo.py na situação indicada; os outros dois são novos ou, se o padrão os alcança, ignorados. */
    private static List<FolderFile> files(FileStatus game, String pattern) {
        boolean all = "*.txt".equals(pattern);
        return List.of(new FolderFile(GAME, game), new FolderFile(NOTES, all ? FileStatus.IGNORED : FileStatus.NEW), new FolderFile(SECRET, all || SECRET.equals(pattern) ? FileStatus.IGNORED : FileStatus.NEW));
    }

    /** fresh diz se o .gitignore acabou de ser criado e, por isso, também aparece como novo; o Git o lista primeiro. */
    private static Entry status(List<FolderFile> files, boolean fresh) {
        var untracked = new ArrayList<String>();
        if (fresh) untracked.add(LIST);
        untracked.addAll(names(files, FileStatus.NEW));
        return GitOutput.status(true, List.of(), names(files, FileStatus.CHANGED), untracked);
    }

    private static List<String> names(List<FolderFile> files, FileStatus status) { return files.stream().filter(f -> f.status() == status).map(FolderFile::name).toList(); }

    private static List<SavedPhoto> photos(SavedPhoto... more) {
        var list = new ArrayList<>(TWO);
        list.addAll(List.of(more));
        return list;
    }

    private static Entry write(String pattern) { return entry("echo \"" + pattern + "\" > " + LIST); }

    private static Entry diff() {
        return entry("git diff", "diff --git a/jogo.py b/jogo.py", "index 31382f1..743a2f3 100644", "--- a/jogo.py", "+++ b/jogo.py", "@@ -1,4 +1,4 @@",
            "-numero = 7", "+numero = 70", " " + CODE.get(1), " " + CODE.get(2), " " + CODE.get(3));
    }

    private static Comparison mistake() { return new Comparison(GAME, CODE.stream().map(line -> new ComparedLine(line, line.equals("numero = 7") ? "numero = 70" : line)).toList()); }

    private static HistoryState state(int part, List<FolderFile> files, List<String> ignore, List<SavedPhoto> history, List<Entry> console, List<String> display, List<String> active) {
        return new HistoryState(part, files, ignore, history, null, List.copyOf(console), display, active, false, null, false);
    }

    private static HistoryState compare(HistoryState s, Comparison compare) { return new HistoryState(s.part(), s.files(), s.ignore(), s.history(), compare, s.console(), s.display(), s.active(), s.flash(), s.result(), s.waiting()); }

    private static HistoryState flash(HistoryState s) { return new HistoryState(s.part(), s.files(), s.ignore(), s.history(), s.compare(), s.console(), s.display(), s.active(), true, s.result(), s.waiting()); }

    private static HistoryState result(HistoryState s, String result) { return new HistoryState(s.part(), s.files(), s.ignore(), s.history(), s.compare(), s.console(), s.display(), s.active(), s.flash(), result, s.waiting()); }

    private static HistoryState waiting(HistoryState s) { return new HistoryState(s.part(), s.files(), s.ignore(), s.history(), s.compare(), s.console(), s.display(), s.active(), s.flash(), s.result(), true); }

    private static HistoryStep step(String id, String caption, HistoryState state) { return new HistoryStep(id, caption, state); }
}
