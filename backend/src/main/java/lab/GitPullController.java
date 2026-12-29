package lab;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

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
 * Aula 5 de GitHub: issue, pull request, revisão e merge na Sala de revisão. Na primeira parte o aluno escolhe a descrição do
 * pull request; na segunda, por onde enviar a correção pedida. Nada é enviado ao GitHub: a página é uma simulação, e as
 * respostas do terminal seguem o formato do Git 2.43.
 */
@RestController
@RequestMapping("/api/git")
@Tag(name = "Módulo — GitHub")
public class GitPullController {
    private static final String BLANK = "____", MAIN = "main", WORK = "tentativas", OTHER = "tentativas-2";
    private static final String PAGE = "https://github.com/seu-usuario/jogo", URL = PAGE + ".git";
    private static final String BASE = "a91d3c5", COUNT = "5be27f0", ZERO = "e03c8d1", MERGED = "7ac419e", JOIN = "91fe5a2", THANKS = "2d8f6b3";
    private static final PullCommit FIRST = new PullCommit(COUNT, "Conta as tentativas"), SECOND = new PullCommit(ZERO, "Começa a contagem do zero");
    private static final Map<String, String> DESCRIPTIONS = Map.of("closes", "Closes #1", "mentions", "Ajuda na tarefa #1", "none", "Atualiza o jogo");
    private static final List<String> GAME = List.of("jogo"), GAME_AND_COUNTER = List.of("jogo", "contador");

    private static final Entry CREATE = entry("git switch -c " + WORK, "Switched to a new branch '" + WORK + "'");
    private static final Entry COMMIT = entry("git commit -am \"" + FIRST.message() + "\"", "[" + WORK + " " + COUNT + "] " + FIRST.message(), " 1 file changed, 3 insertions(+)");
    private static final Entry PUSH = entry("git push -u origin " + WORK, "remote: ", "remote: Create a pull request for '" + WORK + "' on GitHub by visiting:", "remote:      " + PAGE + "/pull/new/" + WORK, "remote: ",
        "To " + URL, " * [new branch]      " + WORK + " -> " + WORK, "branch '" + WORK + "' set up to track 'origin/" + WORK + "'.");
    private static final Entry TO_MAIN = entry("git switch main", "Switched to branch 'main'", "Your branch is up to date with 'origin/main'.");
    private static final Entry PULL = entry("git pull", "From " + PAGE, "   " + BASE + ".." + MERGED + "  main       -> origin/main", "Updating " + BASE + ".." + MERGED, "Fast-forward", " jogo.py | 3 +++", " 1 file changed, 3 insertions(+)");

    record OpenRequest(
        @Schema(description = "Descrição do pull request: closes, Closes #1; mentions, Ajuda na tarefa #1; none, Atualiza o jogo.", allowableValues = {"closes", "mentions", "none"}, requiredMode = Schema.RequiredMode.REQUIRED) String description) {}

    record PullRequest(
        @Schema(description = "A mesma escolha da parte 1.", allowableValues = {"closes", "mentions", "none"}, requiredMode = Schema.RequiredMode.REQUIRED) String description,
        @Schema(description = "Por onde vai a correção: same, a mesma branch; new, outra branch e outro pull request.", allowableValues = {"same", "new"}, requiredMode = Schema.RequiredMode.REQUIRED) String fix) {}

    record Issue(int number, String title, boolean open) {}

    @Schema(name = "PullRequestCommit")
    record PullCommit(String id, String message) {}

    @Schema(description = "Uma linha de Files changed. note marca a linha comentada na revisão.")
    record DiffLine(String text, @Schema(allowableValues = {"same", "add", "del"}) String kind, boolean note) {}

    @Schema(description = "Um item da conversa. who: you ou helper.")
    record Talk(@Schema(allowableValues = {"you", "helper"}) String who, @Schema(allowableValues = {"open", "changes", "commit", "approve", "merge"}) String kind, String text) {}

    record PullPage(int number, String title, String description, String from, @Schema(allowableValues = {"open", "changes", "approved", "conflict", "merged"}) String status,
                    List<PullCommit> commits, List<DiffLine> diff, List<Talk> talk) {}

