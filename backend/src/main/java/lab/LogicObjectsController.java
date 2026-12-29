package lab;

import java.util.ArrayList;
import java.util.List;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lab.LogicVariablesController.Variable;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * Aula 8 de Lógica: orientação a objetos na fábrica de robôs, em duas partes. Na primeira o aluno define um atributo
 * do segundo robô; na segunda, escolhe a classe do terceiro. As etapas são calculadas aqui e nenhum código é executado.
 */
@RestController
@RequestMapping("/api/logic")
@Tag(name = "Módulo — Lógica de Programação")
public class LogicObjectsController {
    private static final String BLANK = "____";
    private static final int FULL = 100, EFFORT = 30;
    private static final ClassPlan ROBOT = new ClassPlan("Robo", null, List.of("nome", "bateria"), List.of("trabalhar()"));
    private static final List<ClassPlan> FAMILY = List.of(new ClassPlan("Robo", null, List.of("nome"), List.of("trabalhar()")),
        new ClassPlan("Pintor", "Robo", List.of("nome"), List.of("trabalhar()")), new ClassPlan("Entregador", "Robo", List.of("nome"), List.of("trabalhar()")));

    /** O que cada classe faz em trabalhar, a linha do return e o posto na fábrica. */
    private enum Kind {
        Robo("espera", 5, "wait"), Pintor("pinta", 8, "paint"), Entregador("entrega", 11, "deliver");
        final String action, post;
        final int line;
        Kind(String action, int line, String post) { this.action = action; this.line = line; this.post = post; }
    }

    record RobotRequest(
        @Schema(description = "Atributo bateria da Lia, inteiro, de 30 a 100.", requiredMode = Schema.RequiredMode.REQUIRED) String battery) {}

    record ObjectsRequest(
        @Schema(description = "A mesma bateria da parte 1.", requiredMode = Schema.RequiredMode.REQUIRED) String battery,
        @Schema(description = "Classe usada para criar o Max.", allowableValues = {"Robo", "Pintor", "Entregador"}, requiredMode = Schema.RequiredMode.REQUIRED) String kind) {}

    @Schema(description = "O projeto: atributos que todo objeto terá e métodos que ele sabe executar. parent é a classe mãe.")
    record ClassPlan(String name, @Schema(types = {"string", "null"}) String parent, List<String> attributes, List<String> methods) {}

    @Schema(description = "Um objeto, com a classe que o criou e os valores dos próprios atributos.")
    record Robot(@Schema(allowableValues = {"beto", "lia", "max"}) String robot,
                 @Schema(description = "Como o programa chega até ele, como beto ou equipe[1].") String variable, String kind,
                 @Schema(allowableValues = {"q0", "q1", "q2", "paint0", "paint1", "deliver0", "deliver1", "wait"}) String place, List<Variable> attributes) {}

    @Schema(description = "Nome que aponta para um robô nesta etapa: self dentro de um método, robo dentro do for.")
    record Pointer(@Schema(allowableValues = {"self", "robo"}) String name, String robot) {}

    @Schema(description = "Situação ao fim da etapa. active lista atributos no formato robô.atributo.")
    record ObjectsState(int part, List<ClassPlan> classes, List<Robot> robots, @Schema(types = {"object", "null"}) Pointer pointer, List<String> active, List<String> output,
                        List<String> display, List<Integer> skipped, boolean waiting, @Schema(types = {"string", "null"}) String error) {}

    record ObjectsStep(String id, @Schema(description = "Linha em execução, a partir de 1.") int line, String caption, List<String> code, ObjectsState state) {}

    @Schema(description = "Abertura até o atributo que falta e três exemplos: método sem self, atributo que não existe e atributo protegido. Não contam como aula vista.")
    record ObjectsPreview(List<ObjectsStep> opening, List<ObjectsStep> self, List<ObjectsStep> attribute, List<ObjectsStep> hidden) {}

    record ObjectsRun(List<ObjectsStep> steps) {}

    @GetMapping("/objects/state")
    @Operation(summary = "Abrir a aula de orientação a objetos", description = "Retorna as etapas até o atributo que o aluno define e os exemplos de erro.")
    public ObjectsPreview opening() {
        return new ObjectsPreview(before(), withoutSelf(), missingAttribute(), hiddenAttribute());
    }

