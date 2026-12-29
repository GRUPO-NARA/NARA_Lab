package lab;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.IntStream;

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
 * Aula 3 de GitHub: enviar e baixar no correio. Na primeira parte o aluno escolhe quantos commits faz antes do git push; na
 * segunda, o comando que usa quando o colega envia uma novidade. Nada sai do servidor: o endereço é fictício, nenhum comando é
 * executado e as respostas seguem o formato do Git 2.43.
 */
@RestController
@RequestMapping("/api/git")
@Tag(name = "Módulo — GitHub")
public class GitRemoteController {
    private static final String BLANK = "____", PAGE = "https://github.com/seu-usuario/jogo", URL = PAGE + ".git", README = "README.md";
    private static final Parcel NEWS = new Parcel("c47d9e2", "Explica como jogar", false), MERGE = new Parcel("f60a1b9", "Merge branch 'main' of " + PAGE, false);
    private static final List<Parcel> THREE = List.of(new Parcel("7c1f0a2", "Primeira versão do jogo", false), new Parcel("b4ce1d7", "Limita os palpites", false), new Parcel("e25a9c3", "Ignora as senhas", false));
    private static final List<Parcel> FRESH = List.of(new Parcel("5f2b8d0", "Mostra uma dica", false), new Parcel("a81c3e6", "Conta as tentativas", false));
    private static final List<String> FOLDER = List.of(".gitignore", "jogo.py"), WITH_README = List.of(".gitignore", README, "jogo.py");
    private static final Entry ADD = entry("git remote add origin " + URL);
    private static final Entry FIRST_PUSH = entry("git push -u origin main", "To " + URL, " * [new branch]      main -> main", "branch 'main' set up to track 'origin/main'.");

    @Schema(description = "De quem é o terminal da etapa.")
    enum Owner { YOU, FRIEND }

    record PushRequest(
        @Schema(description = "Quantos commits o aluno faz antes do próximo git push.", allowableValues = {"0", "1", "2"}, requiredMode = Schema.RequiredMode.REQUIRED) String commits) {}

    record RemoteRequest(
        @Schema(description = "A mesma escolha da parte 1.", allowableValues = {"0", "1", "2"}, requiredMode = Schema.RequiredMode.REQUIRED) String commits,
        @Schema(description = "Primeiro comando usado depois que o colega envia a novidade.", allowableValues = {"fetch", "pull", "push"}, requiredMode = Schema.RequiredMode.REQUIRED) String command) {}

    @Schema(description = "Um commit em um dos lugares. waiting: já foi baixado, mas ainda não entrou na pasta.")
    record Parcel(String id, String message, boolean waiting) {}

    @Schema(description = "Onde a pessoa está: desk, counter ou shelf para you; home ou window para friend. carry é o que ela leva no caminho.")
    record Courier(String person, String place, @Schema(types = {"string", "null"}) String carry) {}

    @Schema(description = "Situação ao fim da etapa. computer, github e friend trazem os commits de cada lugar, do mais antigo ao mais novo; folder, os arquivos da pasta do aluno; address é null até o git remote add; result é o que o palpite compara.")
    record RemoteState(int part, Owner owner, @Schema(types = {"string", "null"}) String address, List<Parcel> computer, List<Parcel> github, List<Parcel> friend, List<String> folder,
                       List<Courier> people, List<Entry> console, List<String> display, @Schema(types = {"string", "null"}) String result, boolean waiting) {}

    record RemoteStep(String id, String caption, RemoteState state) {}

    @Schema(description = "Abertura até a escolha dos commits e três exemplos: push sem endereço, endereço repetido e trabalho dos dois lados. Não contam como aula vista.")
    record RemotePreview(List<RemoteStep> opening, List<RemoteStep> address, List<RemoteStep> repeated, List<RemoteStep> diverged) {}

    record RemoteRun(List<RemoteStep> steps) {}

    @GetMapping("/remote/state")
    @Operation(summary = "Abrir a aula de enviar e baixar", description = "Retorna as etapas até a escolha dos commits e os exemplos de erro.")
    public RemotePreview opening() { return new RemotePreview(before(), address(), repeated(), diverged()); }

