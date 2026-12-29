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

/**
 * Aula 1 de GitHub: o primeiro commit no estúdio de fotos, em duas partes. Na primeira o aluno escolhe o que preparar;
 * na segunda, escreve a mensagem do commit. Nenhum comando é executado: as respostas são montadas aqui, no formato do Git 2.43.
 */
@RestController
@RequestMapping("/api/git")
@Tag(name = "Módulo — GitHub")
public class GitCommitController {
    private static final String BLANK = "____", FIRST_MESSAGE = "Primeira versão do jogo", FIRST_ID = "7c1f0a2", SECOND_ID = "b4ce1d7";
    /** Na ordem em que o Git lista: maiúsculas antes. */
    private static final List<String> NAMES = List.of("README.md", "jogo.py", "senhas.txt");
    private static final List<Integer> LINES = List.of(1, 3, 1);

    @Schema(description = "NEW: o Git ainda não acompanha; STAGED: preparado; SAVED: igual ao último commit; CHANGED: mudou depois dele.")
    enum Status { NEW, STAGED, SAVED, CHANGED }

    record FirstCommitRequest(
        @Schema(description = "O que vai depois de git add.", allowableValues = {"jogo.py", "README.md", "."}, requiredMode = Schema.RequiredMode.REQUIRED) String target) {}

    record CommitRequest(
        @Schema(description = "A mesma escolha da parte 1.", allowableValues = {"jogo.py", "README.md", "."}, requiredMode = Schema.RequiredMode.REQUIRED) String target,
        @Schema(description = "Mensagem do segundo commit, de 3 a 50 caracteres.", requiredMode = Schema.RequiredMode.REQUIRED) String message) {}

    record ProjectFile(String name, Status status) {}

    record Commit(String id, String message, List<String> files) {}

    @Schema(description = "Situação ao fim da etapa. result é o que o palpite compara; flash marca a etapa em que um commit é feito.")
    record CommitState(int part, boolean repository, List<ProjectFile> files, List<Commit> history, List<Entry> console, List<String> display, List<String> active,
                       boolean flash, @Schema(types = {"string", "null"}) String result, boolean waiting) {}

    record CommitStep(String id, String caption, CommitState state) {}

    @Schema(description = "Abertura até o git add e três exemplos: commit sem add, comando fora do repositório e Git sem nome e e-mail. Não contam como aula vista.")
    record CommitPreview(List<CommitStep> opening, List<CommitStep> unstaged, List<CommitStep> outside, List<CommitStep> identity) {}

    record CommitRun(List<CommitStep> steps) {}

    @GetMapping("/commit/state")
    @Operation(summary = "Abrir a aula do primeiro commit", description = "Retorna as etapas até o git add e os exemplos de erro.")
    public CommitPreview opening() { return new CommitPreview(before(), unstaged(), outside(), identity()); }

    /** Parte 1 completa e a abertura da parte 2. Não é a rota avaliada: por isso, não cria execução nem libera o quiz. */
    @PostMapping("/commit-first/simulations")
    @Operation(summary = "Preparar arquivos e fazer o primeiro commit",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = FirstCommitRequest.class), examples = @ExampleObject(name = "Só o jogo", value = "{\"target\":\"jogo.py\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência da parte 1.", content = @Content(schema = @Schema(implementation = CommitRun.class)))
    @ApiResponse(responseCode = "400", description = "Arquivo fora das opções.", content = @Content)
    public CommitRun first(@RequestBody FirstCommitRequest request) { return new CommitRun(firstPart(target(request.target()))); }