    /** Parte 1 completa e a abertura da parte 2. Não é a rota avaliada: por isso, não cria execução nem libera o quiz. */
    @PostMapping("/objects-robot/simulations")
    @Operation(summary = "Criar o segundo robô com a bateria escolhida",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = RobotRequest.class), examples = @ExampleObject(name = "Bateria 80", value = "{\"battery\":\"80\"}"))))
    @ApiResponse(responseCode = "200", description = "Sequência da parte 1.", content = @Content(schema = @Schema(implementation = ObjectsRun.class)))
    @ApiResponse(responseCode = "400", description = "Bateria fora do intervalo.", content = @Content)
    public ObjectsRun robot(@RequestBody RobotRequest request) {
        return new ObjectsRun(firstPart(battery(request.battery())));
    }

    /** Sequência inteira: começa pelas etapas da parte 1, que precisam ter sido vistas para o quiz abrir. */
    @PostMapping("/objects/simulations")
    @Operation(summary = "Escolher a classe do Max e executar as duas partes",
        requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
            content = @Content(schema = @Schema(implementation = ObjectsRequest.class), examples = {
                @ExampleObject(name = "Max pintor", value = "{\"battery\":\"80\",\"kind\":\"Pintor\"}"),
                @ExampleObject(name = "Max só da classe mãe", value = "{\"battery\":\"80\",\"kind\":\"Robo\"}")})))
    @ApiResponse(responseCode = "200", description = "Sequência das duas partes.", content = @Content(schema = @Schema(implementation = ObjectsRun.class)))
    @ApiResponse(responseCode = "400", description = "Bateria ou classe fora das opções.", content = @Content)
    public ObjectsRun complete(@RequestBody ObjectsRequest request) {
        int battery = battery(request.battery());
        if (request.kind() == null || !request.kind().matches("Robo|Pintor|Entregador"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha Robo, Pintor ou Entregador.");
        var steps = new ArrayList<>(firstPart(battery));
        steps.addAll(secondPart(Kind.valueOf(request.kind())));
        return new ObjectsRun(steps);
    }

    private static int battery(String text) {
        String value = text == null ? "" : text.strip();
        if (!value.matches("[3-9][0-9]|100")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use uma bateria inteira de 30 a 100.");
        return Integer.parseInt(value);
    }

    // --- Parte 1: uma classe, dois objetos

    private static List<ObjectsStep> before() {
        var code = robotCode(BLANK);
        return List.of(
            step("object-class", 1, "A classe Robo é o projeto. Ela diz quais características, os atributos, todo robô terá: nome e bateria. Ainda não existe nenhum robô.",
                code, first(List.of(), null, List.of(), List.of(), List.of("class Robo", "o projeto"), List.of(2, 3, 4, 5, 6))),
            step("object-new", 7, "Robo(\"Beto\", 100) monta um objeto a partir do projeto. Ele chega sem características: quem preenche é o __init__.",
                code, first(List.of(beto(null, null)), null, List.of(), List.of(), List.of("beto", "novo objeto"), List.of())),
            step("object-name", 3, "Dentro do __init__, self é o robô que está sendo criado. O atributo nome dele recebe \"Beto\".",
                code, first(List.of(beto("Beto", null)), new Pointer("self", "beto"), List.of("beto.nome"), List.of(), List.of("self.nome", "Beto"), List.of())),
            step("object-battery", 4, "O atributo bateria recebe 100. Agora Beto tem as duas características.",
                code, first(List.of(beto("Beto", FULL)), new Pointer("self", "beto"), List.of("beto.bateria"), List.of(), List.of("self.bateria", "" + FULL), List.of())),
            new ObjectsStep("object-blank", 8, "Vamos criar a Lia com o mesmo projeto. Escolha a bateria dela e diga: com quanto ela fica depois que o Beto trabalhar?",
                code, waiting(first(List.of(beto("Beto", FULL)), null, List.of(), List.of(), List.of("lia.bateria", "?"), List.of()))));
    }

    private static List<ObjectsStep> firstPart(int battery) {
        var code = robotCode("" + battery);
        int left = FULL - EFFORT;
        var lia = new Robot("lia", "lia", "Robo", "q1", attributes("Lia", battery));
        var working = new Robot("beto", "beto", "Robo", "deliver0", attributes("Beto", FULL));
        var tired = new Robot("beto", "beto", "Robo", "deliver0", attributes("Beto", left));
        var steps = new ArrayList<>(before());
        steps.add(step("object-second", 8, "Mesmo projeto, outro objeto. Os atributos têm os mesmos nomes, mas cada robô guarda os próprios valores.",
            code, first(List.of(beto("Beto", FULL), lia), null, List.of("lia.nome", "lia.bateria"), List.of(), List.of("lia.bateria", "" + battery), List.of())));
        steps.add(step("object-call", 9, "O ponto escolhe quem age: beto.trabalhar() pede só ao Beto. Ele vai até o posto.",
            code, first(List.of(working, lia), new Pointer("self", "beto"), List.of(), List.of(), List.of("beto", "trabalhar()"), List.of())));
        steps.add(step("object-work", 6, "Aqui self é o Beto. O método muda o atributo dele: " + FULL + " - " + EFFORT + " é " + left + ".",
            code, first(List.of(tired, lia), new Pointer("self", "beto"), List.of("beto.bateria"), List.of(), List.of("self.bateria", "" + left), List.of())));
        steps.add(step("object-print", 10, "Para ler um atributo, escreva o objeto, um ponto e o nome do atributo.",
            code, first(List.of(tired, lia), null, List.of("beto.nome", "beto.bateria"), List.of("Beto " + left), List.of("beto.bateria", "" + left), List.of())));
        steps.add(step("object-other", 11, "A bateria da Lia continua " + battery + ". Beto trabalhou, e só o atributo dele mudou.",
            code, first(List.of(tired, lia), null, List.of("lia.nome", "lia.bateria"), List.of("Beto " + left, "Lia " + battery), List.of("lia.bateria", "" + battery), List.of())));
        var next = familyCode(BLANK);
        steps.add(step("family-class", 1, "Parte 2. Um projeto Robo mais curto: todo robô tem o atributo nome e, se ninguém disser outra coisa, espera.",
            next, second(FAMILY.subList(0, 1), List.of(), null, List.of(), List.of(), List.of("class Robo", "espera"), List.of(2, 3, 4, 5))));
        steps.add(step("family-children", 6, "Pintor(Robo) herda tudo de Robo, inclusive o atributo nome, e só troca o método trabalhar. Entregador faz o mesmo.",
            next, second(FAMILY, List.of(), null, List.of(), List.of(), List.of("Pintor(Robo)", "herda de Robo"), List.of(7, 8, 10, 11))));
        steps.add(new ObjectsStep("family-blank", 12, "Falta escolher de qual classe será o Max. O que ele vai fazer quando for a vez dele?",
            next, waiting(second(FAMILY, List.of(), null, List.of(), List.of(), List.of("Max", "?"), List.of()))));
        return steps;
    }

    private static List<String> robotCode(String battery) {
        return List.of("class Robo:", "    def __init__(self, nome, bateria):", "        self.nome = nome", "        self.bateria = bateria",
            "    def trabalhar(self):", "        self.bateria = self.bateria - " + EFFORT, "beto = Robo(\"Beto\", " + FULL + ")", "lia = Robo(\"Lia\", " + battery + ")",
            "beto.trabalhar()", "print(beto.nome, beto.bateria)", "print(lia.nome, lia.bateria)");
    }

    private static Robot beto(String name, Integer battery) { return new Robot("beto", "beto", "Robo", "q0", attributes(name, battery)); }

    // --- Parte 2: herança e polimorfismo

    private static List<ObjectsStep> secondPart(Kind chosen) {
        var code = familyCode(chosen.name());
        var names = List.of("Lia", "Beto", "Max");
        var kinds = List.of(Kind.Pintor, Kind.Entregador, chosen);
        var output = new ArrayList<String>();
        var steps = new ArrayList<ObjectsStep>();
        steps.add(step("family-create", 12, "Três objetos entram na lista equipe. Todos ganharam o atributo nome pelo __init__ que veio de Robo.",
            code, second(FAMILY, team(names, kinds, 0), null, List.of("lia.nome", "beto.nome", "max.nome"), output, List.of("equipe", "3 robôs"), List.of())));
        for (int i = 0; i < names.size(); i++) {
            String name = names.get(i), id = name.toLowerCase();
            Kind kind = kinds.get(i);
            boolean first = i == 0, last = i == names.size() - 1;
            steps.add(step(first ? "family-turn" : "family-turn-next", 13, first ? "O for começa: robo é a Lia, um objeto da classe Pintor." : "Agora robo é " + name + ", um objeto da classe " + kind + ".",
                code, second(FAMILY, team(names, kinds, i), new Pointer("robo", id), List.of(id + ".nome"), output, List.of("robo", name), List.of())));
            steps.add(step("family-work", kind.line, kind == Kind.Robo ? name + " é só Robo. Sem uma classe filha para trocar o método, vale o da classe mãe: \"espera\"."
                    : name + " é " + kind + ", então a mesma chamada, robo.trabalhar(), usa o método de " + kind + ": \"" + kind.action + "\".",
                code, second(FAMILY, team(names, kinds, i + 1), new Pointer("self", id), List.of(), output, List.of("trabalhar()", kind.action), List.of())));
            output.add(name + " " + kind.action);
            steps.add(step(last ? "family-last" : "family-print", 14, last ? "Uma única chamada no for, e cada robô respondeu do jeito da sua classe. Isso se chama polimorfismo." : "O print mostra o atributo nome e o que o método devolveu.",
                code, second(FAMILY, team(names, kinds, i + 1), new Pointer("robo", id), List.of(id + ".nome"), output, List.of(name, kind.action), List.of())));
        }
        return steps;
    }

    private static List<String> familyCode(String kind) {
        return List.of("class Robo:", "    def __init__(self, nome):", "        self.nome = nome", "    def trabalhar(self):", "        return \"espera\"",
            "class Pintor(Robo):", "    def trabalhar(self):", "        return \"pinta\"", "class Entregador(Robo):", "    def trabalhar(self):", "        return \"entrega\"",
            "equipe = [Pintor(\"Lia\"), Entregador(\"Beto\"), " + kind + "(\"Max\")]", "for robo in equipe:", "    print(robo.nome, robo.trabalhar())");
    }

    /** Os primeiros working robôs já estão nos postos; os outros esperam na fila. */
    private static List<Robot> team(List<String> names, List<Kind> kinds, int working) {
        var team = new ArrayList<Robot>();
        for (int i = 0; i < names.size(); i++) {
            Kind kind = kinds.get(i);
            // Lia e Beto ocupam o primeiro lugar de cada posto; Max, o segundo.
            String place = i >= working ? "q" + i : kind == Kind.Robo ? kind.post : kind.post + (i == 2 ? 1 : 0);
            team.add(new Robot(names.get(i).toLowerCase(), "equipe[" + i + "]", kind.name(), place, attributes(names.get(i), null)));
        }
        return team;
    }

    // --- Exemplos de erro

    private static List<ObjectsStep> withoutSelf() {
        var wrong = List.of("class Robo:", "    def trabalhar():", "        print(\"entrega\")", "beto = Robo()", "beto.trabalhar()");
        var fixed = new ArrayList<>(wrong);
        fixed.set(1, "    def trabalhar(self):");
        var plan = List.of(new ClassPlan("Robo", null, List.of(), List.of("trabalhar()")));
        return List.of(
            step("self-start", 4, "Beto foi criado, mas o método da linha 2 está sem self entre os parênteses.",
                wrong, state(1, plan, List.of(beto(null, null)), null, List.of(), List.of(), List.of("trabalhar()", "sem self"), List.of())),
            new ObjectsStep("self-error", 5, "O Python sempre envia o próprio robô para o método. Sem self, não há onde receber: por isso, “1 was given”.",
                wrong, failed(state(1, plan, List.of(beto(null, null)), null, List.of(), List.of(), List.of("trabalhar()", "falta self"), List.of()),
                    "TypeError: Robo.trabalhar() takes 0 positional arguments but 1 was given")),
            step("self-fixed", 3, "Com self, o método recebe o Beto e funciona.",
                List.copyOf(fixed), state(1, plan, List.of(new Robot("beto", "beto", "Robo", "deliver0", List.of())), new Pointer("self", "beto"), List.of(), List.of("entrega"), List.of("self", "é o Beto"), List.of())));
    }

    private static List<ObjectsStep> missingAttribute() {
        var wrong = List.of("class Robo:", "    def __init__(self, nome):", "        self.nome = nome", "lia = Robo(\"Lia\")", "print(lia.bateria)");
        var fixed = new ArrayList<>(wrong);
        fixed.set(4, "print(lia.nome)");
        var plan = List.of(new ClassPlan("Robo", null, List.of("nome"), List.of()));
        var lia = List.of(new Robot("lia", "lia", "Robo", "q0", attributes("Lia", null)));
        return List.of(
            step("attribute-start", 4, "Neste projeto, o __init__ cria um atributo só: nome.",
                wrong, state(1, plan, lia, null, List.of("lia.nome"), List.of(), List.of("lia.nome", "Lia"), List.of())),
            new ObjectsStep("attribute-error", 5, "Ninguém criou o atributo bateria. A Lia não tem essa característica, e o Python avisa.",
                wrong, failed(state(1, plan, lia, null, List.of(), List.of(), List.of("lia.bateria", "não existe"), List.of()), "AttributeError: 'Robo' object has no attribute 'bateria'")),
            step("attribute-fixed", 5, "Use um atributo que existe ou crie bateria no __init__.",
                List.copyOf(fixed), state(1, plan, lia, null, List.of("lia.nome"), List.of("Lia"), List.of("lia.nome", "Lia"), List.of())));
    }

    private static List<ObjectsStep> hiddenAttribute() {
        var wrong = List.of("class Robo:", "    def __init__(self, bateria):", "        self.__bateria = bateria", "    def mostrar_bateria(self):", "        return self.__bateria",
            "lia = Robo(80)", "print(lia.__bateria)");
        var fixed = new ArrayList<>(wrong);
        fixed.set(6, "print(lia.mostrar_bateria())");
        var plan = List.of(new ClassPlan("Robo", null, List.of("__bateria"), List.of("mostrar_bateria()")));
        var lia = List.of(new Robot("lia", "lia", "Robo", "q0", List.of(integer("__bateria", 80))));
        return List.of(
            step("hidden-start", 3, "Os dois sublinhados antes do nome protegem o atributo: ele é para uso de dentro da classe.",
                wrong, state(1, plan, lia, new Pointer("self", "lia"), List.of("lia.__bateria"), List.of(), List.of("self.__bateria", "80"), List.of())),
            new ObjectsStep("hidden-error", 7, "Fora da classe, o Python não encontra __bateria com esse nome.",
                wrong, failed(state(1, plan, lia, null, List.of(), List.of(), List.of("lia.__bateria", "protegido"), List.of()), "AttributeError: 'Robo' object has no attribute '__bateria'")),
            step("hidden-fixed", 5, "O método está dentro da classe: ele lê o atributo e devolve o valor. Isso é encapsulamento.",
                List.copyOf(fixed), state(1, plan, lia, new Pointer("self", "lia"), List.of("lia.__bateria"), List.of("80"), List.of("mostrar_bateria()", "80"), List.of())));
    }

    // --- Peças comuns

    private static Variable integer(String name, int value) { return new Variable(name, String.valueOf(value), "int"); }

    private static List<Variable> attributes(String name, Integer battery) {
        var list = new ArrayList<Variable>();
        if (name != null) list.add(new Variable("nome", "\"" + name + "\"", "str"));
        if (battery != null) list.add(integer("bateria", battery));
        return List.copyOf(list);
    }

    private static ObjectsState first(List<Robot> robots, Pointer pointer, List<String> active, List<String> output, List<String> display, List<Integer> skipped) {
        return state(1, List.of(ROBOT), robots, pointer, active, output, display, skipped);
    }

    private static ObjectsState second(List<ClassPlan> classes, List<Robot> robots, Pointer pointer, List<String> active, List<String> output, List<String> display, List<Integer> skipped) {
        return state(2, classes, robots, pointer, active, output, display, skipped);
    }

    private static ObjectsState state(int part, List<ClassPlan> classes, List<Robot> robots, Pointer pointer, List<String> active, List<String> output, List<String> display, List<Integer> skipped) {
        return new ObjectsState(part, classes, robots, pointer, active, List.copyOf(output), display, skipped, false, null);
    }

    private static ObjectsState waiting(ObjectsState s) {
        return new ObjectsState(s.part(), s.classes(), s.robots(), s.pointer(), s.active(), s.output(), s.display(), s.skipped(), true, null);
    }

    private static ObjectsState failed(ObjectsState s, String error) {
        return new ObjectsState(s.part(), s.classes(), s.robots(), s.pointer(), s.active(), s.output(), s.display(), s.skipped(), false, error);
    }

    private static ObjectsStep step(String id, int line, String caption, List<String> code, ObjectsState state) { return new ObjectsStep(id, line, caption, code, state); }
}