    /** Parte 1 completa e a abertura da parte 2. Não é a rota avaliada: por isso, não cria execução nem libera o quiz. */
    @PostMapping("/remote-push/simulations")
    @Operation(summary = "Fazer commits e enviá-los com git push",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = PushRequest.class), examples = @ExampleObject(name = "Dois commits", value = "{\"commits\":\"2\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência da parte 1.", content = @Content(schema = @Schema(implementation = RemoteRun.class)))
    @ApiResponse(responseCode = "400", description = "Quantidade fora das opções.", content = @Content)
    public RemoteRun first(@RequestBody PushRequest request) { return new RemoteRun(firstPart(commits(request.commits()))); }

    /** Sequência inteira: começa pelas etapas da parte 1, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/remote/simulations")
    @Operation(summary = "Baixar a novidade do colega e executar as duas partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = RemoteRequest.class), examples = @ExampleObject(name = "Baixar sem mexer na pasta", value = "{\"commits\":\"2\",\"command\":\"fetch\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência das duas partes.", content = @Content(schema = @Schema(implementation = RemoteRun.class)))
    @ApiResponse(responseCode = "400", description = "Quantidade ou comando fora das opções.", content = @Content)
    public RemoteRun complete(@RequestBody RemoteRequest request) {
        int commits = commits(request.commits());
        String command = request.command();
        if (command == null || !List.of("fetch", "pull", "push").contains(command)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha git fetch, git pull ou git push.");
        var steps = new ArrayList<>(firstPart(commits));
        steps.addAll(secondPart(plus(THREE, FRESH.subList(0, commits)), command));
        return new RemoteRun(steps);
    }

    private static int commits(String text) {
        int commits = text == null ? -1 : List.of("0", "1", "2").indexOf(text);
        if (commits < 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha 0, 1 ou 2 commits.");
        return commits;
    }

    // --- Parte 1: cadastrar o endereço, enviar e clonar

    private static List<RemoteStep> before() {
        var none = List.<Parcel>of();
        return List.of(
            step("remote-start", "Seu jogo tem três commits, e todos estão só no seu computador. Se ele estragar, o histórico vai junto. E seu colega não tem como ver nada.",
                state(1, null, THREE, none, none, people("desk", null, "home", null), List.of(log(THREE, "HEAD -> main")), "git log", "3 commits")),
            step("remote-add", "git remote add cadastra o endereço do repositório no GitHub e dá a ele o apelido origin. Ainda não envia nada: a agência continua vazia.",
                state(1, URL, THREE, none, none, people("desk", null, "home", null), List.of(ADD, remotes(URL)), "git remote add", "origin")),
            step("remote-first", "git push leva os commits até o GitHub. O -u só é preciso na primeira vez: ele liga a sua main à main de lá.",
                state(1, URL, THREE, THREE, none, people("counter", "3 commits", "window", null), List.of(remotes(URL), FIRST_PUSH), "git push", "3 commits")),
            step("remote-clone", "Seu colega usa git clone e recebe o projeto inteiro, com os três commits. O endereço origin já vem cadastrado.",
                friend(state(1, URL, THREE, THREE, THREE, people("desk", null, "home", "3 commits"), List.of(entry("git clone " + URL, "Cloning into 'jogo'...")), "git clone", "3 commits"))),
            step("remote-blank", "Você volta ao trabalho. Quantos commits quer fazer antes do próximo git push? E quantos pacotes vão chegar à agência?",
                waiting(state(1, URL, THREE, THREE, THREE, people("desk", null, "home", null), List.of(entry("# commits novos antes do git push: " + BLANK)), "commits novos", "?"))));
    }

    private static List<RemoteStep> firstPart(int commits) {
        var steps = new ArrayList<>(before());
        var fresh = FRESH.subList(0, commits);
        var mine = plus(THREE, fresh);
        String amount = amount(commits), last = mine.getLast().id();
        var console = new ArrayList<Entry>();
        if (commits > 0) {
            for (var parcel : fresh) console.add(entry("git commit -am \"" + parcel.message() + "\"", "[main " + parcel.id() + "] " + parcel.message(), " 1 file changed, 1 insertion(+)"));
            console.add(status("Your branch is ahead of 'origin/main' by " + amount(commits) + ".", "  (use \"git push\" to publish your local commits)"));
            steps.add(step("remote-commit", commits == 1 ? "Um commit novo, guardado só no seu computador. O git status avisa: você está 1 commit à frente do GitHub."
                    : "Dois commits novos, guardados só no seu computador. O git status avisa: você está 2 commits à frente do GitHub.",
                state(1, URL, mine, THREE, THREE, people("desk", null, "home", null), console, "git commit", "só no seu PC")));
        }
        console.add(commits == 0 ? entry("git push", "Everything up-to-date") : entry("git push", "To " + URL, range(THREE.getLast().id(), last) + "main -> main"));
        steps.add(step("remote-send", commits == 0 ? "Everything up-to-date: está tudo em dia. O git push só leva commits, e você não fez nenhum."
                : commits == 1 ? "Agora basta git push, sem o resto. O commit que faltava chegou ao GitHub."
                : "Um git push só levou os dois. Ele envia todos os commits que ainda faltam no GitHub.",
            result(state(1, URL, mine, mine, THREE, people("counter", commits == 0 ? null : amount, commits == 0 ? "home" : "window", null), console, "git push", commits == 0 ? "nada a enviar" : amount),
                commits == 0 ? "nenhum" : commits == 1 ? "1 pacote" : "2 pacotes")));

        // Parte 2: o colega precisa estar em dia para conseguir enviar.
        var work = new ArrayList<Entry>();
        if (commits > 0) work.add(entry("git pull", "From " + PAGE, range(THREE.getLast().id(), last) + "main       -> origin/main", "Updating " + THREE.getLast().id() + ".." + last, "Fast-forward",
            " jogo.py | " + commits + " " + "+".repeat(commits), " 1 file changed, " + commits + (commits == 1 ? " insertion(+)" : " insertions(+)")));
        work.add(entry("git add " + README));
        work.add(entry("git commit -m \"" + NEWS.message() + "\"", "[main " + NEWS.id() + "] " + NEWS.message(), " 1 file changed, 1 insertion(+)", " create mode 100644 " + README));
        var news = plus(mine, List.of(NEWS));
        steps.add(step("remote-colleague", "Parte 2. " + (commits == 0 ? "Seu colega escreveu" : "Seu colega baixou os seus commits, escreveu") + " o README.md, que explica como jogar, e fez um commit no computador dele.",
            friend(state(2, URL, mine, mine, news, people("desk", null, "home", commits == 0 ? null : amount), work, "git commit", README))));
        steps.add(step("remote-news", "Com git push, o commit dele chega ao GitHub. No seu computador, nada mudou.",
            friend(state(2, URL, mine, news, news, people("desk", null, "window", "1 commit"), List.of(entry("git push", "To " + URL, range(last, NEWS.id()) + "main -> main")), "git push", "1 commit"))));
        steps.add(step("remote-choose", "Seu colega avisou que enviou o README.md, mas o seu git status diz que está tudo em dia: ele não consulta a internet. Qual comando você usa primeiro?",
            waiting(state(2, URL, mine, news, news, people("counter", null, "home", null), List.of(status("Your branch is up to date with 'origin/main'."), entry("git " + BLANK)), "git", "?"))));
        return steps;
    }

    // --- Parte 2: baixar a novidade

    private static List<RemoteStep> secondPart(List<Parcel> mine, String command) {
        var steps = new ArrayList<RemoteStep>();
        var news = plus(mine, List.of(NEWS));
        var home = people("counter", null, "home", null);
        String last = mine.getLast().id();
        var arrival = List.of("From " + PAGE, range(last, NEWS.id()) + "main       -> origin/main");
        var update = List.of("Updating " + last + ".." + NEWS.id(), "Fast-forward", " " + README + " | 1 +", " 1 file changed, 1 insertion(+)", " create mode 100644 " + README);
        var console = new ArrayList<>(List.of(status("Your branch is up to date with 'origin/main'.")));
        if (command.equals("fetch")) {
            var fetched = plus(mine, List.of(new Parcel(NEWS.id(), NEWS.message(), true)));
            console.add(new Entry("git fetch", arrival, false));
            steps.add(step("remote-fetch", "git fetch baixou o pacote e o deixou fechado na prateleira origin/main. A sua pasta continua igual: o README.md ainda não está nela.",
                result(state(2, URL, fetched, news, news, people("shelf", "1 commit", "home", null), console, "git fetch", "pacote fechado"), "não")));
            console.add(status("Your branch is behind 'origin/main' by 1 commit, and can be fast-forwarded.", "  (use \"git pull\" to update your local branch)"));
            steps.add(step("remote-behind", "Agora o git status sabe da novidade: você está 1 commit atrás. Ele até sugere o próximo comando.",
                state(2, URL, fetched, news, news, people("shelf", null, "home", null), console, "git status", "1 commit atrás")));
        } else if (command.equals("push")) {
            console.add(rejected());
            steps.add(step("remote-refused", "Envio recusado. O GitHub tem um commit que você não tem, e o Git não deixa passar por cima do trabalho do colega. Primeiro, baixe.",
                result(state(2, URL, mine, news, news, home, console, "git push", "recusado"), "não")));
        }
        boolean fetched = command.equals("fetch"), direct = command.equals("pull");
        console.add(new Entry("git pull", fetched ? update : plus(arrival, update), false));
        var pull = withReadme(state(2, URL, news, news, news, people("desk", "1 commit", "home", null), console, "git pull", README));
        steps.add(step("remote-pull", fetched ? "git pull abriu o pacote: o README.md entrou na sua pasta. Como o fetch já tinha baixado tudo, faltava só atualizar."
                : direct ? "git pull fez as duas coisas: baixou o commit e atualizou a pasta. O README.md já está nela."
                : "git pull baixou o commit do colega e atualizou a sua pasta. A partir daqui, o git push volta a funcionar.",
            direct ? result(pull, "sim") : pull));
        steps.add(step("remote-end", "Os três lugares têm os mesmos commits. No dia a dia, siga esta ordem: git pull, trabalhar, git commit e git push.",
            withReadme(state(2, URL, news, news, news, people("desk", null, "home", null), List.of(console.getLast(), log(news, "HEAD -> main, origin/main")), "tudo igual", news.size() + " commits"))));
        return steps;
    }

    // --- Exemplos de erro

    private static List<RemoteStep> address() {
        var none = List.<Parcel>of();
        var desk = people("desk", null, "home", null);
        var fail = failure("git push", "fatal: No configured push destination.", "Either specify the URL from the command-line or configure a remote repository using", "",
            "    git remote add <name> <url>", "", "and then push using the remote name", "", "    git push <name>", "");
        return List.of(
            step("address-start", "Os commits estão prontos, mas git remote -v não mostra nada: falta cadastrar o endereço.",
                state(1, null, THREE, none, none, desk, List.of(entry("git remote -v")), "git remote -v", "sem endereço")),
            step("address-error", "O Git não sabe para onde enviar. Os commits continuam a salvo no seu computador.",
                state(1, null, THREE, none, none, desk, List.of(fail), "git push", "para onde?")),
            step("address-fixed", "Cadastre o endereço e repita, desta vez com -u origin main. Os três commits chegam.",
                state(1, URL, THREE, THREE, none, people("counter", "3 commits", "home", null), List.of(fail, ADD, FIRST_PUSH), "git push", "3 commits")));
    }

    private static List<RemoteStep> repeated() {
        String wrong = "https://github.com/seu-usuario/jgo.git";
        var none = List.<Parcel>of();
        var desk = people("desk", null, "home", null);
        var fail = failure("git remote add origin " + URL, "error: remote origin already exists.");
        return List.of(
            step("repeated-start", "O endereço foi cadastrado com um erro de digitação: jgo no lugar de jogo.",
                state(1, wrong, THREE, none, none, desk, List.of(entry("git remote add origin " + wrong), remotes(wrong)), "origin", "jgo.git")),
            step("repeated-error", "Repetir o git remote add não corrige: o apelido origin já está em uso.",
                state(1, wrong, THREE, none, none, desk, List.of(fail), "origin", "já existe")),
            step("repeated-fixed", "git remote set-url troca o endereço, e git remote -v confirma. Agora o envio funciona.",
                state(1, URL, THREE, THREE, none, people("counter", "3 commits", "home", null), List.of(fail, entry("git remote set-url origin " + URL), remotes(URL), FIRST_PUSH), "git push", "3 commits")));
    }

    /** Os dois fizeram commits. Aqui os arquivos são diferentes; o conflito na mesma linha é assunto da aula 4. */
    private static List<RemoteStep> diverged() {
        var hub = plus(THREE, List.of(NEWS));
        var mine = plus(THREE, FRESH.subList(0, 1));
        var joined = plus(mine, List.of(NEWS, MERGE));
        var fail = rejected();
        var pull = entry("git pull --no-rebase --no-edit", "From " + PAGE, range(THREE.getLast().id(), NEWS.id()) + "main       -> origin/main", "Merge made by the 'ort' strategy.",
            " " + README + " | 1 +", " 1 file changed, 1 insertion(+)", " create mode 100644 " + README);
        return List.of(
            step("diverged-start", "Você fez um commit em jogo.py. Enquanto isso, o colega enviou o README.md. Cada lado tem algo que o outro não tem.",
                state(2, URL, mine, hub, hub, people("desk", null, "home", null), List.of(log(mine, "HEAD -> main")), "você e o colega", "1 commit cada")),
            step("diverged-error", "Envio recusado: falta baixar o commit do colega. O seu continua a salvo no seu computador.",
                state(2, URL, mine, hub, hub, people("counter", null, "home", null), List.of(fail), "git push", "recusado")),
            step("diverged-join", "git pull --no-rebase baixa e junta os dois trabalhos em um commit de união. Deu certo sozinho porque os arquivos são diferentes.",
                withReadme(state(2, URL, joined, hub, hub, people("desk", "1 commit", "home", null), List.of(fail, pull), "git pull", "trabalhos juntos"))),
            step("diverged-fixed", "Agora o git push passa e leva os dois commits que faltavam: o seu e o da união.",
                withReadme(state(2, URL, joined, joined, hub, people("counter", "2 commits", "home", null), List.of(pull, entry("git push", "To " + URL, range(NEWS.id(), MERGE.id()) + "main -> main")), "git push", "2 commits"))));
    }

