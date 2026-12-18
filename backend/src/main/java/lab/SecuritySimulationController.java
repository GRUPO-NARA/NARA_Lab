package lab;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;

/** Simula decisões de segurança. Não autentica usuários reais nem protege as outras APIs. */
@RestController
@RequestMapping("/api/security")
@Tag(name = "Módulo backend\\Springboot")
public class SecuritySimulationController {
    record Input(
        @Schema(allowableValues = {"student", "professor", "visitor"}, example = "student") String role,
        @Schema(description = "Matrícula fictícia: A001 para aluno, P001 para professor, vazia para visitante", example = "A001") String registration,
        @Schema(accessMode = Schema.AccessMode.WRITE_ONLY, description = "Senha fictícia: aluno123/prof123; nunca devolvida nos snapshots", example = "aluno123") String password,
        @Schema(allowableValues = {"classroom", "general", "nara", "cyber", "automation"}, example = "general") String target,
        @Schema(allowableValues = {"nara", "cyber", "automation"}, example = "nara") String professorLab,
        @Schema(description = "Condição didática: aluno recebeu autorização prévia do responsável para o laboratório solicitado") boolean studentAuthorized,
        @Schema(allowableValues = {"access", "grant"}, example = "access") String operation) {}
    record Identity(String role, String registration, boolean authenticated) {}
    record Policy(String target, String professorLab, boolean studentAuthorized, String operation) {}
    record Grant(String studentRegistration, String laboratory, String issuedBy) {}
    record Response(int status, Map<String, Object> body) {}
    record State(Identity identity, Policy policy, Boolean allowed, boolean turnstileOpen,
        boolean doorOpen, String location, Grant grant, Response response) {}
    record Explanation(String basic, String technical) {}
    record Step(int id, String actor, String action, String motion, String from, String to,
        String dialogue, Explanation caption, Explanation history, State state) {}
    record Run(String schemaVersion, List<Step> steps, Response simulatedResponse) {}
    private static final Set<String> LABS = Set.of("nara", "cyber", "automation");
    private static final Map<String, String> TARGETS = Map.of("classroom", "Sala de aula", "general", "Laboratório geral",
        "nara", "Núcleo de Análise e Recursos Analíticos", "cyber", "Cibersegurança", "automation", "Automação e Controle");

    @GetMapping("/scenarios")
    public List<Map<String, String>> scenarios() {
        return List.of(Map.of("id", "security-cct", "title", "Spring Security na portaria do CCT",
            "description", "Compare autenticação, perfis, laboratórios próprios e autorização de alunos."));
    }