    @Schema(description = "Onde a pessoa está: desk, table ou wall para you; home ou review para helper. carry é o que ela leva no caminho.")
    record Reviewer(String person, String place, @Schema(types = {"string", "null"}) String carry) {}

    @Schema(description = "Situação ao fim da etapa. column é a coluna da tarefa no quadro; main, o que já está na main do GitHub; pull é null até o pull request ser aberto; notice, um aviso da página; result é o que o palpite compara.")
    record PullState(int part, String branch, Issue issue, @Schema(allowableValues = {"open", "review", "approved", "merged"}) String column, List<String> main, PullPage pull, @Schema(types = {"string", "null"}) String notice,
                     List<Reviewer> people, @Schema(types = {"string", "null"}, allowableValues = {"FRIEND"}) String owner, List<Entry> console, List<String> display, @Schema(types = {"string", "null"}) String result, boolean waiting) {
        PullState result(String value) { return new PullState(part, branch, issue, column, main, pull, notice, people, owner, console, display, value, waiting); }
        PullState asking() { return new PullState(part, branch, issue, column, main, pull, notice, people, owner, console, display, result, true); }
        PullState notice(String text) { return new PullState(part, branch, issue, column, main, pull, text, people, owner, console, display, result, waiting); }
        PullState friend() { return new PullState(part, branch, issue, column, main, pull, notice, people, "FRIEND", console, display, result, waiting); }
    }

    record PullStep(String id, String caption, PullState state) {}

    @Schema(description = "opening vai até a escolha da descrição. Os três exemplos de erro são: commit direto na main, pull request com conflito e main atrasada. Nada disso conta como aula vista.")
    record PullPreview(List<PullStep> opening, List<PullStep> direct, List<PullStep> blocked, List<PullStep> stale) {}

    record PullRun(List<PullStep> steps) {}

    @GetMapping("/pull/state")
    @Operation(summary = "Abrir a aula de pull request", description = "Retorna as etapas até a escolha da descrição e os exemplos de erro.")
    public PullPreview opening() { return new PullPreview(before(), direct(), blocked(), stale()); }

    /** Abre o pull request e vai até o pedido de mudança. Não é a rota avaliada: por isso, não cria execução nem libera o quiz. */
    @PostMapping("/pull-open/simulations")
    @Operation(summary = "Abrir o pull request e receber a revisão",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = OpenRequest.class), examples = @ExampleObject(name = "Ligar à issue", value = "{\"description\":\"closes\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência até o pedido de mudança.", content = @Content(schema = @Schema(implementation = PullRun.class)))
    @ApiResponse(responseCode = "400", description = "Descrição fora das opções.", content = @Content)
    public PullRun open(@RequestBody OpenRequest request) { return new PullRun(untilChanges(description(request.description()))); }