    // --- Peças comuns

    private static <T> List<T> plus(List<T> list, List<T> more) {
        var all = new ArrayList<>(list);
        all.addAll(more);
        return List.copyOf(all);
    }

    private static String amount(int commits) { return commits + (commits == 1 ? " commit" : " commits"); }

    private static String range(String from, String to) { return "   " + from + ".." + to + "  "; }

    private static Entry remotes(String url) { return entry("git remote -v", "origin  " + url + " (fetch)", "origin  " + url + " (push)"); }

    /** Do mais novo ao mais antigo, com as posições ao lado do primeiro. */
    private static Entry log(List<Parcel> commits, String heads) {
        var newest = commits.reversed();
        return new Entry("git log --oneline", IntStream.range(0, newest.size()).mapToObj(i -> newest.get(i).id() + (i == 0 ? " (" + heads + ") " : " ") + newest.get(i).message()).toList(), false);
    }

    private static Entry status(String... branch) {
        var output = new ArrayList<>(List.of("On branch main"));
        output.addAll(Arrays.asList(branch));
        output.addAll(List.of("", "nothing to commit, working tree clean"));
        return new Entry("git status", output, false);
    }

    private static Entry rejected() {
        return failure("git push", "To " + URL, " ! [rejected]        main -> main (fetch first)", "error: failed to push some refs to '" + URL + "'",
            "hint: Updates were rejected because the remote contains work that you do not", "hint: have locally. This is usually caused by another repository pushing to",
            "hint: the same ref. If you want to integrate the remote changes, use", "hint: 'git pull' before pushing again.", "hint: See the 'Note about fast-forwards' in 'git push --help' for details.");
    }