    @PostMapping("/simulations")
    @Operation(summary = "Calcular uma demonstração de autenticação e autorização",
        description = "Dados fictícios: A001/aluno123 e P001/prof123. role, professorLab e studentAuthorized configuram o cenário, não são credenciais confiáveis de uma API real. A API retorna 200 ao calcular roteiros; simulatedResponse contém 200/401/403. Não cria sessões nem concede permissões reais.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Roteiro calculado, inclusive negativas didáticas"),
        @ApiResponse(responseCode = "400", description = "Configuração inválida")})
    public Run simulate(@RequestBody Input input) {
        if (input == null || input.role() == null || !Set.of("student", "professor", "visitor").contains(input.role())
            || input.target() == null || !TARGETS.containsKey(input.target())
            || input.professorLab() == null || !LABS.contains(input.professorLab())
            || input.operation() == null || !Set.of("access", "grant").contains(input.operation())
            || input.registration() != null && input.registration().length() > 50
            || input.password() != null && input.password().length() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Perfil, destino, laboratório e operação devem ser válidos.");
        }
        boolean student = input.role().equals("student"), professor = input.role().equals("professor");
        // Verificação fictícia, não reutilizar como implementação de autenticação em produção.
        boolean authenticated = student && "A001".equals(input.registration()) && "aluno123".equals(input.password())
            || professor && "P001".equals(input.registration()) && "prof123".equals(input.password());
        boolean specialty = LABS.contains(input.target());
        boolean ownLab = professor && input.target().equals(input.professorLab());
        boolean permitted = authenticated && (input.operation().equals("grant") ? ownLab
            : !specialty || ownLab || student && input.studentAuthorized());
        int status = !authenticated ? 401 : permitted ? 200 : 403;
        String target = TARGETS.get(input.target());
        String message = status == 401 ? "Identificação ausente ou inválida. Acesso restrito à portaria."
            : status == 403 ? "Identidade reconhecida, mas sem permissão para esta operação neste ambiente."
            : input.operation().equals("grant") ? "Professor responsável autorizou A001 em " + target + "."
            : professor && input.target().equals("classroom") ? "Professor autorizado a ministrar aula."
            : "Acesso autorizado a " + target + ".";
        Response response = new Response(status, Map.of("code", status == 200 ? input.operation().equals("grant") ? "AUTHORIZATION_GRANTED" : "ACCESS_GRANTED" : status == 401 ? "UNAUTHENTICATED" : "FORBIDDEN", "message", message));
        var steps = new ArrayList<Step>();
        Policy policy = new Policy(input.target(), input.professorLab(), input.studentAuthorized(), input.operation());
        Identity anonymous = new Identity(input.role(), null, false);
        Identity identity = new Identity(input.role(), authenticated ? input.registration() : null, authenticated);
        add(steps, "person", "arrive", "entrance", "reception", "Vou até a portaria solicitar acesso a " + target + ".",
            "A pessoa chega à área de recepção. Ainda não foi identificada e não passou pela catraca.",
            "Começo do pedido ilustrativo de acesso. Nenhum Controller protegido deve atender o pedido antes da verificação pertinente.",
            new State(anonymous, policy, null, false, false, "reception", null, null));
        add(steps, "guard", "credentials", "reception", "reception", "Primeiro verifico sua matrícula e sua senha.",
            "Autenticar é conferir quem está fazendo o pedido. Visitantes não possuem matrícula e senha nesta história.",
            "Na aplicação real, um mecanismo de autenticação verifica credenciais e estabelece a identidade. As senhas não aparecem no histórico nem no Estado.",
            new State(anonymous, policy, null, false, false, "reception", null, null));
        add(steps, "guard", "authenticate", "reception", "reception", authenticated ? "Identificação confirmada. Agora verificaremos suas permissões." : "Não consegui confirmar sua identificação. Você permanece na portaria.",
            authenticated ? "Saber quem é a pessoa não dá acesso automático a todos os ambientes." : "Sem identificação válida, o pedido de acesso protegido é encerrado antes da catraca.",
            authenticated ? "A identidade autenticada pode ser representada por Authentication no SecurityContext. A autorização ainda está pendente." : "O contrato desta API ilustrativa devolve 401. Interfaces com login podem optar por redirecionamento; 401 não é uma regra universal de toda configuração.",
            new State(identity, policy, authenticated ? null : false, authenticated, false, "reception", null, null));
        String location = "reception";
        if (authenticated) {
            add(steps, "person", "corridor", "reception", "door", "Vou até o acesso de " + target + ".",
                "O corredor está disponível à pessoa identificada. A porta do ambiente ainda depende de uma regra específica.",
                "A permissão de circulação não substitui a autorização por recurso. O laboratório só abre se sua própria política permitir.",
                new State(identity, policy, null, true, false, "door", null, null));
            add(steps, "guard", "authorize", "door", "door", permitted ? "Sua permissão foi confirmada para este ambiente e esta operação." : "Você está identificado, mas não tem permissão para esse acesso.",
                "Autorização depende do perfil, do ambiente e da ação. Professor precisa ser o responsável pelo laboratório; aluno precisa de autorização específica para laboratórios especializados.",
                "A regra combina papel e relação com o recurso. studentAuthorized representa uma autorização prévia do responsável, não uma permissão que o aluno concede a si mesmo.",
                new State(identity, policy, permitted, true, permitted, "door", null, null));
            location = "door";
            if (permitted) {
                add(steps, "person", "enter", "door", "inside", "Posso entrar em " + target + ".",
                    "A porta é liberada e a pessoa entra. Alunos podem assistir às aulas e usar o laboratório geral; professores podem ministrar aulas.",
                    "Após autorização, o processamento protegido pode continuar. Na cena, deslocar o sprite ilustra a decisão; não concede acesso real.",
                    new State(identity, policy, true, true, true, "inside", null, null));
                location = "inside";
            }
        }
        Grant grant = permitted && input.operation().equals("grant") ? new Grant("A001", input.target(), input.registration()) : null;
        if (grant != null) {
            add(steps, "person", "grant", location, location, "Como responsável, autorizo a matrícula A001 a entrar neste laboratório.",
                "A autorização se refere a um aluno e a um laboratório específicos. Ela não abre todos os laboratórios do CCT.",
                "Registro ilustrativo de autorização por recurso. Não é persistido nem compartilhado com a próxima execução; configure autorização prévia para demonstrar o acesso do aluno.",
                new State(identity, policy, true, true, true, location, grant, null));
        }
        add(steps, "person", "result", location, location, message,
            "O resultado mostra a diferença entre não estar identificado e estar identificado sem permissão. Cada execução começa independente.",
            "Resposta HTTP didática " + status + ". A API real que calculou a aula retorna 200. Nenhuma senha, sessão ou autorização real é publicada pelo simulador.",
            new State(identity, policy, permitted, authenticated, permitted, location, grant, response));
        return new Run("1.0", List.copyOf(steps), response);
    }

    private void add(List<Step> steps, String actor, String action, String from, String to, String dialogue,
                     String basic, String technical, State state) {
        var explanation = new Explanation(basic, technical);
        steps.add(new Step(steps.size() + 1, actor, action, from.equals(to) ? "idle" : "walk", from, to,
            dialogue, explanation, explanation, state));
    }
}