    /** Sequência inteira: começa pelas etapas anteriores, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/pull/simulations")
    @Operation(summary = "Corrigir, aprovar e unir o pull request",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = PullRequest.class), examples = @ExampleObject(name = "Corrigir na mesma branch", value = "{\"description\":\"closes\",\"fix\":\"same\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das duas partes.", content = @Content(schema = @Schema(implementation = PullRun.class)))
    @ApiResponse(responseCode = "400", description = "Descrição ou correção fora das opções.", content = @Content)
    public PullRun complete(@RequestBody PullRequest request) {
        String text = description(request.description()), fix = request.fix();
        if (fix == null || !List.of("same", "new").contains(fix)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha corrigir na mesma branch ou abrir outro pull request.");
        var steps = new ArrayList<>(untilChanges(text));
        steps.addAll(finish(text, fix.equals("new")));
        return new PullRun(steps);
    }

    private static String description(String key) {
        if (key == null || !DESCRIPTIONS.containsKey(key)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha a descrição do pull request.");
        return DESCRIPTIONS.get(key);
    }

    // --- Parte 1: da issue ao pull request

    private static List<PullStep> before() {
        return List.of(
            step("pr-start", "A tarefa está na issue #1: mostrar quantas tentativas a pessoa fez. Antes de começar, git pull deixa a sua main em dia.",
                at(1, MAIN, true, "open", GAME, null, crew("desk", null, "home"), List.of(entry("git pull", "Already up to date.")), "issue #1", "aberta")),
            step("pr-branch", "Cada tarefa ganha a sua branch. A main continua como está enquanto você trabalha.",
                at(1, WORK, true, "open", GAME, null, crew("desk", null, "home"), List.of(CREATE), "git switch -c", WORK)),
            step("pr-commit", "Você muda o jogo.py para contar as tentativas e faz um commit na branch.",
                at(1, WORK, true, "open", GAME, null, crew("desk", null, "home"), List.of(CREATE, COMMIT), "git commit", "em " + WORK)),
            step("pr-push", "git push leva a branch para o GitHub, que responde com um link para abrir o pull request. Abrir é com você: o push sozinho não abre.",
                at(1, WORK, true, "open", GAME, null, crew("desk", null, "home"), List.of(PUSH), "git push", WORK)),
            step("pr-describe", "No GitHub, você clica em Compare & pull request. Falta a descrição: o que você escreve para quem vai revisar?",
                at(1, WORK, true, "open", GAME, null, crew("desk", null, "home"), List.of(PUSH, entry("# descrição do pull request: " + BLANK)), "descrição", "?").asking()));
    }

    private static List<PullStep> untilChanges(String text) {
        var steps = new ArrayList<>(before());
        var opened = page(text, "open", List.of(FIRST), diff("1", false), List.of(opened(text)));
        steps.add(step("pr-open", "Pull request #2 aberto: um pedido para juntar tentativas na main. O número é 2 porque issues e pull requests dividem a mesma contagem.",
            at(1, WORK, true, "review", GAME, opened, crew("table", "proposta", "home"), List.of(entry("# no GitHub: Create pull request")), "pull request", "#2 aberto")));
        steps.add(step("pr-review", "Parte 2. O colega vai até a mesa, baixa a sua branch e testa. Acertou de primeira, mas o jogo mostrou 2 tentativas.",
            at(2, WORK, true, "review", GAME, opened, crew("table", null, "review"), List.of(entry("git fetch", "From " + PAGE, " * [new branch]      " + WORK + " -> origin/" + WORK),
                entry("git switch " + WORK, "branch '" + WORK + "' set up to track 'origin/" + WORK + "'.", "Switched to a new branch '" + WORK + "'"), entry("python3 jogo.py", "De 1 a 10: 7", "Acertou!", "Tentativas: 2")), "revisão", "testando").friend()));
        var asked = page(text, "changes", List.of(FIRST), diff("1", true), List.of(opened(text), asked()));
        steps.add(step("pr-changes", "Ele comenta na linha do problema e marca Request changes: a contagem começa em 1 e precisa começar em 0.",
            at(2, WORK, true, "review", GAME, asked, crew("table", null, "review"), List.of(entry("# no GitHub, o colega marcou: Request changes")), "Request", "changes")));
        steps.add(step("pr-choose", "Um pedido de mudança é parte normal do trabalho. Por onde você envia a correção?",
            at(2, WORK, true, "review", GAME, asked, crew("table", null, "review"), List.of(entry("# a correção vai por: " + BLANK)), "correção", "?").asking()));
        return steps;
    }

    // --- Parte 2: corrigir, aprovar e unir

    private static List<PullStep> finish(String text, boolean another) {
        var steps = new ArrayList<PullStep>();
        var talk = new ArrayList<>(List.of(opened(text), asked(), new Talk("you", "commit", "Enviou o commit " + ZERO + ": " + SECOND.message())));
        var both = List.of(FIRST, SECOND);
        var fixed = page(text, "changes", both, diff("0", false), List.copyOf(talk));
        if (another) {
            var third = new PullPage(3, SECOND.message(), "Corrige o #2", OTHER, "open", both, diff("0", false), List.of(new Talk("you", "open", "Corrige o #2")));
            steps.add(step("pr-fix", "A correção foi para o pull request #3, e o #2 não mudou. A conversa ficou para trás: quem revisa teria de começar de novo.",
                at(2, OTHER, true, "review", GAME, third, crew("table", "proposta 2", "home"), List.of(entry("git switch -c " + OTHER, "Switched to a new branch '" + OTHER + "'"), fixCommit(OTHER),
                    entry("git push -u origin " + OTHER, "To " + URL, " * [new branch]      " + OTHER + " -> " + OTHER, "branch '" + OTHER + "' set up to track 'origin/" + OTHER + "'.")), "pull request", "#3 aberto")
                    .notice("O pull request #2 continua aberto, com o pedido de mudança e sem a correção.").result("não")));
            steps.add(step("pr-return", "Melhor voltar atrás: você fecha o #3, traz a correção para a branch tentativas e envia. Agora ela aparece no #2, junto da conversa.",
                at(2, WORK, true, "review", GAME, fixed, crew("table", null, "home"), List.of(entry("git switch " + WORK, "Switched to branch '" + WORK + "'", "Your branch is up to date with 'origin/" + WORK + "'."),
                    entry("git merge " + OTHER, "Updating " + COUNT + ".." + ZERO, "Fast-forward", " jogo.py | 2 +-", " 1 file changed, 1 insertion(+), 1 deletion(-)"), fixPush()), "git push", "de volta ao #2")));
        } else steps.add(step("pr-fix", "O pull request acompanha a branch. Bastou commit e git push: a correção apareceu no #2, junto da conversa.",
            at(2, WORK, true, "review", GAME, fixed, crew("table", null, "home"), List.of(fixCommit(WORK), fixPush()), "git push", "#2 atualizado").result("sim")));

        talk.add(new Talk("helper", "approve", "Agora sim: acertei de primeira e apareceu 1. Obrigado!"));
        steps.add(step("pr-approve", "O colega testa de novo e marca Approve. A proposta está pronta para entrar na main.",
            at(2, WORK, true, "approved", GAME, page(text, "approved", both, diff("0", false), List.copyOf(talk)), crew("table", null, "review"), List.of(entry("# no GitHub, o colega marcou: Approve")), "Approve", "aprovado")));
        boolean closes = text.equals(DESCRIPTIONS.get("closes"));
        talk.add(new Talk("you", "merge", "Uniu 2 commits na main"));
        var merged = page(text, "merged", both, diff("0", false), List.copyOf(talk));
        steps.add(step("pr-merge", closes ? "Merge pull request: o contador entra na main do GitHub. Com Closes #1 na descrição, a issue fechou sozinha."
                : text.contains("#1") ? "Merge pull request: o contador entra na main do GitHub. A issue continua aberta: citar o #1 cria um link, mas só palavras como Closes fecham."
                : "Merge pull request: o contador entra na main do GitHub. A issue continua aberta, porque a descrição nem cita o #1.",
            at(2, WORK, !closes, "merged", GAME_AND_COUNTER, merged, crew("wall", "contador", "home"), List.of(entry("# no GitHub: Merge pull request"), entry("# no GitHub: Delete branch")), "Merge", "na main").result(closes ? "sim" : "não")));
        if (!closes) steps.add(step("pr-close", "Você abre a issue #1 e clica em Close issue. Da próxima vez, Closes #1 na descrição faz isso por você.",
            at(2, WORK, false, "merged", GAME_AND_COUNTER, merged, crew("wall", null, "home"), List.of(entry("# no GitHub: Close issue")), "issue #1", "fechada")));
        steps.add(step("pr-pull", "O merge aconteceu no GitHub, e a main do seu computador ainda era a antiga. git pull traz o que foi unido.",
            at(2, MAIN, false, "merged", GAME_AND_COUNTER, merged, crew("desk", null, "home"), List.of(TO_MAIN, PULL), "git pull", "main em dia")));
        String gone = " - [deleted]         (none)     -> origin/";
        steps.add(step("pr-end", "O nome da branch já pode sair: git branch -d apaga no seu computador, e git fetch --prune esquece a cópia que saiu do GitHub. Pronto para a próxima issue.",
            at(2, MAIN, false, "merged", GAME_AND_COUNTER, merged, crew("desk", null, "home"), another
                ? List.of(entry("git branch -d " + WORK + " " + OTHER, deleted(WORK), deleted(OTHER)), entry("git fetch --prune", "From " + PAGE, gone + WORK, gone + OTHER))
                : List.of(entry("git branch -d " + WORK, deleted(WORK)), entry("git fetch --prune", "From " + PAGE, gone + WORK)), "git branch -d", "tudo limpo")));
        return steps;
    }

    // --- Exemplos de erro

    private static List<PullStep> direct() {
        var commit = entry(COMMIT.command(), "[main " + COUNT + "] " + FIRST.message(), " 1 file changed, 3 insertions(+)");
        var fail = failure("git push -u origin " + WORK, "error: src refspec " + WORK + " does not match any", "error: failed to push some refs to '" + URL + "'");
        return List.of(
            step("direct-start", "Você esqueceu de criar a branch: o commit foi direto para a main do seu computador.",
                at(1, MAIN, true, "open", GAME, null, crew("desk", null, "home"), List.of(commit), "git commit", "em main")),
            step("direct-error", "O Git não encontra a branch tentativas, porque ela não existe. E sem branch não há o que comparar no GitHub.",
                at(1, MAIN, true, "open", GAME, null, crew("desk", null, "home"), List.of(fail), "git push", "que branch?")),
            step("direct-fixed", "git switch -c cria a branch já com o seu commit, e git branch -f devolve a main ao ponto do GitHub. Agora o envio funciona, e nada se perdeu.",
                at(1, WORK, true, "open", GAME, null, crew("desk", null, "home"), List.of(fail, CREATE, entry("git branch -f main origin/main", "branch 'main' set up to track 'origin/main'."), PUSH), "git push", WORK)));
    }

    private static List<PullStep> blocked() {
        String text = DESCRIPTIONS.get("closes");
        var both = List.of(FIRST, SECOND);
        var fail = failure("git merge origin/main", "Auto-merging jogo.py", "CONFLICT (content): Merge conflict in jogo.py", "Automatic merge failed; fix conflicts and then commit the result.");
        var stuck = page(text, "conflict", both, diff("0", false), List.of(opened(text)));
        var resolved = new ArrayList<>(diff("0", false));
        resolved.replaceAll(line -> line.text().equals("print(\"Acertou!\")") ? new DiffLine("print(\"Acertou, parabéns!\")", "same", false) : line);
        var join = new PullCommit(JOIN, "Merge remote-tracking branch 'origin/main' into " + WORK);
        return List.of(
            step("blocked-start", "Enquanto você esperava a revisão, a main mudou na mesma parte do jogo.py. O GitHub não deixa unir até alguém resolver.",
                at(2, WORK, true, "review", GAME, stuck, crew("table", null, "home"), List.of(entry("git fetch", "From " + PAGE, "   " + BASE + ".." + THANKS + "  main       -> origin/main")), "conflito", "com a main")),
            step("blocked-error", "Traga a main para a sua branch. O conflito aparece no seu computador, com as mesmas marcas da aula 4.",
                at(2, WORK, true, "review", GAME, stuck, crew("desk", null, "home"), List.of(fail), "git merge", "CONFLITO")),
            step("blocked-fixed", "Arrume o arquivo, apague as marcas, faça o commit e envie. O pull request se atualiza e volta a poder ser unido.",
                at(2, WORK, true, "review", GAME, page(text, "open", List.of(FIRST, SECOND, join), resolved, List.of(opened(text), new Talk("you", "commit", "Enviou o commit " + JOIN + ": união com a main"))), crew("table", null, "home"),
                    List.of(fail, entry("git add jogo.py"), entry("git commit --no-edit", "[" + WORK + " " + JOIN + "] " + join.message()), entry("git push", "To " + URL, "   " + ZERO + ".." + JOIN + "  " + WORK + " -> " + WORK)), "git push", "sem conflito")));
    }

    private static List<PullStep> stale() {
        String text = DESCRIPTIONS.get("closes");
        var merged = page(text, "merged", List.of(FIRST, SECOND), diff("0", false), List.of(opened(text), new Talk("you", "merge", "Uniu 2 commits na main")));
        var create = entry("git switch -c placar", "Switched to a new branch 'placar'");
        return List.of(
            step("stale-start", "O pull request foi unido no GitHub. Você volta para a main, mas esquece o git pull e já cria a próxima branch.",
                at(2, "placar", false, "merged", GAME_AND_COUNTER, merged, crew("desk", null, "home"), List.of(TO_MAIN, create), "git switch -c", "placar")),
            step("stale-error", "Cadê o contador? A branch nasceu da main antiga. O “up to date” compara só com a última cópia que você baixou.",
                at(2, "placar", false, "merged", GAME_AND_COUNTER, merged, crew("desk", null, "home"), List.of(TO_MAIN, create, entry("python3 jogo.py", "De 1 a 10: 7", "Acertou!")), "python3", "sem contador")),
            step("stale-fixed", "Atualize a main com git pull e junte na sua branch. Para não cair nessa, faça git pull antes de criar cada branch.",
                at(2, "placar", false, "merged", GAME_AND_COUNTER, merged, crew("desk", null, "home"), List.of(TO_MAIN, PULL, entry("git switch placar", "Switched to branch 'placar'"),
                    entry("git merge main", "Updating " + BASE + ".." + MERGED, "Fast-forward", " jogo.py | 3 +++", " 1 file changed, 3 insertions(+)"), entry("python3 jogo.py", "De 1 a 10: 7", "Acertou!", "Tentativas: 1")), "git merge main", "em dia")));
    }

    // --- Peças comuns

    private static PullPage page(String text, String status, List<PullCommit> commits, List<DiffLine> diff, List<Talk> talk) { return new PullPage(2, "Mostra as tentativas", text, WORK, status, commits, diff, talk); }

    private static Talk opened(String text) { return new Talk("you", "open", text); }

    private static Talk asked() { return new Talk("helper", "changes", "Acertei de primeira e apareceu 2. A contagem pode começar em 0?"); }

    /** O que a branch muda em relação à main; start é o começo da contagem. */
    private static List<DiffLine> diff(String start, boolean note) {
        return List.of(line("numero = 7", "same"), new DiffLine("tentativas = " + start, "add", note), line("palpite = 0", "same"), line("while palpite != numero:", "same"), line("    palpite = int(input(\"De 1 a 10: \"))", "same"),
            line("    tentativas = tentativas + 1", "add"), line("print(\"Acertou!\")", "same"), line("print(\"Tentativas:\", tentativas)", "add"));
    }

    private static DiffLine line(String text, String kind) { return new DiffLine(text, kind, false); }

    private static Entry fixCommit(String branch) { return entry("git commit -am \"" + SECOND.message() + "\"", "[" + branch + " " + ZERO + "] " + SECOND.message(), " 1 file changed, 1 insertion(+), 1 deletion(-)"); }

    private static Entry fixPush() { return entry("git push", "To " + URL, "   " + COUNT + ".." + ZERO + "  " + WORK + " -> " + WORK); }

    private static String deleted(String branch) { return "Deleted branch " + branch + " (was " + ZERO + ")."; }

    private static List<Reviewer> crew(String you, String carry, String helper) { return List.of(new Reviewer("you", you, carry), new Reviewer("helper", helper, null)); }

    private static PullState at(int part, String branch, boolean open, String column, List<String> main, PullPage pull, List<Reviewer> people, List<Entry> console, String first, String second) {
        return new PullState(part, branch, new Issue(1, "Mostrar quantas tentativas a pessoa fez", open), column, main, pull, null, people, null, console, List.of(first, second), null, false);
    }

    private static PullStep step(String id, String caption, PullState state) { return new PullStep(id, caption, state); }
}