    private static List<Courier> people(String you, String carry, String friend, String friendCarry) { return List.of(new Courier("you", you, carry), new Courier("friend", friend, friendCarry)); }

    private static RemoteState state(int part, String address, List<Parcel> computer, List<Parcel> github, List<Parcel> friend, List<Courier> people, List<Entry> console, String first, String second) {
        return new RemoteState(part, Owner.YOU, address, computer, github, friend, FOLDER, people, List.copyOf(console), List.of(first, second), null, false);
    }

    private static RemoteState friend(RemoteState s) { return new RemoteState(s.part(), Owner.FRIEND, s.address(), s.computer(), s.github(), s.friend(), s.folder(), s.people(), s.console(), s.display(), s.result(), s.waiting()); }

    private static RemoteState withReadme(RemoteState s) { return new RemoteState(s.part(), s.owner(), s.address(), s.computer(), s.github(), s.friend(), WITH_README, s.people(), s.console(), s.display(), s.result(), s.waiting()); }

    private static RemoteState result(RemoteState s, String result) { return new RemoteState(s.part(), s.owner(), s.address(), s.computer(), s.github(), s.friend(), s.folder(), s.people(), s.console(), s.display(), result, s.waiting()); }

    private static RemoteState waiting(RemoteState s) { return new RemoteState(s.part(), s.owner(), s.address(), s.computer(), s.github(), s.friend(), s.folder(), s.people(), s.console(), s.display(), s.result(), true); }

    private static RemoteStep step(String id, String caption, RemoteState state) { return new RemoteStep(id, caption, state); }
}