    /** Sequência inteira: começa pelas etapas da parte 1, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/commit/simulations")
    @Operation(summary = "Escrever a mensagem do segundo commit e executar as duas partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = CommitRequest.class), examples = @ExampleObject(name = "Dois commits", value = "{\"target\":\"jogo.py\",\"message\":\"Limita os palpites\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das duas partes.", content = @Content(schema = @Schema(implementation = CommitRun.class)))
    @ApiResponse(responseCode = "400", description = "Arquivo ou mensagem não aceitos.", content = @Content)
    public CommitRun complete(@RequestBody CommitRequest request) {
        String target = target(request.target()), message = message(request.message());
        var steps = new ArrayList<>(firstPart(target));
        steps.addAll(secondPart(target, message));
        return new CommitRun(steps);
    }

    private static String target(String text) {
        if (text == null || !(text.equals("jogo.py") || text.equals("README.md") || text.equals("."))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha jogo.py, README.md ou o ponto.");
        return text;
    }

    /** Aspas, crase, $, \ e ! têm significado próprio no terminal e mudariam o comando. */
    private static String message(String text) {
        String value = text == null ? "" : text.strip();
        if (!value.matches("[\\p{L}\\p{N} .,:;()+/#?-]{3,50}") || !value.matches(".*\\p{L}.*"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use de 3 a 50 letras, números ou pontuação simples na mensagem.");
        return value;
    }

    // --- Parte 1: o primeiro commit

    private static List<CommitStep> before() {
        var files = files(Status.NEW, List.of());
        var list = new Entry("ls", List.of("README.md  jogo.py  senhas.txt"), false);
        var init = new Entry("git init", List.of("Initialized empty Git repository in /home/voce/jogo/.git/"), false);
        var status = status(files, false);
        return List.of(
            step("commit-folder", "Você tem uma pasta com três arquivos. O comando ls mostra o que há nela. Por enquanto, ninguém guarda o histórico.",
                state(1, false, files, List.of(), List.of(list), List.of("ls", "3 arquivos"), List.of())),
            step("commit-init", "git init liga o Git nesta pasta. Agora ela é um repositório: o estúdio abriu, mas ainda não há nenhuma foto.",
                state(1, true, files, List.of(), List.of(list, init), List.of("git init", "repositório criado"), List.of())),
            step("commit-status", "git status mostra a situação de cada arquivo. “Untracked” quer dizer que o Git vê o arquivo, mas ainda não o acompanha.",
                state(1, true, files, List.of(), List.of(list, init, status), List.of("git status", "3 não acompanhados"), NAMES)),
            new CommitStep("commit-blank", "git add escolhe quem sobe no palco para a próxima foto. O que você quer preparar?",
                waiting(state(1, true, files, List.of(), List.of(list, init, status, new Entry("git add " + BLANK, List.of(), false)), List.of("git add", "?"), List.of()))));
    }

    private static List<CommitStep> firstPart(String target) {
        var chosen = target.equals(".") ? NAMES : List.of(target);
        var steps = new ArrayList<>(before());
        var console = new ArrayList<>(steps.getLast().state().console().subList(0, 3));
        var staged = files(Status.STAGED, chosen);
        String count = chosen.size() == 1 ? "1 arquivo" : chosen.size() + " arquivos";
        console.add(new Entry("git add " + target, List.of(), false));
        steps.add(step("commit-add", target.equals(".") ? "O ponto quer dizer “tudo desta pasta”. Os três subiram, até senhas.txt. Cuidado: senha não deve entrar em commit."
                : target + " subiu no palco. O Git não respondeu nada, e isso é bom sinal: deu certo.",
            state(1, true, staged, List.of(), console, List.of("git add", count), chosen)));
        console.add(status(staged, false));
        steps.add(step("commit-check", "Antes da foto, confira com git status. “Changes to be committed” é a lista de quem vai sair nela.",
            state(1, true, staged, List.of(), console, List.of("git status", count + " no palco"), chosen)));
        var history = List.of(new Commit(FIRST_ID, FIRST_MESSAGE, chosen));
        console.add(new Entry("git commit -m \"" + FIRST_MESSAGE + "\"", firstOutput(chosen), false));
        steps.add(step("commit-photo", "Clique! O commit guarda uma foto de quem estava no palco, com a mensagem e um código: " + FIRST_ID + ".",
            flash(state(1, true, staged, history, console, List.of("git commit", FIRST_ID), chosen), "" + chosen.size())));
        var saved = files(Status.SAVED, chosen);
        console.add(status(saved, true));
        steps.add(step("commit-rest", target.equals(".") ? "Todos voltaram para a pasta, e a foto ficou no histórico. “Working tree clean”: nada mudou desde o commit."
                : "Os arquivos continuam na pasta, e a foto ficou no histórico. Quem não subiu no palco segue sem acompanhamento.",
            state(1, true, saved, history, console, List.of("git status", target.equals(".") ? "tudo guardado" : "2 de fora"), List.of())));

        String edited = edited(target);
        var changed = files(chosen, edited, Status.CHANGED);
        steps.add(step("commit-edit", "Parte 2. Você abriu " + edited + ", acrescentou uma linha e salvou. O arquivo mudou, mas a foto do histórico continua como era.",
            state(2, true, changed, history, List.of(), List.of(edited, "mudou"), List.of(edited))));
        var next = new ArrayList<>(List.of(status(changed, true)));
        steps.add(step("commit-changed", "O Git percebeu a mudança: “modified”. Ela ainda não está preparada.",
            state(2, true, changed, history, next, List.of("git status", "1 mudou"), List.of(edited))));
        var again = files(chosen, edited, Status.STAGED);
        next.add(new Entry("git add " + edited, List.of(), false));
        steps.add(step("commit-restage", "Toda mudança nova passa pelo palco de novo. Por isso, outro git add.",
            state(2, true, again, history, next, List.of("git add", edited), List.of(edited))));
        next.add(new Entry("git commit -m \"" + BLANK + "\"", List.of(), false));
        steps.add(new CommitStep("commit-message", "Escreva uma mensagem que explique a mudança. E a primeira foto, o que acontece com ela?",
            waiting(state(2, true, again, history, next, List.of("git commit", "?"), List.of(edited)))));
        return steps;
    }

    private static List<String> firstOutput(List<String> chosen) {
        int lines = chosen.stream().mapToInt(name -> LINES.get(NAMES.indexOf(name))).sum();
        var output = new ArrayList<>(List.of("[main (root-commit) " + FIRST_ID + "] " + FIRST_MESSAGE,
            " " + chosen.size() + (chosen.size() == 1 ? " file" : " files") + " changed, " + lines + (lines == 1 ? " insertion(+)" : " insertions(+)")));
        for (String name : chosen) output.add(" create mode 100644 " + name);
        return output;
    }

    /** Só faz sentido mudar um arquivo que o Git já acompanha. */
    private static String edited(String target) { return target.equals("README.md") ? target : "jogo.py"; }

    // --- Parte 2: a segunda foto

    private static List<CommitStep> secondPart(String target, String message) {
        var chosen = target.equals(".") ? NAMES : List.of(target);
        String edited = edited(target);
        var console = new ArrayList<>(firstPart(target).getLast().state().console().subList(0, 2));
        var history = List.of(new Commit(FIRST_ID, FIRST_MESSAGE, chosen), new Commit(SECOND_ID, message, List.of(edited)));
        console.add(new Entry("git commit -m \"" + message + "\"", List.of("[main " + SECOND_ID + "] " + message, " 1 file changed, 1 insertion(+)"), false));
        var second = step("commit-second", "Outra foto, com outro código. “1 insertion” é a linha que você acrescentou.",
            flash(state(2, true, files(chosen, edited, Status.STAGED), history, console, List.of("git commit", SECOND_ID), List.of(edited)), null));
        console.add(new Entry("git log --oneline", List.of(SECOND_ID + " (HEAD -> main) " + message, FIRST_ID + " " + FIRST_MESSAGE), false));
        var log = state(2, true, files(Status.SAVED, chosen), history, console, List.of("git log", "2 commits"), List.of());
        return List.of(second, step("commit-log", "git log mostra o histórico, do mais novo para o mais antigo. As duas fotos continuam lá, e você pode voltar a qualquer uma.",
            new CommitState(log.part(), log.repository(), log.files(), log.history(), log.console(), log.display(), log.active(), false, "continua guardada", false)));
    }

    // --- Exemplos de erro

    private static List<CommitStep> unstaged() {
        var files = files(Status.NEW, List.of());
        var chosen = List.of("jogo.py");
        String commit = "git commit -m \"" + FIRST_MESSAGE + "\"";
        var output = new ArrayList<>(status(files, false).output());
        output.set(2, "Initial commit"); // no commit, o Git troca "No commits yet" por esta linha
        var fail = new Entry(commit, output, true);
        return List.of(
            step("unstaged-start", "O repositório já existe, mas o palco está vazio: ninguém usou git add.",
                state(1, true, files, List.of(), List.of(), List.of("palco", "vazio"), List.of())),
            step("unstaged-error", "Sem ninguém no palco, não há foto. A última linha explica: nada foi adicionado ao commit.",
                state(1, true, files, List.of(), List.of(fail), List.of("git commit", "nada preparado"), List.of())),
            step("unstaged-fixed", "Primeiro git add, depois git commit.",
                flash(state(1, true, files(Status.STAGED, chosen), List.of(new Commit(FIRST_ID, FIRST_MESSAGE, chosen)),
                    List.of(fail, new Entry("git add jogo.py", List.of(), false), new Entry(commit, firstOutput(chosen), false)), List.of("git commit", FIRST_ID), chosen), null)));
    }

    private static List<CommitStep> outside() {
        var files = files(Status.NEW, List.of());
        var fail = new Entry("git status", List.of("fatal: not a git repository (or any of the parent directories): .git"), true);
        return List.of(
            step("outside-start", "Você abriu o terminal em uma pasta comum, sem git init.",
                state(1, false, files, List.of(), List.of(new Entry("ls", List.of("README.md  jogo.py  senhas.txt"), false)), List.of("pasta", "comum"), List.of())),
            step("outside-error", "O Git avisa que esta pasta não é um repositório. Pode faltar o git init, ou você pode estar na pasta errada.",
                state(1, false, files, List.of(), List.of(fail), List.of("git status", "não é repositório"), List.of())),
            step("outside-fixed", "Entre na pasta certa com cd ou, se o projeto é novo, use git init.",
                state(1, true, files, List.of(), List.of(fail, new Entry("git init", List.of("Initialized empty Git repository in /home/voce/jogo/.git/"), false), status(files, false)), List.of("git status", "funcionou"), List.of())));
    }

    private static List<CommitStep> identity() {
        var chosen = List.of("jogo.py");
        var staged = files(Status.STAGED, chosen);
        var add = new Entry("git add jogo.py", List.of(), false);
        String commit = "git commit -m \"" + FIRST_MESSAGE + "\"";
        var fail = new Entry(commit, List.of("Author identity unknown", "", "*** Please tell me who you are.", "", "Run", "",
            "  git config --global user.email \"you@example.com\"", "  git config --global user.name \"Your Name\"", "",
            "to set your account's default identity.", "Omit --global to set the identity only in this repository.", "",
            "fatal: unable to auto-detect email address (got 'voce@computador.(none)')"), true);
        return List.of(
            step("identity-start", "O Git foi instalado agora. O arquivo está no palco, mas falta uma apresentação.",
                state(1, true, staged, List.of(), List.of(add), List.of("palco", "1 arquivo"), chosen)),
            step("identity-error", "Todo commit guarda quem o fez. O Git ainda não sabe seu nome nem seu e-mail, e mostra os comandos para informar.",
                state(1, true, staged, List.of(), List.of(add, fail), List.of("git commit", "quem é você?"), List.of())),
            step("identity-fixed", "Informe o nome e o e-mail uma vez por computador. Use o mesmo e-mail da sua conta do GitHub.",
                flash(state(1, true, staged, List.of(new Commit(FIRST_ID, FIRST_MESSAGE, chosen)),
                    List.of(new Entry("git config --global user.name \"Seu Nome\"", List.of(), false), new Entry("git config --global user.email \"voce@exemplo.com\"", List.of(), false),
                        new Entry(commit, firstOutput(chosen), false)), List.of("git commit", FIRST_ID), chosen), null)));
    }

    // --- Peças comuns

    private static List<ProjectFile> files(Status status, List<String> chosen) {
        return NAMES.stream().map(name -> new ProjectFile(name, chosen.contains(name) ? status : Status.NEW)).toList();
    }

    /** Um arquivo em outra situação; os demais do primeiro commit continuam guardados. */
    private static List<ProjectFile> files(List<String> chosen, String edited, Status status) {
        return files(Status.SAVED, chosen).stream().map(f -> f.name().equals(edited) ? new ProjectFile(edited, status) : f).toList();
    }

    /** Resposta do git status para a situação dos arquivos; committed diz se já existe algum commit. */
    private static Entry status(List<ProjectFile> files, boolean committed) {
        return GitOutput.status(committed, names(files, Status.STAGED), names(files, Status.CHANGED), names(files, Status.NEW));
    }

    private static List<String> names(List<ProjectFile> files, Status status) { return files.stream().filter(f -> f.status() == status).map(ProjectFile::name).toList(); }

    private static CommitState state(int part, boolean repository, List<ProjectFile> files, List<Commit> history, List<Entry> console, List<String> display, List<String> active) {
        return new CommitState(part, repository, files, history, List.copyOf(console), display, active, false, null, false);
    }

    private static CommitState waiting(CommitState s) { return new CommitState(s.part(), s.repository(), s.files(), s.history(), s.console(), s.display(), s.active(), false, null, true); }

    private static CommitState flash(CommitState s, String result) { return new CommitState(s.part(), s.repository(), s.files(), s.history(), s.console(), s.display(), s.active(), true, result, false); }

    private static CommitStep step(String id, String caption, CommitState state) { return new CommitStep(id, caption, state); }
}
